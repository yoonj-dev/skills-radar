# Skills Radar (`skills.on-tap.xyz`)

Zero-cost static changelog tracking `SKILL.md` changes across official and community AI agent skill repositories.

## How It Works
- `repos.json` lists watched repositories (`id`, `repo`, `branch`, `category`, `license_note`, `enabled`).
- `scripts/check_skills.py` (Python 3 stdlib only, zero external deps) inspects GitHub git trees for `SKILL.md` blob SHAs.
- When changes are detected, it updates `data/state.json`, appends metadata to `data/changelog.json`, and regenerates `public/feed.xml` (RSS 2.0).
- `.github/workflows/watch-skills.yml` runs daily at `00:00 UTC` (09:00 KST) and commits only when data actually changes.
- Non-`SKILL.md` changes are ignored.

## Local Development

```bash
npm install
npm run dev
```

Build static output to `dist/`:

```bash
npm run build
```

## Watcher & Tests

Run unit tests (fixture-only, no network):

```bash
python3 -m unittest discover -s tests -v
```

Seed initial baseline data from GitHub API:

```bash
GITHUB_TOKEN="$(gh auth token)" python3 scripts/check_skills.py --seed
```

## Adding a Repository

1. Add an entry to `repos.json`:

```json
{
  "id": "owner-repo",
  "repo": "owner/repo",
  "branch": "main",
  "category": "engineering",
  "license_note": "MIT",
  "enabled": true
}
```

   Allowed categories: `official`, `engineering`, `security`, `research`, `directory`.
2. Re-run `python3 scripts/check_skills.py --seed` (or let the daily workflow pick it up).
3. Verify tests and build, then commit and push.

## Notes
- `heilcheng/awesome-agent-skills` is a curated directory repository with `0` `SKILL.md` blobs and is tracked under the `directory` category.
- All referenced skills remain licensed and owned by their upstream repositories.
