# CLAUDE.md — {{PROJECT_NAME}}

> This file is an INDEX (≤400 lines). It carries no detail; it points to the
> relevant docs/ file for each topic. Every session reads this file, then opens
> only the documents its task needs.
>
> **Conversation language: {{CONVERSATION_LANGUAGE}}.** Every message to the
> user is in this language, even when files, tools or subagents are in
> English (RULES Section 17.10).

## 0. Session Start Procedure
1. Read this file.
2. Read the `PLAN.md` index; summarize for the user the finished phases, the
   next phase, the estimated remaining time and the decisions Claude made on
   its own since the last session (`docs/DECISIONS.md`). Open only the file of the
   phase being worked on.
3. Read `TODO.md`; remind the user of pending items in priority order.
4. Start the Project Hub (`node hub/server.mjs`, in the background) and run
   `node hub/server.mjs --status`. Do the entries listed under CLAUDE
   yourself, process submitted ones with the `hub/README.md` flow, fix every
   `!` line, and summarize only what is the user's as "what I am waiting on
   from you", with links.
5. Check tool status (Section 2); remind the user of anything missing.
6. Only then start the work.

## 1. Project Summary
- **Project name:** {{PROJECT_NAME}} — **What it does:** {{SHORT_DESCRIPTION}}
- **Bundle ID:** {{BUNDLE_ID}} (CANNOT BE CHANGED)
- **Languages:** {{LANGUAGES}} | Default: {{DEFAULT_LANGUAGE}}
- **Web presence:** {{WEB_PRESENCE}} — **Admin panel:** {{PANEL}} — **Hosting:** {{HOSTING}}
- **Stack:** Flutter (Riverpod, go_router) · Firebase Analytics + Crashlytics ·
  backend: {{BACKEND}} · monetization: {{MONETIZATION}} · design: {{DESIGN_APPROACH}}
  (all kickoff answers: `docs/PRODUCT.md`, decisions: `docs/DECISIONS.md`)
- **Repo:** monorepo — only the chosen apps (`apps/mobile` · `apps/panel` · `apps/web`) · shared backend folder
  (each app has its own version/CHANGELOG/tag: `mobile/vX.Y.Z` — RULES Section 15)
- **Release:** `./release.sh mobile all internal` → after testing,
  `./release.sh mobile all promote` · `./release.sh web` · `./release.sh panel` ·
  version diff: `./release.sh changes <app>` (details: `docs/RELEASE.md`)

## 2. Tool (MCP/CLI) Status
| Tool | Status | Note |
|---|---|---|
| Backend tools ({{BACKEND}}: Supabase MCP + CLI, or Firebase CLI) | {{CONNECTED/MISSING}} | |
| Firebase CLI + FlutterFire CLI (always) | {{CONNECTED/MISSING}} | |
| Chrome MCP (console work, RULES Section 16.7) | {{CONNECTED/MISSING}} | |
| RevenueCat MCP (if purchases) | {{CONNECTED/MISSING}} | |
| GitHub CLI (`gh`) | {{CONNECTED/MISSING}} | |
| Claude Design (Artifact tool, if chosen) | {{CONNECTED/MISSING}} | |

## 3. RULES — STRICT
All project rules live in **`docs/RULES.md`** and are STRICT.
Read the relevant section before doing any work. Summary reminder:
- SOLID + Clean Architecture, feature-first; no file exceeds 300 lines
- All text goes through i18n (ARB); no hardcoded strings
- Every screen: loading/empty/error/offline + back button behavior
- Every feature ships with analytics events + Crashlytics breadcrumbs
- Every phase has a test matrix with edge and negative cases, written before the code; no feature is done until they pass on an Android emulator + iOS simulator (RULES Section 19)
- Sign-in is Google + Apple only (no email); guest mode when the core works without an account
- Monetization as chosen: AdMob ads hidden for premium, IAP via RevenueCat, a policy-safe paywall (RULES Section 3.9)
- UI follows the approved design exactly (`docs/design/DESIGN.md`)
- Phases run in PARALLEL, each as soon as its own dependencies are done (`node hub/server.mjs --status` → START NOW; RULES Section 17.4.1). The main session conducts with the user's model; subagents use the family name in `.claude/settings.json` (`CLAUDE_CODE_SUBAGENT_MODEL`), also passed as `model` (RULES Section 17.5); questions between phases: {{PHASE_QUESTIONS}} (`none` = all questions are asked at the start, during planning — RULES Section 17.7)
- Decisions on the way: Claude decides with best practices, never alone on money, legal or irreversible steps, and logs each one in `docs/DECISIONS.md` (RULES Section 17.12)
- Claude does it (CLI, MCP, Chrome — RULES Section 16.7) after one yes for the setup batch; the user gets only what has an `onlyUser` reason
- Keys: never ask for them, never see them; `node hub/secret.mjs` moves them (RULES Section 16.8, recipes: `hub/SECRETS.md`)
- Ask last: look it up, make it, decide it, work around it — then ask (RULES Section 17.13)
- Store operations only in the account of `docs/accounts.json`: `node scripts/accounts.mjs check play|apple …` before every console action; several accounts → ALWAYS ask, never guess (Section 12.8)
- Store texts/visuals in EVERY supported language; run `fastlane check_metadata` before release
- Detailed information is written under docs/; only a reference goes here

## 4. Document Map (read for detail)
| Topic | File |
|---|---|
| Kickoff answers: idea, audience, v1 scope, stack choices | `docs/PRODUCT.md` |
| Design brief, approved Design System + canvas links, approval date | `docs/design/` |
| Architecture, folder structure, base structures, component list | `docs/ARCHITECTURE.md` |
| DB schema (dump), RLS, indexes | `docs/DB_SCHEMA.md` |
| Auth flows, provider settings, account deletion | `docs/AUTH.md` |
| Push: payload schema, route list, device_tokens | `docs/PUSH.md` |
| Ad placement plan, ad units, RevenueCat products/entitlements | `docs/MONETIZATION.md` |
| Analytics event table, user properties | `docs/ANALYTICS.md` |
| Release process, fastlane, key paths, changelog flow, CORRECT store accounts, test links | `docs/RELEASE.md` |
| Post-launch operations: autonomy level, schedule, SLO, reports (`docs/ops/`), metrics (`ops/`) | `docs/OPS.md` |
| ASO: name/package name decision, keyword tables, store texts, visual messages, experiments | `docs/ASO.md` |
| SEO: keyword-page mapping, Lighthouse results, Search Console | `docs/SEO.md` |
| Store visuals production (capture + render) | `tool/store_screenshots/README.md` |
| Web CI/CD workflows, secret names | `docs/CICD.md` |
| Tests: levels, edge/negative catalog, how to cause hard situations | `docs/TESTING.md` |
| Store requirements and deadlines, dated (re-check before a production release) | `docs/STORE_FACTS.md` |
| Security: threats, findings, list of keys with end dates (no values) | `docs/SECURITY.md` |
| How to get each key without seeing it | `hub/SECRETS.md` |
| Admin panel structure and managed fields | `docs/ADMIN_PANEL.md` |
| Decision log (date — decision — rationale) | `docs/DECISIONS.md` |
| Phase details | `docs/plan/phase-XX-*.md` |
| Project Hub: need record schema, processing flow, PLAN.md format | `hub/README.md` |

## 5. Working Files
- **`PLAN.md`** — phase index, statuses, durations, statistics (finished items are marked)
- **`TODO.md`** — out-of-plan/deferred work (removed when done)
- **Project Hub** — `node hub/server.mjs --open` → http://127.0.0.1:{{PORT}}
  live plan + Needs Center (what only the user can do; what Claude does itself)
- **`CHANGELOG.md`** — released versions
