# Journal

## 2026-11-14 — Mocks convention specified

- Asked by the owner after `sentence-selection-expo` pinned the practice there. The global rule had one vague line; the convention existed only in that repo's habit.
- Superseded the "UI changes show pixels first" line in `AGENTS.md`: mocks now live at `docs/mocks/<YYYY-MM-DD>-<slug>/` (`mock.html` + `shot.png`, optional `design.md`), throwaway, never imported by production, formatter-ignored, undo = delete the folder, production moves only after the owner's yes against the screenshot.
- Committed and pushed to `origin/main` (`stussysenik/opencode-setup`) on the owner's explicit yes.
