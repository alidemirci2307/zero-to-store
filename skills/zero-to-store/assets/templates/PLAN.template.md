# PLAN — {{PROJECT_NAME}} Roadmap (INDEX)

> This file is an index (≤200 lines). Phase details live in
> `docs/plan/phase-XX-*.md` files. Finished phases are MARKED, not deleted.
> Subagent tasks are issued from the definitions in the phase files.
> Status: [ ] pending · [~] what is in progress · [x] YYYY-MM-DD · [cancelled] reason
> The Project Hub reads this file live: do NOT change the table columns;
> durations use the form `2h`, `1.5h`, `1h30m`, `45m` (h=hours, m=minutes).

## Dependency Graph
```
P01 contracts (types, fakes, DB schema, tokens, router)
 ├─> P02 auth screens        ├─> P06 auth + account data layer
 ├─> P03 onboarding          ├─> P07 feature A data layer
 ├─> P04 feature A screens   ├─> P08 admin panel
 ├─> P05 settings, legal     └─> P09 release setup, store texts
 └────────── all of them ──────> P10 journeys across features, release
```
Parallel groups: G1 = {P01} · G2 = {P02 … P09} · G3 = {P10}. A phase starts as soon as
its own "Depends" are done, not when the group is (RULES Section 17.4.1). At most 2h per
phase on the longest chain; `node hub/server.mjs --status` shows the chain.
<!-- With Claude Design (RULES Section 3.6): a design phase runs in G1 next to
P01, and every UI phase depends on its approval. -->

## Phase Index
| # | Phase | Status | Depends | Group | Estimate | Start | End | Duration | File |
|---|---|---|---|---|---|---|---|---|---|
| 01 | Core infrastructure | [ ] | — | G1 | 2h | | | | [phase-01](docs/plan/phase-01-core.md) |
| 02 | Auth | [ ] | 01 | G2 | 1.5h | | | | [phase-02](docs/plan/phase-02-auth.md) |

## Statistics
- Completed: 0 / N phases (0%)
- Total elapsed time: — · Average phase duration: —
- Estimated remaining time: — (accounting for parallel groups)
- Pauses over 30 minutes and their reason: —
- Last updated: —

## Phase Completion Log
<!-- Each line starts with "- ". Example:
- [x] P01 — 2026-09-01 10:00 → 12:10 (2h10m; subagent 1h40m, audit 30m). Tests 31 (8 happy · 13 edge · 10 negative), TODO +1, needs +0, decisions +2 -->
