# Device — seniks-MacBook-Air

Verified 2026-11-14.

## Machine

- macOS, Apple Silicon. Shell: zsh (non-interactive shells have no `~/Library/pnpm/bin` content — that dir exists but is empty; ignore it).
- Homebrew node at `/opt/homebrew/bin/node` — **node v26.5.1, no corepack** (node 26 dropped it; do not rely on `corepack enable`).
- `pnpm` installed globally: `npm i -g pnpm@10.33.0` (2026-11-14) → `/opt/homebrew/bin/pnpm`. This machine is NOT on pnpm/corepack automagic; keep npm-install parity.
- `gh` authenticated as stussysenik (keyring).
- Disk pressure: Data volume at 97–98% full (5–6 GB free); ENOSPC killed simulator downloads before.

## Paths

- OpenCode global rules: `~/Desktop/opencode-setup/AGENTS.md` (loaded via `instructions` in `~/.config/opencode/opencode.json`).
- Claude Code base: `~/.claude/CLAUDE.md` → symlink → `~/Desktop/claude-md/CLAUDE.md`.
- Shared skill catalog: `~/.agents/skills` (78 at 2026-11-14). Vendors (do not hand-edit): `~/.agents/agent-skills` (addyosmani), `~/.agents/mattpocock-skills` (mattpocock). Local real-dir keepers: `grill-me` (differs from upstream), `matt-pocock-typescript` (custom).
- `scripts/sync-skills.sh --claude` mirrors the catalog into `~/.claude/skills`.

## Ports observed

- `:8081` held by another project (`poker-trainer`, pid 47530) — agent servers fall back automatically.
- `:8082` fallback for this project's Metro; `:8084` used by agent-cli sims for clean-writer smoke.
- `clean-writer-expo` targets Expo Go SDK 58.0.25 (validated in simulator).

## Gotchas

- Expo install alignment: always `npx expo install --fix` (never hand edits); `expo-doctor` must be 20/20 before claiming done.
- SDK Go: iOS 18.6 Simulator; Expo Go SDK 58 on iPhone (older Expo Go cannot be sideloaded).
- Simulator smoke: `npx expo export --platform ios --clear` or agent-cli `smoke --ios --port 8084`.
- CI pins Node 22; the machine runs Node 26 — engine mismatch is tolerated locally, not a license to change the pin.
