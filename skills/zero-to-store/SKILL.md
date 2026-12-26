---
name: zero-to-store
description: Kickoff standard that takes a mobile app idea from zero to the App Store and Google Play — Flutter app with your choice of backend (Supabase Cloud, self-hosted Supabase, Firebase or none), optional React admin panel and website, designed in Claude Design before it is coded — built in a monorepo through an adaptive kickoff interview, with strict architecture, ASO/SEO, store-policy, release-automation and session-memory rules. Use it whenever the user starts a new app or product ("new project", "kickoff", "let's build an app", "start a Flutter app", or in Turkish "yeni proje", "proje kur", "uygulama yapalım"), turns an app idea into a real project, or wants to apply this rule set / CLAUDE.md standard to an existing project.
license: MIT
metadata:
  version: "1.2.2"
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

All rules live in the chosen rules file (20 sections). The FIRST action when
this skill triggers is to read it end to end. This summary never replaces it;
if they conflict, the rules file wins. References look like "Section N.M".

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

1. Read the rules file completely.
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
   dependency graph, PARALLEL GROUPS (Section 17.4.1), a time estimate and a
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
   - Run `node hub/server.mjs --status` and leave no error.

   Commit.
8. **Design** (Claude Design, Section 3.6): write `docs/design/BRIEF.md`
   from `DESIGN_BRIEF.template.md`, create the Design System, three scored
   directions (Section 3.12) and the Design canvas with the Artifact tool, and
   wait for the user's approval before
   any UI phase. Non-UI phases run in the meantime. With "no questions",
   this happens before the approval round of step 6.
9. **Build.** Run phases with Sonnet subagents. Phases in the same parallel
   group run AT THE SAME TIME; each group ends with integration + review.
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
| `assets/repo/` | project root | Monorepo skeleton: `release.sh` (single entry), `scripts/release/` (mobile/web release, version diff), `check-architecture.mjs`, `check-coverage.mjs`, `check-versions.mjs`, `.github/workflows/` (CI on changed apps and the database, tag-triggered deploys, Supabase keep-alive), pnpm workspace, `.gitignore`/`.gitattributes`, `.claude/settings.json` that blocks reading secret files |
| `assets/app/` | `apps/mobile/` (by `install.mjs`) | Clean-architecture starter: result and failure model, interfaces, theme tokens, router, one sample feature, and unit, widget and design tests |
| `assets/project-hub/` | `hub/` | Dependency-free local web app (Node 24+). **Plan**: live roadmap from PLAN.md + phase files. **Needs Center**: what only the user can do, with step-by-step instructions and a form; what Claude does itself is shown separately. **`secret.mjs`**: moves keys from a CLI, a download or the clipboard to their target without showing them (recipes: `SECRETS.md`). **Operations**: SLO tiles, crash-free and rating trends, ASO ranks and daily reports from `ops/`. Guide: its `README.md` |
| `assets/store-screenshots/` | `apps/mobile/tool/store_screenshots/` | Captures raw screens per language × device in DEMO_MODE and renders modern framed store images at exact store sizes into fastlane folders (Node + Chrome) |
| `references/store-facts.md` | `docs/STORE_FACTS.md` | Dated store and platform requirements with official links; re-checked before every production release |
| `assets/templates/` (`tr/` for Turkish) | various | `CLAUDE`, `PLAN`, `PHASE` (with the test matrix), `TODO`, `CHANGELOG` templates; `TESTING` (edge/negative case catalog → `docs/TESTING.md`); `rls_test.sql.template` → `supabase/tests/<table>_rls.test.sql`; `DESIGN_BRIEF` (Claude Design brief → `docs/design/BRIEF.md`); `DAILY_OPS` (post-launch routine prompt) + `ops-config.json.template` → `ops/config.json` |
| `assets/templates/Fastfile.template` + `fastlane-store-helpers.rb.template` | `apps/mobile/fastlane/` | Play internal + closed testing, TestFlight "testers" group, promote (same build to production), metadata/ASO validation for every locale, wrong-account guard |
| `assets/templates/` other | as named | `Gemfile`, `testers.txt`, `beta_review_info.json`, `htaccess-spa` |

Keep the secret names used in the workflow templates. Set the values with
`node hub/secret.mjs pipe <need> <field> -- gh secret set <NAME>`.

## Upgrading an existing project

When the user asks to sync or upgrade a project that already uses this skill:
1. Replace `docs/RULES.md` with the current rules file (same language).
2. Replace the tool files of `hub/` (`server.mjs`, `secret.mjs`, `lib/`,
   `public/`, `package.json`, `README.md`, `SECRETS.md`). Never touch `needs/`, `inbox/` or
   `config.json`.
3. Add what is missing: `.claude/settings.json`, `docs/TESTING.md`,
   `docs/STORE_FACTS.md`, the test gate in `scripts/release/`, the newer CI.
   Keep the project's own changes; merge instead of overwriting.
4. Run `node hub/server.mjs --status`. Open records without `onlyUser` are
   now your own jobs: do them, or add the reason. Write a test matrix for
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
