---
name: zero-to-store
description: Kickoff standard that takes a MOBILE app idea from zero to the App Store and Google Play — Flutter app with your choice of backend (Supabase Cloud, self-hosted Supabase, Firebase, your own API or none), optional React admin panel and website, designed in Claude Design before it is coded, with enforced clean architecture, edge and negative tests, ASO/SEO, store-policy and release automation. Use it when the user wants to start a mobile app or a product with a mobile app ("let's build an app", "app idea", "start a Flutter app", "kickoff", or in Turkish "uygulama yapalım", "uygulama fikrim var", "mobil proje kur"), when a new project turns out to need an iOS or Android app, or when they want these rules in an existing Flutter project. Not for projects without a mobile app: websites, APIs, scripts, desktop software or games made with a game engine.
license: MIT
metadata:
  version: "1.3.0"
  repository: "https://github.com/alidemirci2307/zero-to-store"
---

# zero-to-store

Starts a product project — Flutter mobile app plus the backend, admin panel
and web presence the user chooses — from scratch with strict rules, and sets
up a memory system that survives across sessions: CLAUDE.md, PLAN.md, TODO.md
and the live **Project Hub**.

## Language (locked for the whole project)

- Talk to the user in THEIR language in every message: questions and the
  option labels of the question tool, plans, summaries and status reports.
  These skill files, tool output and subagent reports are mostly English;
  never let that switch your language (Section 17.10).
- The language comes from the user's own words or the session's configured
  response language. If it is unclear (e.g. the command was run without any
  text), ask once in both languages.
- Turkish user or project → `references/rules.tr.md` + `assets/templates/tr/`;
  otherwise → `references/rules.md` + `assets/templates/`.
- Project docs (CLAUDE.md, docs/, PLAN, Needs Center records) are written in
  the user's language, and CLAUDE.md records "Conversation language: …" so
  later sessions keep it. `docs/RULES.md` is a verbatim copy of the chosen
  rules file.

## Single source of rules

All rules live in the chosen rules file (20 sections, about 40,000 tokens).
This summary never replaces it; if they conflict, the rules file wins.
References look like "Section N.M". Read it in parts, each part completely
and BEFORE the work it governs; never work from memory of a section:

| When | Sections |
|---|---|
| First, before any other action | the introduction, 1, 16, 17 |
| Before the research and the approval round | 2, 3, 4, 5, 8, 11, 14, 19 · website: 6, 10 · admin panel: 7 · push: 9 · backend: 13 |
| Before a phase, also in every subagent brief | the sections on the "Rules" line of its phase file |
| Before the skeleton and the first release | 12, 15, 20 |
| Before post-launch operations | 18 |

Print sections with
`awk '/^## /{p=0} /^## (1|16|17)\. /{p=1} p' <rules file>`. After a context
summary, read the sections of the current work again.

## Three habits that make or break this skill

1. **Ask last** (Section 17.13). At most one round of four questions, one
   approval round, then silence. Look it up, make it, decide it or work
   around it before you ask. Never "should I continue?".
2. **You do it, blind** (Sections 16.7–16.8). Keys, consoles and settings are
   your job. Get one yes for the whole setup batch, then fetch every key with
   `hub/secret.mjs` without ever seeing or requesting it. "It needs approval"
   is not a reason to hand work to the user.
3. **Try to break it** (Section 19). Every phase gets a test matrix with edge
   and negative cases before the code, and the hub rejects a finished phase
   without them.

## Flow (in the order of Section 17.0)

1. Read the first part of the rules (table above).
2. **Memory first.** `git init -b main`, `docs/RULES.md`, a short index
   `CLAUDE.md` (≤400 lines, from `CLAUDE.template.md`) and an empty
   `TODO.md`. Install the Project Hub: copy `assets/project-hub/` (without
   `examples/`) to `hub/`, write `hub/config.json`, start
   `node hub/server.mjs` in the background and give the user the link. If
   the user speaks neither English nor Turkish, translate the page's texts
   into `hub/strings.json` (see `hub/README.md`). Commit.
3. **Kickoff interview** (Sections 17.8–17.9). First extract everything the
   user already said. Then ask at most ONE round of four questions with the
   question tool, the best-practice option first and marked Recommended:
   backend, monetization, web presence and admin panel, languages and
   countries — only those the idea does not answer. Everything else takes the
   default of the table in Section 17.8 and is shown later under "Decided for
   you". If the user said "you decide", skip the round.

   Never ask about what the user ruled out, and never for keys, passwords or
   files. Record answers and defaults in `docs/PRODUCT.md` +
   `docs/DECISIONS.md`.
4. **Tool check for the chosen stack** (Section 17.0.1).
5. **Monorepo skeleton** (Section 15.4): copy `assets/repo/`, renaming
   `gitignore` → `.gitignore`, `gitattributes` → `.gitattributes` and
   `claude-settings.json` → `.claude/settings.json` (it blocks reading secret
   files; merge it if the project has one). Keep only the workflows of the
   chosen apps (the Supabase keep-alive only for Supabase Cloud) and fill
   `{{PROJECT_SLUG}}` in `package.json`. The apps themselves come in step 7:
   they need the approved package name. Copy
   `references/store-facts.md` → `docs/STORE_FACTS.md` and fill
   `docs/TESTING.md` from `TESTING.template.md`. The private GitHub repo is
   the first item of the setup batch.
6. **Research, then ONE approval round.** App name and package name after
   ASO research, with uniqueness checked in both stores (Sections 8.4,
   11.1); ASO keywords; the ad placement plan, push plan and SEO keywords
   only when relevant; detailed phases (Sections 17.3, 17.3.1, 17.11) with a
   dependency graph with a SHORT longest chain (Section 17.4.1), a time estimate and a
   filled test matrix (Section 19). Settle every decision a phase could raise
   before presenting the plan. The round also shows:
   - "Decided for you": every default, why, and what changing it would cost;
   - the setup batch: everything you will create or change in the user's
     accounts, keys included, as one numbered list (Section 16.7);
   - what only the user can do, and with "no questions" the store accounts
     and the Claude Design canvas (Section 17.7).
7. **Write the plan, then carry out the setup batch yourself.** Write
   `PLAN.md` (from `PLAN.template.md`) and one
   `docs/plan/phase-XX-<slug>.md` per phase (from `PHASE.template.md`). Create
   the chosen apps with the approved name and package name: for mobile
   `flutter create`, then `node <skill>/assets/app/install.mjs apps/mobile`
   (clean-architecture base with tests, Section 2.3); without a website,
   `apps/web` is the legal-only site (Section 6.5). Pin the
   current stable versions with `node scripts/check-versions.mjs --write`
   (Section 1), install the same ones here and run every test. Then do
   the external setup with CLIs, MCPs and Chrome MCP. Read
   `hub/SECRETS.md` before the first key: it has the recipe for each service.
   - A `hub/needs/` record without `onlyUser` is your own job. The user gets
     only sign-ins, payments, verifications, contracts and facts only they
     know, in as few records as possible: `console-sign-ins` first, then
     `store-accounts` (Section 12.8). Follow `hub/README.md` and
     `examples/needs/`.
   - **Several store accounts: always ask, in every mode.** Record each one
     with `scripts/accounts.mjs seen`, ask by name, `choose` with the user's
     words, then `check` before every console action. Never guess
     (Section 12.8). `release.sh` stops without a confirmed account.
   - Run `node hub/server.mjs --status` and leave no error.

   Commit.
8. **Design** (Claude Design, Section 3.6): write `docs/design/BRIEF.md`
   from `DESIGN_BRIEF.template.md`, create the Design System, three scored
   directions (Section 3.12) and the Design canvas with the Artifact tool, and
   wait for the user's approval before
   any UI phase. Non-UI phases run in the meantime. With "no questions",
   this happens before the approval round of step 6.
9. **Build.** This session conducts; subagents or one workflow do the phases
   (Sections 17.4–17.5). `node hub/server.mjs --status` prints START NOW:
   start all of those at once, in the background, each in its own worktree.
   Review and merge a phase when it ends and start what it unblocks; never
   wait for a whole group. The subagent model is the family name in
   `.claude/settings.json` (default `sonnet`, always the newest); pass it as
   `model` in every call. The user can change it at any time.
   Ask between phases only if the user chose that in the interview (the
   note in CLAUDE.md says which mode applies). Otherwise never ask after
   the approval: decide what comes up yourself with best practices, never
   alone on money, legal or irreversible steps (Section 17.12), write each
   decision to `docs/DECISIONS.md` and list it in the phase summary.
   - Write the tests from the phase's matrix, edge and negative rows
     included, and see each critical negative test fail once (Section 19.7).
   - Phases with screens: `flutter test test/design --update-goldens`, open
     every picture next to its artboard and fix the differences (Section 3.13).
   - Tick phase done criteria as work progresses (the hub shows it live).
   - After each phase: update PLAN.md, run `node hub/server.mjs --status`
     (open needs, missing tests, forgotten values) and give a short status
     (Section 17.3.4).
10. **Release.** One security phase comes first (Section 20). Then use the
   root `./release.sh`; it stops when the architecture check, analyze, a test
   or the coverage check fails. Every release is an annotated
   tag `<app>/vX.Y.Z` plus a GitHub Release backup (Sections 12, 15).
11. **Operate (optional, after the first production release).** If the user
   enabled post-launch operations (Section 18), write `ops/config.json` (from
   `ops-config.json.template`) and `docs/OPS.md`, then help the user create a
   LOCAL scheduled task from `DAILY_OPS.template.md` (EN or `tr/`). The
   default autonomy is `fix-to-testing`: fixes go to the test tracks only,
   production stays staged (`./release.sh rollout`, `./release.sh halt`).

## Assets

| Path | Goes to | Purpose |
|---|---|---|
| `assets/repo/` | project root | Monorepo skeleton: `release.sh` (single entry), `scripts/release/` (mobile/web release, version diff), `check-architecture.mjs`, `check-security.mjs`, `check-performance.mjs`, `check-coverage.mjs`, `check-versions.mjs`, `accounts.mjs` (wrong-account guard), `.github/workflows/` (CI on changed apps and the database, tag-triggered deploys, Supabase keep-alive), pnpm workspace, `.gitignore`/`.gitattributes`, `.claude/settings.json` that blocks reading secret files |
| `assets/app/` | `apps/mobile/` (by `install.mjs`) | Clean-architecture starter: result and failure model, interfaces, theme tokens, router, one sample feature, unit, widget and design tests that also fail on a memory leak, and backup rules without the sign-in |
| `assets/project-hub/` | `hub/` | Dependency-free local web app (Node 24+). **Plan**: live roadmap from PLAN.md + phase files. **Needs Center**: what only the user can do, with step-by-step instructions and a form; what Claude does itself is shown separately. **`secret.mjs`**: moves keys from a CLI, a download or the clipboard to their target without showing them (recipes: `SECRETS.md`). **Operations**: SLO tiles, crash-free and rating trends, ASO ranks and daily reports from `ops/`. Guide: its `README.md` |
| `assets/store-screenshots/` | `apps/mobile/tool/store_screenshots/` | Captures raw screens per language × device in DEMO_MODE and renders modern framed store images at exact store sizes into fastlane folders (Node + Chrome) |
| `references/store-facts.md` | `docs/STORE_FACTS.md` | Dated store and platform requirements with official links; re-checked before every production release |
| `assets/templates/` (`tr/` for Turkish) | various | `CLAUDE`, `PLAN`, `PHASE` (with the test matrix), `TODO`, `CHANGELOG` templates; `TESTING` (edge/negative case catalog → `docs/TESTING.md`); `rls_test.sql.template` → `supabase/tests/<table>_rls.test.sql`; `query_plan_test.sql.template` → `<table>_plan.test.sql` (Section 13.14); `DESIGN_BRIEF` (Claude Design brief → `docs/design/BRIEF.md`); `DAILY_OPS` (post-launch routine prompt) + `ops-config.json.template` → `ops/config.json` |
| `assets/templates/Fastfile.template` + `fastlane-store-helpers.rb.template` | `apps/mobile/fastlane/` | Play internal + closed testing, TestFlight "testers" group, promote (same build to production), metadata/ASO validation for every locale, wrong-account guard |
| `assets/templates/` other | as named | `Gemfile`, `testers.txt`, `beta_review_info.json`, `htaccess-spa` or `firebase-spa.json` (page routing and security headers for panel and website) |

Keep the secret names used in the workflow templates. Set the values with
`node hub/secret.mjs pipe <need> <field> -- gh secret set <NAME>`.

## Projects this skill does not fit

No mobile app in the plan: say so in one sentence and do the work without this
skill. Sections 2, 19 and 20 are useful anywhere; offer them, do not impose
the rest. A product where mobile comes later: start with the parts that exist
and leave `apps/mobile` out until it is wanted.

## Adopting an existing project (not made with this skill)

The project's code, history and habits are the user's. Nothing is rewritten
or moved to look like the skeleton.
1. Look first, change nothing: stack and versions, folder structure, tests,
   CI, how it is released, which store records and keys exist, open changes.
   Work on a branch.
2. Report in one page: what already meets the rules, what is risky now
   (secrets in git, missing access rules, no account deletion, wrong store
   data), what differs only in style. Propose the order; risks come first.
   One approval round.
3. After the yes, add the memory: `docs/RULES.md`, `CLAUDE.md` (merge, never
   replace), `TODO.md`, `PLAN.md`, `hub/`, `.claude/settings.json` (merge).
   Different choices of the project (Bloc, another folder layout, e-mail
   sign-in) are written to `docs/DECISIONS.md` as exceptions (Section 1).
4. Add the gates without blocking: `check-architecture.mjs`,
   `check-security.mjs` and `check-performance.mjs` with today's findings in
   their `scripts/…-exceptions.json` ("existing code, <date>"), so only new
   code must follow the rules; security findings are looked at first; tests around the code
   that is touched next. The list only gets shorter.
5. Releases move to `release.sh` last, after one test-track release proved
   it. The version, package name and signing key stay as they are.

## Upgrading a project that already uses this skill

When the user asks to sync or upgrade such a project:
1. Replace `docs/RULES.md` with the current rules file (same language).
2. Replace the tool files of `hub/` (`server.mjs`, `secret.mjs`, `lib/`,
   `public/`, `package.json`, `README.md`, `SECRETS.md`). Never touch `needs/`, `inbox/` or
   `config.json`.
3. Add what is missing: `.claude/settings.json`, `docs/TESTING.md`,
   `docs/STORE_FACTS.md`, the test gate in `scripts/release/`, the `check-*.mjs`
   scripts (existing findings as exceptions, step 4 above), the newer CI.
   Keep the project's own changes; merge instead of overwriting.
4. Run `node hub/server.mjs --status`. Open records without `onlyUser` are
   now your own jobs, also when they ask the user for a key or a file: tell
   the user they need not do them, then do them, or add the reason. Ask for
   the store accounts once and record them (`scripts/accounts.mjs`): without
   them `release.sh` stops. Write a test matrix for
   open phases; finished ones stay as they are.
5. Release files that are in git in plain form (`--status` names them): take
   over the new `.gitignore` lines, run `git rm --cached` on them (the files
   stay on the computer), then `node hub/secret.mjs backup`, and open the
   `keystore-backup` record. Tell the user that the old versions stay in the
   git history, so the store keys should be replaced if others can read the
   repo. Replacing them is the user's decision.
6. Commit, and tell the user in a few lines what changed for them.

## When this skill is done

The kickoff is complete when CLAUDE.md, TODO.md, hub/ and the skeleton of the
chosen apps are set up, the approval round is answered, the phases are
planned with their test matrices, Claude has carried out the setup batch and
only the user's own steps are open in the Needs Center. Later sessions run from the
project's own CLAUDE.md. Come back to the rules file only when the user wants
to change the rules themselves.
