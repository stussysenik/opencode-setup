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
