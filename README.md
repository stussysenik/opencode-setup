# opencode-setup

Versioned global rules loaded into every OpenCode session on this machine, with a skill catalog and a lineage archive.

**Reviewed 2026-11-27** · 2026-10-18 → 2026-11-15 · 15 commits

- **What it is** — Owner-controlled `AGENTS.md` plus a goal-loop plugin, a LongCat provider template and a skill-sync script.
- **Focus** — One canonical rule set that stays reproducible across harnesses and devices.
- **Learning outcome** — Wire a new device with a clone and a symlink, then know which skill fires at which rung.
- **Innovation** — Every borrowed rule carries a `←` or `↔` source tag and `archive/` freezes pre-merge roots; the root moves forward while old lineages keep loading for their own harness.
- **Build** — 28 days, 15 commits

## Screenshots / evidence

No captured visual surface — rules repository, no UI or screenshots.

## Run

```bash
gh repo clone stussysenik/opencode-setup ~/Desktop/opencode-setup
git -C ~/Desktop/opencode-setup pull
git pull && ./scripts/sync-skills.sh
```

## Details

`opencode.json` points `instructions` at `AGENTS.md`; provider keys live in `~/.secrets/longcat-key`. Claude Code loads a separate owner-controlled base from the sibling CLAUDE.md repo — the two bases are deliberately distinct.
