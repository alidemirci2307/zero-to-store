# Phase {{NO}}: {{PHASE_NAME}}

> Status: [ ] · Depends: {{DEPENDS_ON}} · Blocks: {{BLOCKS}} ·
> Parallel group: {{GROUP}} · Estimate: {{ESTIMATE}} · Actual: —

## Goal and Scope
- In scope: ...
- Out of scope: ...
- **Rules:** sections of `docs/RULES.md` to read before the first line: 2, 19, ... (screens: 3, 4 · data: 13, 20 · sign-in: 5 · purchases and ads: 8 · push: 9 · panel: 7 · website: 6, 10 · release: 12)

## Files / Folder Structure
- This phase works ONLY in these folders: `apps/mobile/lib/features/xxx/`, `apps/panel/src/features/xxx/`, ...
- Commit scope: `feat(mobile)`, `feat(panel)`, `feat(web)`, `feat(supabase)` — separate commit per app
- Need to touch shared files (router/DI/ARB/migration): ... —
  the main session merges them in the integration step.

## Base Structures, Components, Packages
- ...

## DB / API / Channels
- ...

## Cross-Cutting Concerns (RULES.md Section 17.3.1 — fill in all, write "none" if not applicable)
- **Analytics events:** event_name(parameters) — when
- **Crashlytics:** breadcrumb/non-fatal points
- **i18n:** text keys + languages
- **Back button:** per screen
- **Loading/empty/error/offline:** per screen
- **Ads:** format + placement + premium exemption / none
- **Notifications:** payload route + tap target / none
- **RLS/security:** affected tables / none
- **Admin panel sync:** required panel screen / none
- **Decisions already made:** choices this phase must not reopen, with their reasons (RULES Section 17.11) / none
- **Design:** artboards this phase implements (`docs/design/DESIGN.md`) / none
- **Keys and accounts:** what this phase needs and who gets it — Claude (how: `hub/SECRETS.md`) or the user (Needs Center record id + its `onlyUser` reason) / none
- **Docs update:** docs/ files to update at the end of the phase

## Test Matrix
<!-- RULES Section 19: written BEFORE the code, from the catalog in docs/TESTING.md.
Type: happy, edge (valid but extreme) or negative (must not work, or goes wrong). Every feature
has all three; edge + negative rows outnumber the happy ones.
Test: `test file` → the name of the test, or "manual: why it cannot be automated". The hub looks
inside the file: an empty, skipped or missing test does not count.
If the phase adds no behavior, replace the table with "none — the reason".
Example:
| T4 | negative | the save request times out | translated error, nothing saved twice, retry works | `apps/mobile/test/features/profile/save_test.dart` → a timeout saves nothing twice | -->
| # | Type | Situation | Expected result | Test |
|---|---|---|---|---|
| T1 | happy | ... | ... | ... |
| T2 | edge | ... | ... | ... |
| T3 | negative | ... | ... | ... |

## Done Criteria
<!-- Tick as the work progresses: the Project Hub shows progress live from these boxes. -->
- [ ] Phases with screens: the pictures of `test/design` were compared with the artboards; differences fixed or explained in `docs/design/REVIEW.md` (Section 3.13)
- [ ] ...
- [ ] Every test matrix row passes, edge and negative rows included
- [ ] Each critical negative test was seen failing once with its guard removed (RULES Section 19.7)
- [ ] Verified on an Android emulator + iOS simulator
- [ ] Main session audit passed (rules + cross-cutting concerns present in code)
- [ ] Relevant docs/ files updated, PLAN.md index marked

## Dependencies
- Coming from previous phases: ...
- Handed over to the next phase: ...
