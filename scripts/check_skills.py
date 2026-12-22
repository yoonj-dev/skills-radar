#!/usr/bin/env python3
"""Zero-dependency GitHub SKILL.md watcher for Skills Radar."""

from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from email.utils import format_datetime
import hashlib
import json
import os
from pathlib import Path
import re
import sys
from typing import Any, Callable, Dict, List, Optional, Tuple
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_REPOS_PATH = ROOT / "repos.json"
DEFAULT_STATE_PATH = ROOT / "data" / "state.json"
DEFAULT_CHANGELOG_PATH = ROOT / "data" / "changelog.json"
DEFAULT_FEED_PATH = ROOT / "public" / "feed.xml"

SITE_URL = "https://skills.on-tap.xyz"
SITE_TITLE = "Skills Radar"
SITE_DESCRIPTION = "Daily SKILL.md changelog across official and community AI agent skill repositories."
USER_AGENT = "skills-radar-watcher/1.0"
MAX_DESCRIPTION_LEN = 260
MAX_FEED_ITEMS = 50
MAX_SEED_COMMITS_PER_REPO = 8
MAX_SEED_CHANGELOG_PER_REPO = 6
MAX_WORKERS = 12


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def is_skill_md(path: str) -> bool:
    """Return True if path points to a SKILL.md file."""
    return path == "SKILL.md" or path.endswith("/SKILL.md")


def derive_skill_name(skill_path: str, frontmatter_name: Optional[str] = None) -> str:
    """Pick clean skill display name from frontmatter or directory path."""
    if frontmatter_name and frontmatter_name.strip():
        return frontmatter_name.strip()
    parts = [p for p in skill_path.split("/") if p]
    if len(parts) >= 2:
        return parts[-2]
    return "SKILL"


def truncate_text(text: str, limit: int = MAX_DESCRIPTION_LEN) -> str:
    cleaned = re.sub(r"\s+", " ", text or "").strip()
    if len(cleaned) <= limit:
        return cleaned
    return cleaned[: limit - 1].rstrip() + "…"


def _strip_yaml_quotes(value: str) -> str:
    val = value.strip()
    if len(val) >= 2 and ((val[0] == '"' and val[-1] == '"') or (val[0] == "'" and val[-1] == "'")):
        inner = val[1:-1]
        if val[0] == '"':
            inner = inner.replace('\\"', '"').replace("\\n", " ")
        else:
            inner = inner.replace("''", "'")
        return inner.strip()
    return val


def parse_frontmatter(markdown: str) -> Dict[str, str]:
    """Parse minimal YAML frontmatter (name, description) using stdlib only."""
    if not markdown:
        return {}
    text = markdown.lstrip("\ufeff")
    if not text.startswith("---"):
        return {}
    lines = text.splitlines()
    if not lines or lines[0].strip() != "---":
        return {}

    end_idx = None
    for idx in range(1, len(lines)):
        if lines[idx].strip() in ("---", "..."):
            end_idx = idx
            break
    if end_idx is None:
        return {}

    fm_lines = lines[1:end_idx]
    result: Dict[str, str] = {}
    i = 0
    while i < len(fm_lines):
        raw_line = fm_lines[i]
        stripped = raw_line.strip()
        if not stripped or stripped.startswith("#") or raw_line.startswith((" ", "\t")):
            i += 1
            continue
        match = re.match(r"^([A-Za-z0-9_-]+)\s*:\s*(.*)$", raw_line)
        if not match:
            i += 1
            continue
        key, rest = match.group(1), match.group(2).strip()
        if key not in ("name", "description"):
            i += 1
            continue
        if rest in (">", "|", ">-", "|-", ">+", "|+"):
            block_parts: List[str] = []
            i += 1
            while i < len(fm_lines):
                nxt = fm_lines[i]
                if nxt.startswith((" ", "\t")):
                    block_parts.append(nxt.strip())
                    i += 1
                elif nxt.strip() == "":
                    i += 1
                else:
                    break
            result[key] = truncate_text(" ".join(p for p in block_parts if p))
            continue
        if rest == "":
            # Indented continuation without block scalar marker
            block_parts = []
            i += 1
            while i < len(fm_lines) and (fm_lines[i].startswith((" ", "\t")) or fm_lines[i].strip() == ""):
                if fm_lines[i].strip():
                    block_parts.append(fm_lines[i].strip())
                i += 1
            if block_parts:
                result[key] = truncate_text(" ".join(block_parts))
            continue
        result[key] = truncate_text(_strip_yaml_quotes(rest))
        i += 1
    return result


def extract_skill_blobs(tree_payload: Dict[str, Any]) -> Dict[str, str]:
    """Extract {path: blob_sha} map containing only SKILL.md blobs from Git tree API payload."""
    blobs: Dict[str, str] = {}
    for entry in tree_payload.get("tree", []):
        if entry.get("type") != "blob":
            continue
        path = str(entry.get("path", ""))
        sha = str(entry.get("sha", ""))
        if path and sha and is_skill_md(path):
            blobs[path] = sha
    return dict(sorted(blobs.items()))


def diff_skill_maps(
    old_skills: Dict[str, Dict[str, Any]],
    new_blobs: Dict[str, str],
) -> List[Dict[str, Optional[str]]]:
    """Return sorted list of added, updated, and removed SKILL.md changes."""
    changes: List[Dict[str, Optional[str]]] = []
    old_paths = set(old_skills.keys())
    new_paths = set(new_blobs.keys())

    for path in sorted(new_paths - old_paths):
        changes.append(
            {
                "skill_path": path,
                "change_type": "added",
                "old_sha": None,
                "new_sha": new_blobs[path],
            }
        )

    for path in sorted(old_paths & new_paths):
        old_sha = old_skills[path].get("sha")
        new_sha = new_blobs[path]
        if old_sha != new_sha:
            changes.append(
                {
                    "skill_path": path,
                    "change_type": "updated",
                    "old_sha": old_sha,
                    "new_sha": new_sha,
                }
            )

    for path in sorted(old_paths - new_paths):
        changes.append(
            {
                "skill_path": path,
                "change_type": "removed",
                "old_sha": old_skills[path].get("sha"),
                "new_sha": None,
            }
        )

    return changes


def make_entry_id(repo_id: str, skill_path: str, change_type: str, ref_sha: str) -> str:
    raw = f"{repo_id}:{skill_path}:{change_type}:{ref_sha}".encode("utf-8")
    return hashlib.sha1(raw).hexdigest()[:12]


def build_source_url(repo: str, branch: str, skill_path: str) -> str:
    encoded = urllib.parse.quote(skill_path, safe="/")
    return f"https://github.com/{repo}/blob/{branch}/{encoded}"


def build_diff_url(
    repo: str,
    branch: str,
    skill_path: str,
    old_head_sha: Optional[str] = None,
    new_head_sha: Optional[str] = None,
    commit_sha: Optional[str] = None,
) -> str:
    if commit_sha:
        return f"https://github.com/{repo}/commit/{commit_sha}"
    if old_head_sha and new_head_sha and old_head_sha != new_head_sha:
        return f"https://github.com/{repo}/compare/{old_head_sha[:12]}...{new_head_sha[:12]}"
    encoded = urllib.parse.quote(skill_path, safe="/")
    return f"https://github.com/{repo}/commits/{branch}/{encoded}"


def normalize_commit_status(status: str) -> str:
    st = (status or "").lower()
    if st == "added":
        return "added"
    if st == "removed":
        return "removed"
    return "updated"


def make_changelog_entry(
    repo_cfg: Dict[str, Any],
    skill_path: str,
    skill_name: str,
    change_type: str,
    old_sha: Optional[str],
    new_sha: Optional[str],
    date: str,
    summary: str,
    diff_url: str,
    source_url: Optional[str] = None,
    ref_sha: Optional[str] = None,
) -> Dict[str, Any]:
    repo = repo_cfg["repo"]
    branch = repo_cfg.get("branch", "main")
    repo_id = repo_cfg["id"]
    effective_ref = ref_sha or new_sha or old_sha or date
    return {
        "id": make_entry_id(repo_id, skill_path, change_type, effective_ref),
        "date": date,
        "repo": repo,
        "repo_id": repo_id,
        "category": repo_cfg["category"],
        "skill_path": skill_path,
        "skill_name": skill_name,
        "change_type": change_type,
        "old_sha": old_sha,
        "new_sha": new_sha,
        "diff_url": diff_url,
        "source_url": source_url or build_source_url(repo, branch, skill_path),
        "summary": truncate_text(summary, 260),
    }


def merge_changelog_entries(
    existing: List[Dict[str, Any]],
    new_entries: List[Dict[str, Any]],
) -> List[Dict[str, Any]]:
    by_id: Dict[str, Dict[str, Any]] = {}
    for item in existing:
        if item.get("id"):
            by_id[item["id"]] = item
    for item in new_entries:
        if item.get("id"):
            by_id[item["id"]] = item
    merged = list(by_id.values())
    merged.sort(
        key=lambda x: (
            x.get("date", ""),
            x.get("repo_id", ""),
            x.get("skill_path", ""),
            x.get("change_type", ""),
            x.get("id", ""),
        ),
        reverse=True,
    )
    return merged


def _parse_iso_to_rfc2822(iso_str: str) -> str:
    try:
        dt = datetime.fromisoformat(iso_str.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return format_datetime(dt.astimezone(timezone.utc))
    except Exception:
        return format_datetime(datetime.now(timezone.utc))


def build_rss_xml(
    changelog: List[Dict[str, Any]],
    last_build_iso: Optional[str] = None,
    site_url: str = SITE_URL,
) -> str:
    """Generate deterministic RSS 2.0 XML from changelog entries."""
    rss = ET.Element("rss", {"version": "2.0", "xmlns:atom": "http://www.w3.org/2005/Atom"})
    channel = ET.SubElement(rss, "channel")

    ET.SubElement(channel, "title").text = SITE_TITLE
    ET.SubElement(channel, "link").text = site_url
    ET.SubElement(channel, "description").text = SITE_DESCRIPTION
    ET.SubElement(channel, "language").text = "ko"

    atom_link = ET.SubElement(
        channel,
        "atom:link",
        {
            "href": f"{site_url.rstrip('/')}/feed.xml",
            "rel": "self",
            "type": "application/rss+xml",
        },
    )
    _ = atom_link

    build_date = last_build_iso or (changelog[0]["date"] if changelog else "2026-01-01T00:00:00Z")
    ET.SubElement(channel, "lastBuildDate").text = _parse_iso_to_rfc2822(build_date)

    action_label = {"added": "ADDED", "updated": "UPDATED", "removed": "REMOVED"}
    for entry in changelog[:MAX_FEED_ITEMS]:
        item = ET.SubElement(channel, "item")
        label = action_label.get(entry.get("change_type", ""), entry.get("change_type", "CHANGE").upper())
        title = f"[{label}] {entry.get('repo', '')} · {entry.get('skill_name', '')}"
        ET.SubElement(item, "title").text = title
        ET.SubElement(item, "link").text = entry.get("diff_url") or entry.get("source_url") or site_url
        guid = ET.SubElement(item, "guid", {"isPermaLink": "false"})
        guid.text = f"skills-radar:{entry.get('id', '')}"
        ET.SubElement(item, "pubDate").text = _parse_iso_to_rfc2822(entry.get("date", build_date))
        ET.SubElement(item, "category").text = str(entry.get("category", "general"))
        desc = f"{entry.get('skill_path', '')} — {entry.get('summary', '')}".strip(" —")
        ET.SubElement(item, "description").text = desc

    if hasattr(ET, "indent"):
        ET.indent(rss, space="  ")
    xml_body = ET.tostring(rss, encoding="utf-8", xml_declaration=True).decode("utf-8")
    return xml_body + "\n"


def _github_headers(token: Optional[str]) -> Dict[str, str]:
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": USER_AGENT,
        "X-GitHub-Api-Version": "2022-11-28",
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return headers


def github_get_json(url: str, token: Optional[str] = None, timeout: int = 20) -> Tuple[Optional[Any], Optional[str]]:
    req = urllib.request.Request(url, headers=_github_headers(token))
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return json.loads(resp.read().decode("utf-8")), None
    except urllib.error.HTTPError as exc:
        remaining = exc.headers.get("X-RateLimit-Remaining") if exc.headers else None
        if exc.code == 403 and remaining == "0":
            return None, "rate_limited"
        return None, f"HTTP {exc.code}: {exc.reason}"
    except Exception as exc:
        return None, str(exc)


def fetch_raw_skill_md(repo: str, branch: str, skill_path: str, timeout: int = 15) -> Optional[str]:
    encoded = urllib.parse.quote(skill_path, safe="/")
    url = f"https://raw.githubusercontent.com/{repo}/{branch}/{encoded}"
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.read().decode("utf-8", errors="replace")
    except Exception:
        return None


def fetch_repo_tree(repo: str, branch: str, token: Optional[str]) -> Tuple[Optional[Dict[str, Any]], Optional[str]]:
    url = f"https://api.github.com/repos/{repo}/git/trees/{urllib.parse.quote(branch)}?recursive=1"
    return github_get_json(url, token=token)


def fetch_repo_commits(
    repo: str,
    branch: str,
    token: Optional[str],
    per_page: int = MAX_SEED_COMMITS_PER_REPO,
) -> Tuple[Optional[List[Dict[str, Any]]], Optional[str]]:
    url = (
        f"https://api.github.com/repos/{repo}/commits"
        f"?sha={urllib.parse.quote(branch)}&per_page={per_page}"
    )
    data, err = github_get_json(url, token=token)
    if err or not isinstance(data, list):
        return None, err or "unexpected commits payload"
    return data, None


def fetch_commit_detail(repo: str, sha: str, token: Optional[str]) -> Tuple[Optional[Dict[str, Any]], Optional[str]]:
    url = f"https://api.github.com/repos/{repo}/commits/{sha}"
    return github_get_json(url, token=token)


def load_json(path: Path, default: Any) -> Any:
    if not path.exists():
        return default
    with path.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def write_json_if_changed(path: Path, payload: Any) -> bool:
    rendered = json.dumps(payload, ensure_ascii=False, indent=2) + "\n"
    if path.exists() and path.read_text(encoding="utf-8") == rendered:
        return False
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(rendered, encoding="utf-8")
    return True


def write_text_if_changed(path: Path, content: str) -> bool:
    if path.exists() and path.read_text(encoding="utf-8") == content:
        return False
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")
    return True


def _fetch_frontmatter_batch(
    repo: str,
    branch: str,
    paths: List[str],
    raw_fetcher: Callable[[str, str, str], Optional[str]],
) -> Dict[str, Dict[str, str]]:
    if not paths:
        return {}
    results: Dict[str, Dict[str, str]] = {}
    workers = min(MAX_WORKERS, max(1, len(paths)))
    if workers == 1:
        for p in paths:
            md = raw_fetcher(repo, branch, p)
            results[p] = parse_frontmatter(md) if md else {}
        return results
    with ThreadPoolExecutor(max_workers=workers) as pool:
        future_map = {pool.submit(raw_fetcher, repo, branch, p): p for p in paths}
        for fut in as_completed(future_map):
            path = future_map[fut]
            try:
                md = fut.result()
                results[path] = parse_frontmatter(md) if md else {}
            except Exception:
                results[path] = {}
    return results


def _collect_seed_changelog_for_repo(
    repo_cfg: Dict[str, Any],
    skills_map: Dict[str, Dict[str, Any]],
    commits: List[Dict[str, Any]],
    token: Optional[str],
    commit_detail_fetcher: Callable[[str, str, Optional[str]], Tuple[Optional[Dict[str, Any]], Optional[str]]],
) -> Tuple[List[Dict[str, Any]], Optional[str]]:
    repo = repo_cfg["repo"]
    branch = repo_cfg.get("branch", "main")
    entries: List[Dict[str, Any]] = []
    latest_skill_date: Optional[str] = None

    for commit in commits:
        if len(entries) >= MAX_SEED_CHANGELOG_PER_REPO:
            break
        sha = commit.get("sha")
        if not sha:
            continue
        commit_info = commit.get("commit", {})
        commit_date = (
            commit_info.get("committer", {}).get("date")
            or commit_info.get("author", {}).get("date")
            or utc_now_iso()
        )
        message_headline = (commit_info.get("message") or "").splitlines()[0].strip()

        detail, err = commit_detail_fetcher(repo, sha, token)
        if err == "rate_limited":
            break
        if err or not isinstance(detail, dict):
            continue

        for f in detail.get("files", []):
            filename = f.get("filename", "")
            if not is_skill_md(filename):
                continue
            if len(entries) >= MAX_SEED_CHANGELOG_PER_REPO:
                break
            change_type = normalize_commit_status(f.get("status", "modified"))
            skill_meta = skills_map.get(filename, {})
            skill_name = skill_meta.get("name") or derive_skill_name(filename)
            summary = message_headline or skill_meta.get("description") or f"{change_type} {filename}"
            new_sha = skill_meta.get("sha") if change_type != "removed" else None
            if change_type != "removed" and f.get("sha"):
                new_sha = f.get("sha")
            old_sha = f.get("previous_sha")
            if latest_skill_date is None or commit_date > latest_skill_date:
                latest_skill_date = commit_date

            entries.append(
                make_changelog_entry(
                    repo_cfg=repo_cfg,
                    skill_path=filename,
                    skill_name=skill_name,
                    change_type=change_type,
                    old_sha=old_sha,
                    new_sha=new_sha,
                    date=commit_date,
                    summary=summary,
                    diff_url=f.get("blob_url") or build_diff_url(repo, branch, filename, commit_sha=sha),
                    source_url=build_source_url(repo, branch, filename),
                    ref_sha=sha,
                )
            )
            # Prefer canonical commit URL for diff_url
            entries[-1]["diff_url"] = build_diff_url(repo, branch, filename, commit_sha=sha)

    return entries, latest_skill_date


def run_check(
    repos_path: Path = DEFAULT_REPOS_PATH,
    state_path: Path = DEFAULT_STATE_PATH,
    changelog_path: Path = DEFAULT_CHANGELOG_PATH,
    feed_path: Path = DEFAULT_FEED_PATH,
    seed: bool = False,
    token: Optional[str] = None,
    now_iso: Optional[str] = None,
    tree_fetcher: Callable[[str, str, Optional[str]], Tuple[Optional[Dict[str, Any]], Optional[str]]] = fetch_repo_tree,
    raw_fetcher: Callable[[str, str, str], Optional[str]] = fetch_raw_skill_md,
    commits_fetcher: Callable[[str, str, Optional[str]], Tuple[Optional[List[Dict[str, Any]]], Optional[str]]] = fetch_repo_commits,
    commit_detail_fetcher: Callable[[str, str, Optional[str]], Tuple[Optional[Dict[str, Any]], Optional[str]]] = fetch_commit_detail,
) -> Dict[str, Any]:
    """Run watcher or seed pass. Returns stats dict; writes files only when needed."""
    repos_cfg = [r for r in load_json(repos_path, []) if r.get("enabled", True)]
    old_state = load_json(state_path, {"schema_version": 1, "last_checked": None, "repos": {}})
    old_changelog = load_json(changelog_path, [])
    check_ts = now_iso or utc_now_iso()

    new_repos_state: Dict[str, Any] = {}
    new_entries: List[Dict[str, Any]] = []
    any_skill_change = False
    ok_count = 0
    failed_repos: List[Dict[str, str]] = []
    total_skills = 0
    rate_limited = False

    for repo_cfg in repos_cfg:
        repo_id = repo_cfg["id"]
        repo = repo_cfg["repo"]
        branch = repo_cfg.get("branch", "main")
        prev_repo_state = old_state.get("repos", {}).get(repo_id, {})
        prev_skills: Dict[str, Dict[str, Any]] = prev_repo_state.get("skills", {})
        prev_head = prev_repo_state.get("head_sha")

        if rate_limited:
            new_repos_state[repo_id] = prev_repo_state or {
                "repo": repo,
                "branch": branch,
                "category": repo_cfg["category"],
                "license_note": repo_cfg.get("license_note", ""),
                "last_checked": check_ts,
                "last_updated": None,
                "head_sha": None,
                "status": "rate_limited",
                "error": "Skipped due to rate limit",
                "skills": {},
            }
            failed_repos.append({"repo": repo, "error": "rate_limited"})
            continue

        tree_payload, err = tree_fetcher(repo, branch, token)
        if err:
            if err == "rate_limited":
                rate_limited = True
            failed_repos.append({"repo": repo, "error": err})
            if prev_repo_state:
                new_repos_state[repo_id] = prev_repo_state
            else:
                new_repos_state[repo_id] = {
                    "repo": repo,
                    "branch": branch,
                    "category": repo_cfg["category"],
                    "license_note": repo_cfg.get("license_note", ""),
                    "last_checked": check_ts,
                    "last_updated": None,
                    "head_sha": None,
                    "status": "error",
                    "error": err,
                    "skills": {},
                }
            continue

        ok_count += 1
        new_blobs = extract_skill_blobs(tree_payload or {})
        tree_sha = (tree_payload or {}).get("sha")
        total_skills += len(new_blobs)

        changes = diff_skill_maps(prev_skills, new_blobs)

        if seed:
            paths_to_fetch = [
                p
                for p, sha in new_blobs.items()
                if p not in prev_skills or prev_skills[p].get("sha") != sha or not prev_skills[p].get("name")
            ]
            fm_map = _fetch_frontmatter_batch(repo, branch, paths_to_fetch, raw_fetcher)

            repo_last_updated = prev_repo_state.get("last_updated")
            commits, c_err = commits_fetcher(repo, branch, token)
            head_sha = prev_head
            if not c_err and commits:
                head_sha = commits[0].get("sha") or tree_sha
                top_date = (
                    commits[0].get("commit", {}).get("committer", {}).get("date")
                    or commits[0].get("commit", {}).get("author", {}).get("date")
                )
                if top_date:
                    repo_last_updated = top_date
            elif c_err == "rate_limited":
                rate_limited = True

            skills_map: Dict[str, Dict[str, Any]] = {}
            for path, sha in sorted(new_blobs.items()):
                if path in fm_map:
                    fm = fm_map[path]
                    name = derive_skill_name(path, fm.get("name"))
                    desc = fm.get("description", "")
                else:
                    prev_item = prev_skills.get(path, {})
                    name = prev_item.get("name") or derive_skill_name(path)
                    desc = prev_item.get("description", "")
                skills_map[path] = {
                    "sha": sha,
                    "name": name,
                    "description": desc,
                    "last_updated": prev_skills.get(path, {}).get("last_updated") or repo_last_updated,
                }

            if commits and not rate_limited:
                seed_entries, latest_skill_date = _collect_seed_changelog_for_repo(
                    repo_cfg, skills_map, commits, token, commit_detail_fetcher
                )
                new_entries.extend(seed_entries)
                if latest_skill_date:
                    repo_last_updated = latest_skill_date
                    for entry in seed_entries:
                        p = entry["skill_path"]
                        if p in skills_map:
                            skills_map[p]["last_updated"] = max(
                                skills_map[p].get("last_updated") or "",
                                entry["date"],
                            )

            new_repos_state[repo_id] = {
                "repo": repo,
                "branch": branch,
                "category": repo_cfg["category"],
                "license_note": repo_cfg.get("license_note", ""),
                "last_checked": check_ts,
                "last_updated": repo_last_updated,
                "head_sha": head_sha or tree_sha,
                "status": "ok",
                "error": None,
                "skills": skills_map,
            }
            continue

        # Normal incremental watch mode
        if not changes:
            new_repos_state[repo_id] = prev_repo_state
            continue

        any_skill_change = True
        changed_paths = [c["skill_path"] for c in changes if c["change_type"] in ("added", "updated") and c["skill_path"]]
        fm_map = _fetch_frontmatter_batch(repo, branch, changed_paths, raw_fetcher)

        head_sha = tree_sha
        repo_last_updated = check_ts
        commits, c_err = commits_fetcher(repo, branch, token)
        if not c_err and commits:
            head_sha = commits[0].get("sha") or tree_sha
            top_date = (
                commits[0].get("commit", {}).get("committer", {}).get("date")
                or commits[0].get("commit", {}).get("author", {}).get("date")
            )
            if top_date:
                repo_last_updated = top_date

        skills_map = {}
        for path, sha in sorted(new_blobs.items()):
            if path in fm_map:
                fm = fm_map[path]
                skills_map[path] = {
                    "sha": sha,
                    "name": derive_skill_name(path, fm.get("name")),
                    "description": fm.get("description", ""),
                    "last_updated": repo_last_updated,
                }
            elif path in prev_skills:
                skills_map[path] = prev_skills[path]
            else:
                skills_map[path] = {
                    "sha": sha,
                    "name": derive_skill_name(path),
                    "description": "",
                    "last_updated": repo_last_updated,
                }

        for ch in changes:
            path = ch["skill_path"] or ""
            ctype = ch["change_type"] or "updated"
            old_sha = ch["old_sha"]
            new_sha = ch["new_sha"]
            if ctype == "removed":
                prev_item = prev_skills.get(path, {})
                skill_name = prev_item.get("name") or derive_skill_name(path)
                summary = f"Removed {path}"
            else:
                item = skills_map.get(path, {})
                skill_name = item.get("name") or derive_skill_name(path)
                desc = item.get("description", "")
                verb = "Added" if ctype == "added" else "Updated"
                summary = desc or f"{verb} {path}"

            new_entries.append(
                make_changelog_entry(
                    repo_cfg=repo_cfg,
                    skill_path=path,
                    skill_name=skill_name,
                    change_type=ctype,
                    old_sha=old_sha,
                    new_sha=new_sha,
                    date=repo_last_updated,
                    summary=summary,
                    diff_url=build_diff_url(
                        repo,
                        branch,
                        path,
                        old_head_sha=prev_head,
                        new_head_sha=head_sha,
                    ),
                    source_url=build_source_url(repo, branch, path),
                    ref_sha=new_sha or old_sha or head_sha or repo_last_updated,
                )
            )

        new_repos_state[repo_id] = {
            "repo": repo,
            "branch": branch,
            "category": repo_cfg["category"],
            "license_note": repo_cfg.get("license_note", ""),
            "last_checked": check_ts,
            "last_updated": repo_last_updated,
            "head_sha": head_sha,
            "status": "ok",
            "error": None,
            "skills": skills_map,
        }

    # Incremental no-op: do NOT touch any files or bump last_checked timestamp
    if not seed and not any_skill_change:
        return {
            "changed": False,
            "seed": False,
            "repos_ok": ok_count,
            "repos_failed": failed_repos,
            "total_skills": total_skills,
            "new_entries": 0,
            "changelog_total": len(old_changelog),
            "files_written": [],
        }

    # Deterministic key order
    ordered_repos = {k: new_repos_state[k] for k in sorted(new_repos_state.keys())}
    merged_changelog = merge_changelog_entries(old_changelog, new_entries)

    # Preserve deterministic last_checked on idempotent --seed if repos snapshot itself did not change
    state_payload = {
        "schema_version": 1,
        "last_checked": check_ts,
        "repos": ordered_repos,
    }
    if seed and old_state.get("repos"):
        def _strip_checked(repos_dict: Dict[str, Any]) -> Dict[str, Any]:
            cleaned = {}
            for k, v in sorted(repos_dict.items()):
                c = dict(v)
                c.pop("last_checked", None)
                cleaned[k] = c
            return cleaned

        if _strip_checked(old_state["repos"]) == _strip_checked(ordered_repos) and merged_changelog == old_changelog:
            return {
                "changed": False,
                "seed": True,
                "repos_ok": ok_count,
                "repos_failed": failed_repos,
                "total_skills": total_skills,
                "new_entries": 0,
                "changelog_total": len(merged_changelog),
                "files_written": [],
            }

    rss_xml = build_rss_xml(merged_changelog, last_build_iso=check_ts)
    files_written: List[str] = []
    if write_json_if_changed(state_path, state_payload):
        files_written.append(str(state_path))
    if write_json_if_changed(changelog_path, merged_changelog):
        files_written.append(str(changelog_path))
    if write_text_if_changed(feed_path, rss_xml):
        files_written.append(str(feed_path))

    return {
        "changed": bool(files_written),
        "seed": seed,
        "repos_ok": ok_count,
        "repos_failed": failed_repos,
        "total_skills": total_skills,
        "new_entries": len(new_entries),
        "changelog_total": len(merged_changelog),
        "files_written": files_written,
    }


def main(argv: Optional[List[str]] = None) -> int:
    parser = argparse.ArgumentParser(description="Watch GitHub repositories for SKILL.md changes.")
    parser.add_argument("--seed", action="store_true", help="Seed initial state, changelog, and RSS feed.")
    parser.add_argument("--repos", type=Path, default=DEFAULT_REPOS_PATH)
    parser.add_argument("--state", type=Path, default=DEFAULT_STATE_PATH)
    parser.add_argument("--changelog", type=Path, default=DEFAULT_CHANGELOG_PATH)
    parser.add_argument("--feed", type=Path, default=DEFAULT_FEED_PATH)
    args = parser.parse_args(argv)

    token = os.environ.get("GITHUB_TOKEN") or None
    stats = run_check(
        repos_path=args.repos,
        state_path=args.state,
        changelog_path=args.changelog,
        feed_path=args.feed,
        seed=args.seed,
        token=token,
    )
    print(json.dumps(stats, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
