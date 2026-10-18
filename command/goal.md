---
description: Start or control a long-running autonomous goal loop (Ralph loop)
---

Goal loop control.

Arguments: `$ARGUMENTS`

Interpret them as one of:
- an objective — start (or replace) the active goal loop
- `status` — report the current loop state
- `pause` — stop the loop continuing on its own
- `resume` — restart a paused loop with a fresh time budget
- `clear` — remove the goal entirely

Flags that may accompany an objective: `--turns N` (continuation turns, default 25, max 500), `--minutes N` (wall clock, default 60), `--seconds N`.

If an objective was given, begin working toward it immediately and verify your work. Use `goal_get` to re-read the objective and `goal_update` to end the loop when the objective is met and verified, or when you are genuinely blocked.