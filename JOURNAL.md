# Journal

## 2026-11-14 — Mocks convention specified

- Asked by the owner after `sentence-selection-expo` pinned the practice there. The global rule had one vague line; the convention existed only in that repo's habit.
- Superseded the "UI changes show pixels first" line in `AGENTS.md`: mocks now live at `docs/mocks/<YYYY-MM-DD>-<slug>/` (`mock.html` + `shot.png`, optional `design.md`), throwaway, never imported by production, formatter-ignored, undo = delete the folder, production moves only after the owner's yes against the screenshot.
- Committed and pushed to `origin/main` (`stussysenik/opencode-setup`) on the owner's explicit yes.

## 2026-11-15 — Lineage & archive policy recorded

- Asked by the owner while consolidating the rule bases: each repo keeps every
  copy it has ever loaded — root file is the lineage frontier, `archive/` holds
  whole dated snapshots, merged sections carry grep-able source tags
  (`←`/`↔`), merges are owner-gated and snapshot-first.
- Policy section added to README; `archive/` created with the convention. No
  rules changed. The opencode wiring question stays open by design; this
  machine still rides `~/.config/opencode/AGENTS.md` -> `~/.gemini/GEMINI.md`.

## 2026-11-27 — portfolio README

- Rewrote README.md as an engineering-portfolio showcase from the prior README, AGENTS.md, package.json and git history
- Evidence: no captured images; rules repo with no visual surface, run commands kept verbatim
