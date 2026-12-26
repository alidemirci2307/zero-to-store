# CLAUDE.md — zero-to-store (maintainer guide)

> Read this at the start of every session in this repo. It explains what the
> project is, why it is built this way, how to change, test and release it,
> and where things stand right now.
> Talk to the maintainer (Ali) in **Turkish**. Write repo content (code,
> comments, docs, commits) in **English**, except the Turkish copies listed
> below.
> This file is NOT loaded for plugin users (Claude Code ignores a CLAUDE.md at
> the plugin root).

## 1. What this is
`zero-to-store` is a public Claude Code plugin + skill. It takes a mobile app
idea to the App Store and Google Play: a Flutter app plus the backend
(Supabase Cloud by default, self-hosted Supabase, Firebase or none), admin
panel and web presence the user picks in an adaptive kickoff interview,
designed in Claude Design, in a monorepo. It enforces a strict rule set
(architecture, i18n, store policy, ASO/SEO, push, ads/IAP, monitoring) and
ships fully automated multi-language releases. A local **Project Hub** (live
roadmap + Needs Center) shows the user everything.

- Repo: https://github.com/alidemirci2307/zero-to-store · owner `alidemirci2307` (gh CLI logged in)
- Plugin/marketplace/skill name: `zero-to-store` · command `/zero-to-store:kickoff`
- License MIT · version source of truth: `.claude-plugin/plugin.json`
- Origin: started as the Turkish personal skill `proje-kickoff`. That legacy
  copy (`~/.claude/skills/proje-kickoff`, `~/.claude/commands/kickoff.md`)
  was deleted at the maintainer's request. The maintainer and his Claude Team
  now get the plugin through server-managed settings (see §7).

## 2. Repo map
```
.claude-plugin/plugin.json        name, version (users update only when this changes), keywords
.claude-plugin/marketplace.json   single-repo marketplace, plugin "source": "./"
commands/kickoff.md               /zero-to-store:kickoff (routes EN/TR, passes $ARGUMENTS)
skills/zero-to-store/SKILL.md     entry point; portable frontmatter only (name, description, license, metadata)
  references/rules.md | rules.tr.md     20-section rule set, EN + TR, structurally identical (18 = post-launch operations, 19 = edge/negative tests, 20 = security)
  references/store-facts.md       dated store requirements with official links (English only) → docs/STORE_FACTS.md in projects
  assets/repo/                    monorepo skeleton copied into user projects (release.sh, scripts/release/, workflows, pnpm, gitignore/gitattributes without dot, claude-settings.json → .claude/settings.json)
  assets/app/                     clean-architecture Flutter starter (lib/, test/, install.mjs); {{PACKAGE_NAME}} is filled by install.mjs
  assets/project-hub/             server.mjs + secret.mjs + lib/{needs,plan,schedule,test-files,ops,status,secrets,secret-checks,clipboard,vault}.mjs + public/ (vanilla JS, i18n.js EN/TR; tabs Plan / Needs / Operations) + README.md + SECRETS.md + examples/needs/*.json
  assets/store-screenshots/       capture.sh (flutter drive) + render.mjs/frame.css (headless Chrome) + Dart templates + config
  assets/templates/               Fastfile, fastlane-store-helpers.rb, Gemfile, testers.txt, beta_review_info.json, htaccess-spa, CHANGELOG
  assets/templates/*.template.md + tr/   CLAUDE/PLAN/PHASE/TODO/TESTING/DAILY_OPS/DESIGN_BRIEF in EN and TR; ops-config.json.template, rls_test.sql.template
tests/                            node --test (hub, secret tool, release scripts, architecture, coverage, versions) + store_helpers_test.rb; mostly edge and negative cases
scripts/validate.sh               all checks incl. tests (run before every commit, ~15 s)
scripts/check-parity.mjs          EN/TR structure check (rules, templates, README)
scripts/check-refs.mjs            every "Section N.M" and template name in the texts exists
scripts/release.sh                release THIS repo (bump, changelog, tag vX.Y.Z, push)
.github/workflows/ci.yml          validate.sh + `claude plugin validate .`
.github/workflows/release.yml     on tag v*: GitHub Release with CHANGELOG notes + skill zip
docs/images/                      README images (banner = social preview, hub screenshots, store showcase)
README.md | README.tr.md          bilingual, structurally identical (parity-checked)
install.sh                        manual install (non-plugin)
```

## 3. Key decisions (don't undo without asking)
| Decision | Why |
|---|---|
| Two full language copies (EN + TR) of rules, project templates, README. Hub UI EN/TR via i18n.js. Tool output and Claude-facing guides (hub README, store-screenshots README, scripts) are English only | Maintainer's choice. Drift is prevented by `check-parity.mjs` in CI |
| User projects are a **monorepo** with per-app SemVer, CHANGELOG and annotated tags `mobile/vX.Y.Z`, `panel/vX.Y.Z`, `web/vX.Y.Z` | Chosen over polyrepo: shared Supabase schema, one PLAN/hub/CLAUDE.md, atomic changes, clean per-app diffs |
| Tags are created only by `release.sh`, after a successful upload/build. They are immutable and pushed atomically with main | Versions = backups; `./release.sh changes <app>` diffs them |
| Every tag → GitHub Release (mobile: AAB/IPA; web/panel: dist.zip from CI) | Binary backup of what shipped |
| Web/panel deploy on **tag**, not on every main push; main push runs CI only; rollback = re-run deploy workflow with an old tag | Versioned, reversible deploys |
| Mobile: `internal` (Play internal + closed testing "testers", TestFlight external group "testers" auto-created) → `promote` (same build to production, no rebuild) → `production` only for hotfix | Build once, promote |
| Store account safety: `store-accounts` need record first (Claude fills it from the consoles, the user confirms). Claude stops and asks if a console shows multiple accounts (one of the two gates of rules Section 17.7). In "no questions" mode the accounts are confirmed in the approval round; afterwards Claude works only in the account whose IDs match exactly, otherwise store work parks in the Needs Center. `fastlane verify_accounts` aborts release if keys belong to another account. Since 2026-12-26 `scripts/accounts.mjs` + `docs/accounts.json` enforce it: several accounts are always asked, `release.sh` compares Play service account, Apple issuer and Team ID | Wrong-account publishing is irreversible. `verify_accounts` alone passes when a key can see the app in several accounts or the app was created in the wrong one |
| Kickoff (Sections 17.8–17.9) = at most ONE round of ≤4 questions (backend, monetization, web + panel, languages + countries), only what the idea does not answer; 15 other decisions take the default of the table in 17.8 and are shown as "Decided for you" in the ONE approval round. A second round only when an answer has no sensible default. "No questions between phases" is the default and is no longer asked. The approval round also approves the plan, store accounts, Claude Design canvas and the setup batch; without a clear yes nothing is created in the user's accounts. What comes up later: ladder of 17.13, decided under 17.12, reported. The two safety gates (account, design) stay in both modes | Maintainer (2026-12-25): "Claude asks us everything, reduce it as much as possible". Replaces the ≤4 rounds of 2026-11-01 |
| Backend is a kickoff choice. The rules stay written for Supabase, and Section 13.11 maps each term to self-hosted Supabase, Firebase, no backend or the user's own API | Users may not want Supabase or want it on their own VPS. One rule text plus a mapping keeps EN/TR parity and context cost manageable, instead of parallel rule sets |
| Claude Design = the "Design" and "Design System" artifact types that Claude Code creates with its Artifact tool (the standalone claude.ai/design site closes 2026-12-14; never send users there). The design approval gates UI phases only; non-UI phases continue | Design before code with the user's approval, without blocking backend/release work |
| Claude does it (Section 16.7): CLI → MCP → Chrome MCP. A need record WITHOUT `onlyUser` is Claude's own job (hub status "Claude is on it"); the user gets a record only with a reason from the list in `hub/SECRETS.md`, and `--status` fails for any other reason or when the user is asked for a key. One yes for the whole setup batch in the approval round | Evidence from 116 records in the maintainer's own 8 projects (2026-12-25): 24 asked for a secret or a file and 14 of those were left to the user, several with "creating a key needs your approval, so you do it"; by their own notes Claude then created 4 of these keys itself. Approval was mistaken for a hand-over; the examples, all written as the user's work, were imitated |
| Secrets are moved blind with `hub/secret.mjs` (Section 16.8), backed by `Read` deny rules in the skeleton's `.claude/settings.json`. The user-only list (sign-in, passwords/2FA, account opening, payments, verification, contracts, CAPTCHAs, typing secrets into third-party forms) mirrors Claude's own browser-safety limits | A deterministic tool works where prose did not: the clipboard flow had been in the rules since v1.2, and keys were still requested. Deny rules cover the file tools and `cat`/`head`/`sed`, not a script that opens files itself, so Claude cannot look but the tool can move. Claude may add deny rules, never allow rules for itself |
| Release files are git-ignored; `secrets/release-files.enc` is sealed for a recovery key only the user has. The public half is pinned inside `.git/`, never read from the repo file | Maintainer (2026-12-26). Plain keys let every reader of the repo publish the app. Without the pin, anyone who can push could swap in their own key and read the next backup (proven in a test) |
| Short longest chain instead of groups: contracts first, ≤ 2h phases, start on own dependencies (17.4.1); `lib/schedule.mjs` prints it | Measured on 2026-12-26 in four of the maintainer's projects: ready phases waited 1–5 min (median), but in app-management one phase ran alone for 17 of 30 h ("the mobile app" as one 14h phase) and 17.7 h had no commit at all; the cause of the pauses is unknown, so PLAN.md now records it |
| Subagent model = one alias in the project's `.claude/settings.json`, default `sonnet`, also passed per call; the user's session conducts and is never switched (17.5) | Maintainer (2026-12-26). Aliases follow the newest version; per the docs a changed setting does not reach built-in Explore/Plan |
| Architecture is enforced, not described: starter app + `check-architecture.mjs` + `check-coverage.mjs` in CI, `release.sh`; no `Base…` classes (Sections 2.3, 2.6–2.8, 19.11) | Trial on 2026-12-26: a domain file that drew UI, called the data layer and had 349 lines passed every gate |
| Security and performance are gates too: `check-security.mjs`, `check-performance.mjs` (shared code: `scripts/lib/scan.mjs`), leak tracking in the starter's `flutter_test_config.dart`, gitleaks + osv-scanner in CI. Rules for queries are database-neutral with a proof per database (13.14, 20.8–20.14) | Maintainer (2026-12-26): most modern security, no bloated memory, fast SQL, and "it may not be Supabase". The patterns were tuned on ten of the maintainer's projects: a first version had many false alarms (`$1` as a glued value, old policies that a later migration replaced) |
| Newest STABLE versions, read from the official sources by `check-versions.mjs`; the tools need Node 24+ (Section 1) | Maintainer (2026-12-26): modern and stable, but fitting together matters. Do not add support for ended lines (Node 18/20) |
| Rules are read in parts by the table in SKILL.md; a test makes sure every section is in it | 37k tokens at every kickoff; a third is enough at the start |
| The user's words beat a FIXED choice, except for security, store policy, consent, tests and the account check (Section 1) | "Fits every project" without parallel rule sets |
| Edge and negative tests (Section 19): test matrix per phase, checked by the hub; release gate without a skip switch | Maintainer (2026-12-25): edge and negative cases are very important and must be tested |
| Store numbers live in `references/store-facts.md` with a date and links, not in the rules | They change several times a year; on 2026-12-25 the required iPhone screenshot size in the rules was already wrong |
| Conversation language is locked (Section 17.10): at the top of SKILL.md, the first line of the kickoff command and the CLAUDE.md template; asked once in both languages when unknown | Users saw drift to English: the skill files are English and a bare command carries no user text |
| Admin panel is optional (recommended with a backend). No website → `apps/web` in legal-only mode on Firebase Hosting | Both stores require privacy/support (and Play account-deletion) URLs even without a website |
| Secrets never asked in chat → Needs Center (`hub/needs/<id>.json` without values; values go to gitignored `hub/inbox/`, deleted after processing) | Security + UX |
| App name + package name chosen after ASO research and a uniqueness check in both stores; package = brand-consistent `com.<domain>.<brand>`, not keyword-stuffed | Package can never change; store name can |
| Store screenshots fully automated per locale (capture → framed render → fastlane folders); `fastlane check_metadata` validates limits/policy per locale before release | "Everything automatic", ASO quality |
| Tools are dependency-free (Node built-ins, bash, Ruby/fastlane); every file ≤ 300 lines | The rule set's own constraint; easy to install |
| SKILL.md frontmatter limited to spec-portable keys | Works in Claude Code, skills.sh and claude.ai uploads |
| Post-launch operations (Section 18) are an optional module with autonomy levels `observe` / `fix-to-testing` (default) / `full-auto`. Fixes go to the test tracks first; promotion needs a soak period; production is staged (Play rollout, iOS phased release); `./release.sh halt` on a crash spike. Project IDs live in `ops/config.json`, not in the routine prompt. It runs as a LOCAL scheduled task | Inspired by a friend's real daily-ops routine (kept: data-first, robot filtering, release discipline, hard limits, weekly review; added: staged gates, auto-halt, SLO, lock file, notifications, Needs Center for owner-only work). Not credited by name: the maintainer hasn't confirmed the friend wants that |
| Version only in plugin.json (+ mirrored in SKILL.md `metadata.version` + top CHANGELOG entry; validate.sh enforces equality) | Users get updates only when plugin.json version changes |

## 4. How to change things
- **Rules:** edit `rules.md` AND `rules.tr.md` in the same change. Keep the same
  `##` sections and numbered items. Append new items; don't renumber (other
  text refers to items as `Section N.M`). Same for `templates/X` ↔
  `templates/tr/X` and `README.md` ↔ `README.tr.md`.
- **Parsed formats:** the hub parser (`lib/plan.mjs`) reads PLAN.md/phase
  files in both languages:
  - table header `# | Phase|Faz | Status|Durum | …`
  - status `[ ] [~] [x] [cancelled]|[iptal]`
  - durations `2h/1h30m/45m` or `2s/1s30d/45d`
  - test matrix `## Test Matrix|Test Matrisi`: `# | Type|Tür | Situation|Durum | Expected result|Beklenen sonuç | Test`, types `happy|normal`, `edge|sınır|uç`, `negative|negatif`; `manual:|elle:` with a reason; `none —|yok —` with a reason instead of the table
  - headings `Done Criteria|Bitti Kriterleri`, `In scope:|Yapılacak:`, `Statistics|İstatistik`, `Phase Completion Log|Faz Tamamlanma Günlüğü`

  Change templates and the parser together.
- **Hub UI strings:** add to both `en` and `tr` in `public/i18n.js`. The page
  CSP is strict (`style-src 'self'`): no inline `style=` attributes. Set
  styles via CSSOM or classes.
- **Fastlane:** `fastlane/helpers/store.rb` (template) has the pure logic.
  Fastfile lanes: `check_notes`, `check_metadata`, `verify_accounts`,
  `android|ios release`, `android|ios promote`, `android rollout|halt`,
  `ios phased`. The Fastfile is at 300/300 lines (validate.sh enforces it):
  move logic into the helper before adding anything.
- **Operations data:** the daily routine writes `ops/metrics.jsonl` in the
  format documented in `assets/project-hub/README.md`, and the hub reads it.
  Change the format, `lib/ops.mjs`, `public/ops.js` and the DAILY_OPS
  templates together. Chart colors (blue/orange, slots 1-2 of the dataviz
  reference palette) were validated for both themes on the hub surfaces. The Turkish words in
  PROMO_WORDS are intentional (they detect Turkish promo terms).
- Commits: Conventional Commits, English. Add user-visible changes under
  `## [Unreleased]` in CHANGELOG.md.

## 5. How to test (what was actually done — reuse these)
- **Always:** `./scripts/validate.sh` checks syntax (json/bash/js/ruby/yaml),
  SKILL frontmatter, version equality, EN/TR parity, section references, the
  300-line limit, example needs via `hub/server.mjs --status`, and runs
  `tests/`: `secret`, `needs`, `plan` (hub), `release` (release.sh against a
  local "GitHub" with fake flutter/bundle/pnpm/gh, in a path with spaces and
  Turkish letters) and `store_helpers_test.rb`.
- **New guard → prove its test:** copy the repo to a temp folder, break the
  guard there and see a test fail. Done for 30 guards on 2026-12-25.
- **Starter app:** `flutter create` in a temp folder, `node …/assets/app/install.mjs apps/mobile`, then `flutter analyze`, `flutter test --coverage`, `check-architecture.mjs`, `check-coverage.mjs` and `flutter test test/design --update-goldens` (look at `build/design/`). Last run 2026-12-26 with Flutter 3.44.2, also built and used on an iPhone 17 Pro simulator. The node tests cannot see a Dart error: run this after every change in `assets/app/`.
- **Leak test:** `withIgnored(createdByTestHelpers: true)` or a missing `withTrackedAll()` makes it pass always; after a change remove a `dispose()` and see it fail.
- **Query plan template:** with `@electric-sql/pglite` + `@electric-sql/pglite-pgtap`: green with index and keyset, red without index, with `offset` and with an unindexed filter.
- **Workflows:** `pipx run --spec zizmor zizmor --offline skills/zero-to-store/assets/repo/.github/workflows` has no open finding.
- **RLS template:** ran with `@electric-sql/pglite` + `pglite-pgtap` (no
  Docker): green for right policies, red for six broken variants.
- **Recipes in SECRETS.md / TESTING.template.md** were run with the real
  tools (keytool, ssh-keygen, Apple client-secret JWT, a throwaway Flutter
  project, `flutter build` with the release flags for both platforms). The SSH
  deploy step ran against a local loopback sshd.
- **Plugin install, isolated:**
  `CLAUDE_CONFIG_DIR=<tmp> claude plugin marketplace add ./ && CLAUDE_CONFIG_DIR=<tmp> claude plugin install zero-to-store@zero-to-store && CLAUDE_CONFIG_DIR=<tmp> claude plugin details zero-to-store@zero-to-store`.
  Never touch the maintainer's real config for tests.
  `claude plugin validate .` (CLI 2.1.285) validates only marketplace.json;
  validate `.claude-plugin/plugin.json` and `commands` separately.
- **Project Hub:** copy `assets/project-hub` to `<tmp>/hub`, write sample
  PLAN.md + docs/plan, copy examples to `hub/needs`, then run
  `node hub/server.mjs`. Check it in the browser pane or capture with headless
  Chrome (`--force-dark-mode --virtual-time-budget=6000`). Deep links:
  `#/plan/7`, `#/needs/<id>`, `?lang=en|tr`. To see the "Done by Claude"
  badge, mark an example record `status: "processed"`, `processedBy:
  "claude"` (checked in EN/TR, light/dark on 2026-11-01).
- **Operations tab:** put `ops/config.json` (from the template), a generated
  `ops/metrics.jsonl` (21 days, including a regression and its fix) and
  `docs/ops/daily/*.md` + `docs/ops/weekly-*.md` into the demo project, then
  open `#/ops` in EN/TR and light/dark. Hover the charts, click a weekly
  report and check that `--status` prints the OPS line. This was done for
  v1.1.
- **release.sh (user projects):** automated in `tests/release.test.mjs`. Add
  a scenario there for every change; `FAIL="flutter test"` makes a fake tool
  fail.
- **Fastfile:** in a temp project with `fastlane/helpers/store.rb`, run
  `CI=1 FASTLANE_SKIP_UPDATE_CHECK=1 FASTLANE_OPT_OUT_USAGE=1 fastlane check_metadata strict:true|false`,
  `check_notes version:x.y.z` and `fastlane lanes` (real fastlane 2.238 is
  installed).
- **Store screenshots:** render with
  `STORE_SHOTS_ROOT=<tmp> node render.mjs`, using mock raw PNGs made by
  headless Chrome. Real capture was verified once with `flutter create` +
  `capture.sh en iphone` on the "iPhone 17 Pro Max" simulator (set
  `IPHONEOS_DEPLOYMENT_TARGET=15.0` in fresh Flutter projects for current
  Xcode).
- **This repo's release:** run `scripts/release.sh` in a copy with a bare
  remote (verified: bumps plugin.json + SKILL.md + CHANGELOG, annotated tag,
  atomic push).
- **Never verified live** (no store/GitHub credentials in tests):
  - Play upload and promote, TestFlight group creation and distribution,
    `verify_accounts` against real accounts. API signatures were checked
    against the fastlane 2.238 source.
  - GitHub Actions workflows in user projects (the updated CI with the
    `supabase` job, the SSH deploy on Hostinger's real servers).
  - `hub/secret.mjs` with a real console's Copy button through Chrome MCP,
    and on Windows or Linux clipboards (Linux tools only as fakes).
  - `supabase db advisors --local` in CI (no Docker here; the flags are from the CLI's help), and the `security` job on GitHub.
  - Crash symbol upload to a real Firebase project.
  - This repo's `release.yml` (blocked, see §7).

## 6. Releasing this repo
```bash
# 1) changes + "## [Unreleased]" entries committed on main
./scripts/release.sh minor        # patch | minor | major
```
The script refuses unless main is clean, not behind origin, `[Unreleased]` is
not empty and validate.sh passes. It then:
1. bumps the version in plugin.json and SKILL.md,
2. turns `[Unreleased]` into the new version in CHANGELOG,
3. commits and creates the annotated tag `vX.Y.Z`,
4. pushes main + tag atomically.

`release.yml` then publishes the GitHub Release (notes + `zero-to-store-skill.zip`).
Users update with `claude plugin update zero-to-store@zero-to-store` or by
turning on auto-update.

## 7. Current status (2026-12-26) and next steps
- [x] **Public** repo with description, 15 topics and Discussions enabled.
  Commits use `Ali Demirci <alidemirci2307@gmail.com>`; this is set in the
  repo-local git config (the global config has a different address). History
  was rewritten once, before going public.
- [x] **v1.0.0 released** by `release.yml` (tag push): GitHub Release with
  CHANGELOG notes and `zero-to-store-skill.zip`. CI is green on GitHub.
  `claude plugin validate .` has one expected warning: the root CLAUDE.md is
  not loaded for users.
- [x] Verified: anonymous public install (`/plugin marketplace add
  alidemirci2307/zero-to-store`) works from a clean config.
- [x] **Rolled out to the maintainer's Claude Team** (2026-10-14). He is the
  Team owner. Path: claude.ai **Organization settings → Claude Code → Managed
  settings**. Current JSON (keep `channelsEnabled`; it was there before and is
  unrelated):
  ```json
  {
    "channelsEnabled": true,
    "enabledPlugins": { "zero-to-store@zero-to-store": true },
    "extraKnownMarketplaces": {
      "zero-to-store": {
        "autoUpdate": true,
        "source": { "repo": "alidemirci2307/zero-to-store", "source": "github" }
      }
    }
  }
  ```
  - Verified on the maintainer's machine: `claude plugin list` shows
    `zero-to-store@zero-to-store 1.0.0 · Scope: managed · enabled`. The
    earlier user-scope install is superseded, so no cleanup is needed. The
    settings are cached in `~/.claude/remote-settings.json`.
  - Effect: every member signed in with the Team account gets the plugin on
    their next Claude Code start. It is forced on (managed settings win) and
    auto-updates when plugin.json's version changes, so `scripts/release.sh`
    ships to the whole team.
  - Trade-off: about 170 always-on tokens per session for every member, even
    those who don't build mobile apps. To make it opt-in, remove
    `enabledPlugins` and keep only the marketplace; members then run
    `/plugin install zero-to-store@zero-to-store`.
  - Other org routes, from the official docs (not used):
    - Organization settings → Plugins & skills → Add. GitHub sync only
      supports private/internal repos, so a public repo needs a zip upload
      that must be re-uploaded for every version. A plugin zip asset doesn't
      exist yet; the release zip contains only the skill folder.
    - Uploading `zero-to-store-skill.zip` as an org skill for claude.ai chat.
      In chat it only works as a rule guide (no local git/Node/Flutter).
      Org skills also sync into Claude Code and would duplicate the plugin
      unless managed settings set `"syncClaudeAiSkills": false`.
- [ ] Next versions: `./scripts/release.sh patch|minor|major` (fully automated
  now).
- [x] **v1.1.0 released** (2026-10-14, post-launch operations) via
  `./scripts/release.sh minor`. `release.yml` and CI are green, and the
  release has the skill zip. The maintainer's managed install updated from
  1.0.0 to 1.1.0 (`claude plugin update`); team members get it on their next
  start (autoUpdate).
  - Live store calls (rollout/halt/phased) are unverified, like the other
    store lanes. API names were checked in the fastlane 2.238 source.
  - Planned later (not in the next release): the data scripts the
    DAILY_OPS template looks for in `ops/scripts/`: store reviews +
    replies, Play vitals (Reporting API), GA4, ASO ranks.
- [x] **v1.2.0 released** (2026-11-01) via `./scripts/release.sh minor`:
  adaptive kickoff interview, backend choice (Section 13.11), Claude Design
  flow + `DESIGN_BRIEF` template, "Claude does it first" (Section 16.7)
  with the hub's "Done by Claude" badge, language lock, legal-only website,
  optional admin panel, plus new rules 2.5 (RTL), 4.7–4.8, 5.5 (Apple
  token revocation), 5.7, 8.11–8.12, 14.10, 17.11. `release.yml` and CI
  are green; the release has `zero-to-store-skill.zip` (224 KB). Team
  members get it on their next start (autoUpdate).
  - Not verified live: a full kickoff run with the new interview, Design
    artifact creation from a user project, and the Chrome clipboard flow
    (`pbpaste` after a console Copy button).
- [x] **v1.2.1 released** (2026-11-01, patch): the kickoff asks whether
  Claude may ask questions between phases (Sections 17.7–17.8). Default
  "no questions": CLAUDE.md and `docs/DECISIONS.md` note that all
  questions are asked at the start, during planning. Release + CI green.
- [x] **v1.2.2 released** (2026-11-01, patch): "approve and walk away".
  Decisions on the way (Section 17.12: best practice, never alone on
  money, legal, irreversible or account steps, every decision reported);
  plan review before approval (17.11, phase template "Decisions already
  made"); in "no questions" mode the store accounts and the Claude Design
  canvas are approved in the approval round and the user gets a "before
  you leave" list. Release + CI green; zip 227 KB.
- [x] **v1.3.0 released** (2026-12-26) via `./scripts/release.sh minor`:
  starter app and enforced architecture, stricter test gate, design method
  with picture comparison, stable versions by script, blind key handling,
  Claude as default owner of needs, one kickoff round, wrong-account guard
  (`scripts/accounts.mjs`), short longest chain (`lib/schedule.mjs`),
  selectable subagent model, encrypted backup of the release files. A clean
  public install gives 1.3.0 with both new tools. Team members get it on
  their next start (autoUpdate).
  - Not verified live: real store consoles, the speed gain of the new
    planning, `CLAUDE_CODE_SUBAGENT_MODEL` alone (passing `sonnet` per call
    gave Sonnet 5.6), a full kickoff run.
  - The maintainer's own projects still have the old hub; "Upgrading an
    existing project" in SKILL.md moves them over.
- [x] **Decided (2026-12-26):** the store keys and the Android keystore are
  git-ignored and the repo holds only an encrypted copy (Section 12.5,
  `lib/vault.mjs`). Existing projects move over with "Upgrading an existing
  project" in SKILL.md; their git history still has the plain keys.
- [ ] Maintainer (manual, no API): upload `docs/images/banner.png` under
  Settings → General → Social preview.
- [ ] Deferred by the maintainer: dogfood the skill end to end on a small real
  app (and consider a "beta" label until then). Also open: `claude plugin
  eval` (e.g. "does it ever ask for a key?"), a React starter for the admin
  panel like `assets/app/`, optional modules (other hosting).
- [ ] Re-check `references/store-facts.md` when its date is older than 30 days
  and before releases of this repo.
- [ ] **Promotion: launch kit ready, not posted yet.** Page with copy buttons
  and limit counters: https://claude.ai/artifact/24uqFZhCyFVfPF7oK7mnMa (the
  maintainer's artifact; texts updated for v1.2 on 2026-11-01, version 2).
  The scratchpad source does not survive sessions: read the live page with
  the Artifact tool (`action: "read"`), edit a local copy without the
  document wrapper, check the limits and republish with the same `url`.
  - Texts (EN): X thread (6 tweets), Show HN title + first comment,
    r/ClaudeAI, r/FlutterDev, LinkedIn, awesome-list entry + PR text,
    Anthropic plugin directory short/long description, Discord.
  - Texts (TR): one X tweet and a LinkedIn post.
  - Posting plan:
    0. Upload the social preview and pin the repo on the profile.
    1. Day 1 (Tue–Thu, 16:00–18:00 Turkey time): Show HN + its first
       comment, X thread. Answer every comment in the first 3 hours.
    2. Day 2: r/ClaudeAI + LinkedIn (EN, TR).
    3. Day 3: r/FlutterDev (read the sub's self-promo rules first).
    4. Same week: awesome-list PRs, directory submission, Discord.
  - Tone rules used in all texts: ask for feedback, never for upvotes/stars
    (vote solicitation breaks HN/Reddit rules); state honestly that it is
    v1.0 and the store-API parts are new; no "battle-tested" claims.
  - Limits checked: X ≤ 280 with links counted as 23 and emoji as 2; HN
    title ≤ 80; directory short description ≤ 160.
  - If facts change (version, features, install command), update the kit
    page too.
  - Still to do later: a short demo video of a real kickoff → store run
    (the Motion artifact type can help), ideally after dogfooding.
- [ ] Note: GitHub's `ubuntu-latest` moves to Ubuntu 26 from 2026-10-19. If CI
  breaks after that, pin `ubuntu-24.04`.

## 8. Gotchas learned the hard way
- `new URL(import.meta.url).pathname` keeps `%20`: in a path with spaces the
  file is "missing". Use `fileURLToPath`. Because of this the parity check
  skipped every pair in this checkout (its path has spaces) and still passed;
  only CI really ran it. A check that cannot run must fail, not skip.
- `crypto.createPublicKey()` throws when it gets a KeyObject that is already
  public.
- An empty, self-ignored `hub/inbox/` left in this checkout hid a missing
  folder that a fresh clone (and CI) would hit; the test helper skips it now.
- `xclip` stays in the background after a write: never wait for its output.
- The Linux paths of `hub/` do not run on the maintainer's Mac: the v1.3.0 CI
  went red on a Linux-only test error. Before a release also run
  `NODE_OPTIONS="--import <file>" node --test tests/secret.test.mjs`, where the
  file sets `process.platform` to `linux`.
- Riverpod 3 repeats a provider that throws an Exception 10 times (~38 s) and
  stays in `loading`; users see a spinner instead of the error.
- `supabase config push` skips changes silently without `--yes`; `supabase db
  lint` exits 0 without `--fail-on error`.
- Xcode 27 builds only for iOS 15+; `flutter create` still writes 13.0.
- Flutter before 3.44.8 cannot build for the simulator with Xcode 27
  (`lipo -verify_arch`). To test with an older one:
  `FLUTTER_XCODE_ARCHS=arm64 FLUTTER_XCODE_ONLY_ACTIVE_ARCH=YES flutter build ios --simulator`.
- The Bash tool shell is **zsh**: `$args` does not word-split. Write commands
  explicitly or use arrays.
- macOS `/bin/bash` is 3.2: an empty `"${arr[@]}"` errors under `set -u`.
  Use `${arr[@]+"${arr[@]}"}`.
- `git tag -m` strips lines starting with `#` (e.g. `### Added`). Use
  `--cleanup=whitespace`.
- fastlane runs Fastfile Ruby and `sh()` in `fastlane/`, but actions from the
  project root. The templates use absolute paths from `ROOT`. If
  `localized_build_info` is given, pilot ignores `changelog`. Groups must
  exist for TestFlight distribution (`ensure_testflight_group`).
- Play promote: a second `upload_to_play_store` with `track_promote_to`,
  `version_code` and `skip_upload_aab: true`. "draft app" errors are retried
  with status draft.
- Headless Chrome (`--headless=new --screenshot=x.jpg --window-size=W,H`)
  outputs exact-size, alpha-free JPEG/PNG; no sips needed.
- Hub cards: re-appending DOM nodes restarts CSS animations (flicker). Only
  move a node when its order changed.
- The safety check blocks `rm` with unguarded variables. Use
  `rm -f "${DIR:?}/${f:?}"`.
- Subagents: always pass `model: "sonnet"` (maintainer's global rule).
