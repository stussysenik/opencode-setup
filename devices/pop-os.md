# Device — pop-os

**Unverified — fill in on the next pop-os session.** Everything below is a
reminder list, not a fact sheet.

- [ ] `node`, `pnpm`/`corepack` state and PATH
- [ ] OpenCode global wiring: `instructions` in `~/.config/opencode/opencode.json`
      must point at this repo's `AGENTS.md` (or stay behind a symlink — record which).
- [ ] Claude Code base: `~/.claude/CLAUDE.md` → symlink → clone of `stussysenik/CLAUDE.md`
- [ ] Skills catalog state (`~/.agents/skills`) and whether `scripts/sync-skills.sh --claude` was run
- [ ] Ports, simulators/emulators, SDK versions running on this machine
- [ ] Any device-specific overrides (provider keys, MCP endpoints) — these belong in
      this file or `~/.config/opencode/opencode.json` locally, never in this repo's history

Commit diffs to this file go through the owner gate (propose → yes → commit).
