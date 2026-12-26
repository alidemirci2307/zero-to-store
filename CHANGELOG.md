# Changelog

All notable changes to zero-to-store are documented here.
Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) · Versioning: [SemVer](https://semver.org/).
The version in `.claude-plugin/plugin.json` is what users receive on update — `scripts/release.sh` bumps it.

## [Unreleased]
### Added
### Changed
### Fixed
### Removed

## [1.4.0] - 2026-12-26
### Added
- **Security to today's standards** (Sections 20.8–20.14): OWASP MASVS/MASTG 2, ASVS 5 and Top 10:2025 as the yardstick; passkeys, second factor for admins checked in the data layer, app attestation, security headers. `scripts/check-security.mjs` stops CI and releases on keys in the app, disabled certificate checks, tokens in plain storage, SQL glued from values, raw HTML, missing headers and workflows with too many rights.
- **Leaked keys and packages with known holes** are searched in CI on every push and once a week (gitleaks, osv-scanner). New package versions wait 3 days, and a package that is suddenly published in a less trusted way is refused (pnpm).
- **Memory and speed are tested** (Section 4.5): the starter's widget tests fail when a screen leaves something in memory; `scripts/check-performance.mjs` finds full-size images, lists built at once, forgotten timers and pages with too much JavaScript.
- **Fast queries in every database** (Section 13.14): one set of rules and a way to prove the plan for Postgres, MySQL, SQLite, Firestore and MongoDB; missing foreign key indexes, slow access rules, `select *`, `OFFSET` and requests in loops are found automatically. `query_plan_test.sql.template` tests a query over 20,000 rows; Supabase's own advisors run in CI.
- `firebase-spa.json.template`: page routing, cache and security headers for a panel on Firebase Hosting.
### Changed
- Every GitHub Action is pinned to a commit, checkouts keep no token, and deploys no longer use a shared cache.
- Android backups of new apps leave the stored sign-in out.

## [1.3.0] - 2026-12-26
### Added
- **Never the wrong store account** (Section 12.8): with rights in several accounts Claude always asks which one, in every mode and as a question of its own. `scripts/accounts.mjs` keeps the answer, checks it before every console action, and `release.sh` stops when the Play key, the Apple issuer or the Team ID belong to another account. Firebase, GitHub, Supabase and the others follow the same rule.
- **Faster builds** (Section 17.4.1): contracts and fakes first, so screens, backend and panel start together; small phases that start when their own dependencies are done, not when a group ends; nothing saved for the end. `--status` prints what can start now, the longest chain and the phases to split.
- **You choose the subagent model** (Section 17.5): one setting in `.claude/settings.json`, by default the newest Sonnet. The session you write in conducts and keeps its own model.
- **Clean-architecture starter** (`assets/app`): a working Flutter sample feature with 44 happy, edge and negative tests, installed with one command after `flutter create`, which also raises the iOS target to 15 for Xcode 27 (Section 2.3).
- **Architecture check** (`scripts/check-architecture.mjs` in user projects): layer borders, 300 lines per file, texts and colors in the UI code. CI and `release.sh` stop on a finding (Sections 2.6–2.8).
- **Fits more projects:** exceptions for a product a rule does not fit (Section 1), e-mail sign-in where it is really needed (Section 5.2), and steps for adopting an existing project without rewriting it (SKILL.md).
- **Design with a method** (Sections 3.12–3.14): three scored directions, one signature element and a list of generated-app clichés to avoid; artboards for tablet, panel and website; own icon, illustrations and motion with a license list.
- **Built screens are compared with the design** (Section 3.13): `designTest` in the starter renders every screen in every language on five looks, checks overflow, contrast and touch targets, and writes the pictures for the comparison.
- **Stricter test gate** (Sections 19.9, 19.11): the hub looks inside the test files, so an empty, skipped or wrongly named test, or an open done criterion, keeps a phase from being done. CI and `release.sh` check coverage per layer; a panel or website without tests is not released.
- **Current stable versions** (`scripts/check-versions.mjs`, Section 1): Node LTS, Flutter and pnpm are read from the official sources at kickoff and pinned in one place each, for your machine and CI. No betas; compatibility is proven by the tests.
- **Analytics consent** (rules Section 14.11): usage analytics is off until the person says yes in markets whose law asks for it, also in apps without ads.
- **Keys without showing them** (rules Section 16.8, `hub/SECRETS.md`): the new `hub/secret.mjs` takes a key from a CLI, a fresh download, the console's Copy button or a local generator and puts it into an env file, a target file, a command or GitHub Secrets. It prints only facts ("saved, format ok"), masks the value in command output and refuses masked previews, wrong formats, the same value in two fields, stale clipboards and targets git would commit. Recipes for every service of the stack. The skeleton's `.claude/settings.json` blocks Claude from reading the inbox, `.env` and key files.
- **Edge and negative tests** (rules Section 19): every phase has a test matrix written before the code, with a catalog of situations (`TESTING.template.md`, EN + TR) and a ready access-rule test for database tables (`rls_test.sql.template`). `node hub/server.mjs --status` fails when a finished phase has no edge or negative case, or a case without an existing test; the phase view shows the counts.
- **Test gate in releases:** `release.sh` runs `flutter analyze` and `flutter test` (web and panel: lint and test) before it changes or uploads anything. CI also tests the database rules and Edge Functions.
- Security baseline (Section 20), environments and backups (13.12), Supabase's new key types (13.13), AI features (8.13), user-generated content (8.14), store forms and review access (8.15), AI answers in search (10.15) and the "ask last" ladder (17.13).
- **Encrypted backup of the release files** (rules Section 12.5): `node hub/secret.mjs backup` puts an encrypted copy of the keystore, store keys and tester list into the repo, and `restore` brings them back on a new computer. Only the user has the recovery key, and `recovery --check` proves that it was saved. A backup file that somebody locked with another key is refused and reported.
- The Project Hub page in any language (`hub/strings.json`), right-to-left languages on the page and in store screenshots, and title checks for promotional words in 20 languages.
- `references/store-facts.md`: store requirements, sizes and deadlines with a check date and official links, so the rules no longer carry numbers that go stale.
- "Upgrading an existing project" in `SKILL.md`: ask Claude to upgrade a project to the latest zero-to-store.
### Changed
- The rules are read in parts, before the work they govern, instead of all at once: about a third at the start. Phase files name the sections their subagents read.
- The skill starts only for products with a mobile app, no longer for every "new project".
- The tools need Node 24 or newer; projects use the current LTS (26). Node 18 and 20 are out of support.
- **Far fewer questions** (Sections 17.6–17.9): at most one round of four questions instead of four rounds. Fifteen decisions get a best-practice default, shown under "Decided for you" in the one approval round. One yes to the setup batch covers everything Claude creates in your accounts, keys included.
- **Claude is the default owner of every need.** A record goes to the user only with an `onlyUser` reason (sign-in, payment, contract, …). Needing approval is not a reason, and asking the user for a key fails the status check. The hub shows "Claude is on it" and, for your own steps, why it has to be you.
- **Store keys and the Android keystore are no longer committed in plain form.** They are git-ignored; `--status` names plain copies that are still in git. "Upgrading an existing project" in `SKILL.md` has the steps.
- `--status` fails on a phase status it does not know, such as `[done]` or `[blocked]`.
- Release builds are obfuscated, upload their crash symbols and take public settings from `apps/mobile/env/prod.json`.
- Hostinger deploys use an SSH deploy key instead of an FTP password. GitHub Actions are current (Node 24) and third-party ones are pinned to a commit; pnpm 12.
- App Store screenshots are also rendered in 1206×2622, the size App Store Connect now requires.
### Fixed
- The kickoff created the apps before the package name was approved. Now the repo skeleton comes first and the apps after the approval round.
- Node printed a warning on every call of the Project Hub.
- The rules suggested `--dart-define` for secrets. Values compiled into an app can be read by anyone; only public values go in that way now.
- `check_metadata` counted all device sizes of a language as one set, so a second iOS size stopped the release.
- The Supabase keep-alive accepted 401 and 404 as success, although the project would still be paused.
- The EN/TR parity check silently skipped every file when the repo path contained a space.
- Store screenshots stop when a language has no headline, instead of rendering an empty one.
- The hub's header no longer overflows on narrow screens.
### Removed
- The Needs Center example that asked for an FTP password.

## [1.2.2] - 2026-11-01
### Added
- Decisions on the way (rules Section 17.12, EN + TR): when something comes up that the plan did not settle, Claude decides with best practices instead of waiting. It never decides alone on money, legal texts, irreversible steps or account settings; it takes the free, reversible path and opens a Needs Center entry instead. Every decision is reported in `docs/DECISIONS.md`, the phase summary, the end-of-work report and the next session start.
- Plan review before approval (Section 17.11): every decision a phase could raise is settled in the phase file (new "Decisions already made" line in the phase template) or asked in the approval round.
### Changed
- "No questions" mode (Section 17.7) is fully hands-off after the plan is approved: the store accounts and the Claude Design canvas are approved in the approval round, and Claude lists the user-only steps (sign-ins, payments, verifications) before the user leaves. If an account or design issue still comes up, only the affected work waits in the Needs Center and the rest continues.

## [1.2.1] - 2026-11-01
### Added
- Kickoff question: may Claude ask questions between phases (rules Sections 17.7–17.8, EN + TR)? With "no questions", the default, CLAUDE.md and `docs/DECISIONS.md` note that all questions are asked at the start, during planning, and Claude moves every foreseeable preference decision into the approval round. With "ask at phase transitions", Claude asks in one batch after each phase or parallel group; dependent phases wait, independent ones continue.

## [1.2.0] - 2026-11-01
### Added
- Adaptive kickoff interview (rules Sections 17.8–17.9, EN + TR): decisions are asked in up to four rounds with the question tool, each option with a recommended best-practice default; answers the user already gave are never asked again, and questions made irrelevant by earlier answers are skipped (no website → no hosting or SEO questions). Answers go to `docs/PRODUCT.md` and `docs/DECISIONS.md`.
- Backend choice (Sections 1, 13.11): Supabase Cloud (default), self-hosted Supabase on your own server (with the hardening checklist: public URLs, SMTP, closed database ports, off-site backups), Firebase, no backend or your own API. Supabase is no longer assumed.
- Claude Design flow (Sections 3.5–3.11) and the `DESIGN_BRIEF` template (EN + TR): a Design System and a Design canvas created in Claude with the Artifact tool, reviewed and approved by the user before any UI is coded; quality bar for originality, rich motion, complete states, onboarding, a store-compliant paywall, ad placements and retention.
- "Claude does it first" (Section 16.7): console work through CLIs, MCPs and Chrome MCP with one batched confirmation; secrets go from downloads or the clipboard straight into `hub/inbox/`, never through the chat. The Needs Center keeps only what needs the user (sign-ins, payments, verifications).
- Project Hub: records Claude completed itself (`processedBy: "claude"`) show a "Done by Claude" badge.
- Legal-only website mode (Section 6.5): without a website, privacy, terms, support and account-deletion pages are still published, on Firebase Hosting by default.
- New rules: accessibility (4.7), platform requirements such as target API level and 16 KB pages (4.8), guest mode and Apple 5.1.1(v) (5.7), Sign in with Apple token revocation on account deletion (5.5), monetization model (8.11), children and family policies (8.12), growth experiments and retention cohorts (14.10), right-to-left languages (2.5) and a plan completeness checklist (17.11).
### Changed
- Conversation language is locked to the user's language for every message, question option and report (Section 17.10, SKILL.md, the kickoff command) and recorded in CLAUDE.md.
- Kickoff order: the interview now comes before the monorepo skeleton, so only the chosen apps are created, and the tool check covers the chosen stack.
- The admin panel is a kickoff decision (recommended with a backend) instead of always required; web and panel hosting can be Hostinger, Firebase Hosting, Cloudflare Pages or your own server.
- Firebase Analytics and Crashlytics are set up by Claude itself with the Firebase and FlutterFire CLIs in the base phase, including symbol upload, whatever backend is chosen.

## [1.1.0] - 2026-10-14
### Added
- Post-launch operations (rules Section 18, EN + TR): optional daily routine with three autonomy levels (`observe`, `fix-to-testing` default, `full-auto`), release gates (test tracks first, soak period, staged rollout, automatic halt on crash spikes), crash SLO, review and ASO-experiment discipline, hard limits, lock file and daily/weekly reports.
- `DAILY_OPS.template.md` (EN + TR) routine prompt and `ops-config.json.template`, so project IDs and thresholds live in `ops/config.json` instead of the prompt.
- Project Hub **Operations** tab: crash-free users against the SLO, store ratings, open crash issues, latest release, crash-free and rating trend charts, ASO rank table and daily/weekly reports.
- Rollout control: `./release.sh rollout <fraction>`, `./release.sh halt` (halts Play and pauses the iOS phased release), `./release.sh resume-ios`; App Store releases now use the 7-day phased release.

## [1.0.0] - 2026-10-13
### Added
- Kickoff skill with 17-section rule set in English and Turkish (kept in sync by a CI parity check).
- Monorepo skeleton (`apps/mobile`, `apps/panel`, `apps/web`, shared `supabase/`) with per-app SemVer, CHANGELOG and annotated tags (`mobile/v1.2.0`), GitHub Release backups and `./release.sh changes` version diffs.
- Fully automated mobile releases: Play internal + closed testing, TestFlight "testers" group, build-once-promote to production, metadata/ASO validation for every locale, wrong-store-account guard.
- Tag-triggered web/admin deploys (Hostinger FTPS, Firebase Hosting) with rollback by tag.
- Project Hub: live local roadmap from PLAN.md and the Needs Center (step-by-step instructions + secure local submission), EN/TR UI.
- Store screenshot pipeline: Flutter integration-test capture per locale × device and modern framed renders at exact store sizes.
