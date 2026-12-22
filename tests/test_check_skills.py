#!/usr/bin/env python3
"""Fixture-only unit tests for scripts/check_skills.py (no network access)."""

from __future__ import annotations

import json
from pathlib import Path
import sys
import tempfile
import unittest
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import check_skills  # noqa: E402


class TestCheckSkillsHelpers(unittest.TestCase):
    def test_parse_frontmatter_quoted_and_multiline(self) -> None:
        md = """---
name: "my-skill"
description: >
  Helps agents audit code
  with deterministic checks.
---
# Body
"""
        parsed = check_skills.parse_frontmatter(md)
        self.assertEqual(parsed["name"], "my-skill")
        self.assertEqual(parsed["description"], "Helps agents audit code with deterministic checks.")

    def test_extract_skill_blobs_ignores_non_skill_files(self) -> None:
        tree = {
            "sha": "tree-1",
            "tree": [
                {"path": "README.md", "type": "blob", "sha": "aaa"},
                {"path": "docs/SKILL.md.bak", "type": "blob", "sha": "bbb"},
                {"path": "SKILL.md", "type": "blob", "sha": "111"},
                {"path": "skills/alpha/SKILL.md", "type": "blob", "sha": "222"},
                {"path": "skills/alpha", "type": "tree", "sha": "333"},
                {"path": "skills/alpha/notes.md", "type": "blob", "sha": "444"},
            ],
        }
        blobs = check_skills.extract_skill_blobs(tree)
        self.assertEqual(blobs, {"SKILL.md": "111", "skills/alpha/SKILL.md": "222"})

    def test_diff_skill_maps_added_updated_removed(self) -> None:
        old = {
            "skills/keep/SKILL.md": {"sha": "sha-keep"},
            "skills/mod/SKILL.md": {"sha": "sha-old"},
            "skills/gone/SKILL.md": {"sha": "sha-gone"},
        }
        new = {
            "skills/keep/SKILL.md": "sha-keep",
            "skills/mod/SKILL.md": "sha-new",
            "skills/add/SKILL.md": "sha-add",
        }
        changes = check_skills.diff_skill_maps(old, new)
        self.assertEqual(
            changes,
            [
                {"skill_path": "skills/add/SKILL.md", "change_type": "added", "old_sha": None, "new_sha": "sha-add"},
                {"skill_path": "skills/mod/SKILL.md", "change_type": "updated", "old_sha": "sha-old", "new_sha": "sha-new"},
                {"skill_path": "skills/gone/SKILL.md", "change_type": "removed", "old_sha": "sha-gone", "new_sha": None},
            ],
        )


class TestRunCheckWorkflow(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory()
        self.base = Path(self.tmp.name)
        self.repos_path = self.base / "repos.json"
        self.state_path = self.base / "data" / "state.json"
        self.changelog_path = self.base / "data" / "changelog.json"
        self.feed_path = self.base / "public" / "feed.xml"

        self.repos_path.write_text(
            json.dumps(
                [
                    {
                        "id": "demo-repo",
                        "repo": "acme/demo-skills",
                        "branch": "main",
                        "category": "engineering",
                        "license_note": "MIT",
                        "enabled": True,
                    }
                ]
            ),
            encoding="utf-8",
        )

    def tearDown(self) -> None:
        self.tmp.cleanup()

    def test_unchanged_run_is_noop_and_does_not_touch_files(self) -> None:
        initial_state = {
            "schema_version": 1,
            "last_checked": "2026-12-20T00:00:00Z",
            "repos": {
                "demo-repo": {
                    "repo": "acme/demo-skills",
                    "branch": "main",
                    "category": "engineering",
                    "license_note": "MIT",
                    "last_checked": "2026-12-20T00:00:00Z",
                    "last_updated": "2026-12-19T12:00:00Z",
                    "head_sha": "head-1",
                    "status": "ok",
                    "error": None,
                    "skills": {
                        "skills/alpha/SKILL.md": {
                            "sha": "blob-1",
                            "name": "alpha",
                            "description": "Alpha skill",
                            "last_updated": "2026-12-19T12:00:00Z",
                        }
                    },
                }
            },
        }
        self.state_path.parent.mkdir(parents=True, exist_ok=True)
        self.feed_path.parent.mkdir(parents=True, exist_ok=True)
        state_text = json.dumps(initial_state, indent=2) + "\n"
        self.state_path.write_text(state_text, encoding="utf-8")
        self.changelog_path.write_text("[]\n", encoding="utf-8")
        self.feed_path.write_text("<rss version=\"2.0\"></rss>\n", encoding="utf-8")

        def fake_tree(repo, branch, token):
            return {
                "sha": "tree-new-readme-only",
                "tree": [
                    {"path": "README.md", "type": "blob", "sha": "readme-changed"},
                    {"path": "skills/alpha/SKILL.md", "type": "blob", "sha": "blob-1"},
                ],
            }, None

        stats = check_skills.run_check(
            repos_path=self.repos_path,
            state_path=self.state_path,
            changelog_path=self.changelog_path,
            feed_path=self.feed_path,
            seed=False,
            now_iso="2026-12-22T09:00:00Z",
            tree_fetcher=fake_tree,
        )

        self.assertFalse(stats["changed"])
        self.assertEqual(stats["files_written"], [])
        self.assertEqual(self.state_path.read_text(encoding="utf-8"), state_text)
        self.assertEqual(self.changelog_path.read_text(encoding="utf-8"), "[]\n")

    def test_detects_added_updated_removed_and_writes_rss(self) -> None:
        initial_state = {
            "schema_version": 1,
            "last_checked": "2026-12-20T00:00:00Z",
            "repos": {
                "demo-repo": {
                    "repo": "acme/demo-skills",
                    "branch": "main",
                    "category": "engineering",
                    "license_note": "MIT",
                    "last_checked": "2026-12-20T00:00:00Z",
                    "last_updated": "2026-12-19T12:00:00Z",
                    "head_sha": "head-old",
                    "status": "ok",
                    "error": None,
                    "skills": {
                        "skills/alpha/SKILL.md": {
                            "sha": "blob-old",
                            "name": "alpha",
                            "description": "Old alpha",
                            "last_updated": "2026-12-19T12:00:00Z",
                        },
                        "skills/old/SKILL.md": {
                            "sha": "blob-gone",
                            "name": "old-skill",
                            "description": "To remove",
                            "last_updated": "2026-12-18T12:00:00Z",
                        },
                    },
                }
            },
        }
        self.state_path.parent.mkdir(parents=True, exist_ok=True)
        self.state_path.write_text(json.dumps(initial_state), encoding="utf-8")
        self.changelog_path.write_text("[]", encoding="utf-8")

        raw_docs = {
            "skills/alpha/SKILL.md": "---\nname: alpha-v2\ndescription: Updated alpha desc\n---\n",
            "skills/beta/SKILL.md": "---\nname: beta\ndescription: Brand new beta skill\n---\n",
        }

        def fake_tree(repo, branch, token):
            return {
                "sha": "tree-2",
                "tree": [
                    {"path": "README.md", "type": "blob", "sha": "ignored-readme"},
                    {"path": "skills/alpha/SKILL.md", "type": "blob", "sha": "blob-new"},
                    {"path": "skills/beta/SKILL.md", "type": "blob", "sha": "blob-beta"},
                ],
            }, None

        def fake_commits(repo, branch, token):
            return [{"sha": "head-new", "commit": {"committer": {"date": "2026-12-22T01:00:00Z"}}}], None

        stats = check_skills.run_check(
            repos_path=self.repos_path,
            state_path=self.state_path,
            changelog_path=self.changelog_path,
            feed_path=self.feed_path,
            seed=False,
            now_iso="2026-12-22T02:00:00Z",
            tree_fetcher=fake_tree,
            raw_fetcher=lambda r, b, p: raw_docs.get(p),
            commits_fetcher=fake_commits,
        )

        self.assertTrue(stats["changed"])
        self.assertEqual(stats["new_entries"], 3)

        changelog = json.loads(self.changelog_path.read_text(encoding="utf-8"))
        self.assertEqual(len(changelog), 3)
        by_type = {e["change_type"]: e for e in changelog}
        self.assertEqual(set(by_type.keys()), {"added", "updated", "removed"})
        self.assertEqual(by_type["added"]["skill_name"], "beta")
        self.assertEqual(by_type["updated"]["skill_name"], "alpha-v2")
        self.assertEqual(by_type["removed"]["skill_name"], "old-skill")
        for e in changelog:
            for field in (
                "id",
                "date",
                "repo",
                "repo_id",
                "category",
                "skill_path",
                "skill_name",
                "change_type",
                "old_sha",
                "new_sha",
                "diff_url",
                "source_url",
                "summary",
            ):
                self.assertIn(field, e)

        rss_text = self.feed_path.read_text(encoding="utf-8")
        # Safe: parses only locally generated RSS XML from fixture data (stdlib-only test suite).
        root = ET.fromstring(rss_text)
        self.assertEqual(root.tag, "rss")
        self.assertEqual(root.attrib.get("version"), "2.0")
        items = root.findall("./channel/item")
        self.assertEqual(len(items), 3)
        titles = [i.findtext("title") or "" for i in items]
        self.assertTrue(any("[ADDED]" in t and "beta" in t for t in titles))
        self.assertTrue(any("[UPDATED]" in t and "alpha-v2" in t for t in titles))
        self.assertTrue(any("[REMOVED]" in t and "old-skill" in t for t in titles))

    def test_seed_is_idempotent(self) -> None:
        raw_docs = {"skills/gamma/SKILL.md": "---\nname: gamma\ndescription: Gamma skill\n---\n"}
        tree_fn = lambda r, b, t: (
            {"sha": "t1", "tree": [{"path": "skills/gamma/SKILL.md", "type": "blob", "sha": "g1"}]},
            None,
        )
        commits_fn = lambda r, b, t: (
            [
                {
                    "sha": "c1",
                    "commit": {
                        "message": "feat: add gamma skill",
                        "committer": {"date": "2026-12-21T10:00:00Z"},
                    },
                }
            ],
            None,
        )
        detail_fn = lambda r, sha, t: (
            {"files": [{"filename": "skills/gamma/SKILL.md", "status": "added", "sha": "g1"}]},
            None,
        )

        first = check_skills.run_check(
            repos_path=self.repos_path,
            state_path=self.state_path,
            changelog_path=self.changelog_path,
            feed_path=self.feed_path,
            seed=True,
            now_iso="2026-12-22T00:00:00Z",
            tree_fetcher=tree_fn,
            raw_fetcher=lambda r, b, p: raw_docs.get(p),
            commits_fetcher=commits_fn,
            commit_detail_fetcher=detail_fn,
        )
        self.assertTrue(first["changed"])
        self.assertEqual(first["changelog_total"], 1)

        second = check_skills.run_check(
            repos_path=self.repos_path,
            state_path=self.state_path,
            changelog_path=self.changelog_path,
            feed_path=self.feed_path,
            seed=True,
            now_iso="2026-12-22T01:00:00Z",
            tree_fetcher=tree_fn,
            raw_fetcher=lambda r, b, p: raw_docs.get(p),
            commits_fetcher=commits_fn,
            commit_detail_fetcher=detail_fn,
        )
        self.assertFalse(second["changed"])
        self.assertEqual(second["files_written"], [])


if __name__ == "__main__":
    unittest.main()
