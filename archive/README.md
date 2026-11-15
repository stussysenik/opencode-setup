# Archive

Dated full snapshots of device-specific forks and pre-merge roots of this lineage.

Naming: `<ROOT>.<device>-<YYYY-MM-DD>.md`
(e.g. `AGENTS.seniks-MacBook-Air-2026-11-15.md`).

A snapshot here is a whole file, never a delta. If a device's loaded copy ever
drifts from canonical, or a merge replaces the root, drop the old file in this
directory in the same change. Git history remains the canonical line; these
files preserve what actually loaded on that machine, byte-for-byte.
