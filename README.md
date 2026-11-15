# opencode-setup

The canonical global rules for OpenCode sessions on this machine, versioned.
`opencode.json` `instructions` points at this repo's `AGENTS.md`; do not keep
a hand-made copy anywhere — `git pull` is the update path.

## Roles

- `AGENTS.md` — the rules that load in every OpenCode session: craft,
  skill routing (which skill when), blast-radius gating, delivery gate.
- `command/goal.md`, `plugin/goal.ts` — the goal-loop plugin and its CLI.
- `opencode.jsonc` — the LongCat provider template (apiKey via
  `~/.secrets/longcat-key`, never committed values).
- `CREATED.md` — snapshot provenance.

## Device wiring

```bash
# laptop / each device once:
gh repo clone stussysenik/opencode-setup ~/Desktop/opencode-setup
# opencode.json -> "instructions": ["/Users/senik/Desktop/opencode-setup/AGENTS.md"]

# update to the latest rules:
git -C ~/Desktop/opencode-setup pull
```

Claude Code loads Claude's base from the sibling repo `stussysenik/CLAUDE.md`
via `~/.claude/CLAUDE.md -> ~/Desktop/claude-md/CLAUDE.md`; the two bases are
separate on purpose and both are owner-controlled (see Governance below).

## Change protocol

Owner-controlled. Propose, quote the diff, wait for yes, edit, commit.
Project `AGENTS.md` files outrank this one and hold repo deltas only.

## Status — experimental (2026-11-14)

The global-rules consolidation is an in-flight optimization, not a settled
release: bases are git-owned, owner-gated, and every change is a commit you
can revert. Treat device docs and the sync script as experimental surfaces —
report drift, don't trust stale copies.

## Devices

- `devices/seniks-MacBook-Air.md` — verified facts for this machine.
- `devices/pop-os.md` — unverified skeleton; fill in on the next pop-os session.
- Per-device wiring lives in `~/.config/opencode/opencode.json` and symlinks,
  never in this repo's history.

## Skills catalog

`scripts/sync-skills.sh` clones or updates the vendor libraries
(addyosmani/agent-skills, mattpocock/skills, expo/skills) and links every
stable skill into `~/.agents/skills`; `--claude` mirrors the catalog into
`~/.claude/skills` without touching Claude-owned dirs. `git pull && ./scripts/sync-skills.sh`
is the full update. OpenCode has no Expo plugin in a registry (plugin installs
exist only for Claude/Codex), so expo/skills rides the vendored-git path here;
the Expo MCP server (docs-on-demand, `npx expo install` via agent) is a
separate, optional step documented at docs.expo.dev/eas/ai/mcp/. Restart
opencode after a sync.

## Lineage & archive policy (2026-11-15)

- **Keep every copy.** Nothing is deleted. Any version that ever loaded, or any
  pre-merge root replaced by a merge, is preserved as a whole dated file in
  `archive/`, named `<ROOT>.<device>-<YYYY-MM-DD>.md`
  (e.g. `AGENTS.seniks-MacBook-Air-2026-11-15.md`).
- **The root file is the frontier.** It is always the most recent maintained
  version for this lineage — the one the wiring loads. Frontiers move forward;
  `archive/` never does.
- **Provenance is deterministic.** Any merged or adapted section carries a
  grep-able source tag on its heading line: `← <repo> §<section>` (ported
  unchanged) or `↔ <repo> §<section>` (adapted). Original sections carry no
  tag. A legend at the top of the file defines the tags; nothing is
  "inspired by" — every borrowed rule names its source. `grep -E '^## .* [←↔] '`
  lists every borrowed rule and where it came from.
- **Merges are owner-gated and snapshot-first.** Propose → quote the diff →
  yes → snapshot the pre-merge root into `archive/` → edit → commit. A merge
  never erases the lineages it draws from; each lineage keeps loading for its
  own harness until the owner rewires it.
