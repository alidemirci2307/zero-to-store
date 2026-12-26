<p align="center">
  <img src="docs/images/banner.png" alt="zero-to-store — from app idea to the App Store and Google Play" width="100%">
</p>

<p align="center">
  <a href="https://github.com/alidemirci2307/zero-to-store/releases"><img src="https://img.shields.io/github/v/release/alidemirci2307/zero-to-store?label=release&color=7c3aed" alt="Release"></a>
  <a href="https://github.com/alidemirci2307/zero-to-store/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/alidemirci2307/zero-to-store/ci.yml?label=CI" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-22c55e" alt="MIT"></a>
  <img src="https://img.shields.io/badge/Claude%20Code-plugin-d97757" alt="Claude Code plugin">
  <img src="https://img.shields.io/badge/lang-EN%20%C2%B7%20TR-0ea5e9" alt="English and Turkish">
</p>

<p align="center"><b>English</b> · <a href="README.tr.md">Türkçe</a></p>

**zero-to-store** is a Claude Code plugin that takes a mobile app idea all the
way to the App Store and Google Play. Claude interviews you about the
product, plans it in phases, designs it with you in Claude Design, builds a
Flutter app with the backend, admin panel and website you chose in parallel,
and ships it with fully automated, multi-language store releases. The rule set behind it is opinionated and production-grade. You
watch everything live in a local **Project Hub**.

## Why

- **It asks almost nothing.** `/zero-to-store:kickoff <your idea>`. At most
  one round of four questions, each with a recommended answer, then one
  approval. Everything else gets a best-practice default that you see in one
  table and can change. Approve and walk away: Claude works through the plan
  without stopping, decides on its own and reports every decision.
- **It never asks you for a key.** You sign in once. Claude creates the keys
  itself and moves them from a CLI, a download or the clipboard to where they
  belong with a tool that never shows them, not even to Claude.
- **It tries to break your app.** Every phase starts with a test matrix of
  edge and negative cases: lost connections, cancelled payments, another
  user's data, double taps, midnight. A phase without them cannot be marked
  as done, and a release does not build while a test fails.
- **Your stack, your call.** Supabase Cloud, self-hosted Supabase on your own
  server, Firebase or no backend at all; Hostinger, Firebase Hosting,
  Cloudflare Pages or your own server. Every tool starts at its current
  stable version. If a rule does not fit your product, your word wins and the
  exception is written down.
- **Designed before it's coded.** With Claude Design, every screen is
  designed in Claude for you to review and approve: a rich animated
  onboarding, a store-compliant paywall, ad placements, every state, light
  and dark. Claude draws three directions, avoids the usual generated-app
  look, and compares pictures of the built screens with the design.
- **Parallel by design.** Screens, backend and panel start together against
  shared contracts, and the hub shows the chain that decides the end date.
  Your session conducts with the model you picked; subagents run on the newest
  Sonnet or the model you name.
- **Clean architecture that is checked.** The app starts from a working,
  tested sample feature. A script stops CI and the release when a layer is
  crossed, a file passes 300 lines, or a text or color is written into a
  screen.
- **Fast and light on memory.** Tests fail when a screen leaves something in
  memory. Full-size images, requests in loops, missing indexes and `OFFSET`
  are found before the release, with Postgres, MySQL, SQLite, Firestore or
  MongoDB.
- **Security to today's OWASP standards.** Keys in the app, SQL glued from
  values, missing headers, leaked secrets and packages with known holes stop
  CI; new package versions wait 3 days.
- **Tests that try to break it.** Every phase lists its edge and negative
  cases before the code. An empty or skipped test does not count, and
  coverage is measured per layer.
- **Rules that ship apps.** i18n from
  day one, offline states, force update, account deletion, ATT + UMP consent,
  privacy manifests and store data-safety answers.
- **ASO and SEO built in.** Keyword research, app names checked for uniqueness
  in both stores, metadata limits validated for every locale, and modern store
  screenshots generated automatically in every language.
- **Releases on autopilot.** Play internal + closed testing and a TestFlight
  "testers" group. Test builds are promoted to production without a rebuild.
  Every release is a git tag plus a GitHub Release backup.
- **Never the wrong account.** Store accounts are confirmed once. Claude stops
  and asks when a console shows several accounts, and releases abort if the API
  keys belong to another account.
- **It keeps working after launch.** An optional daily routine watches
  crashes, Play vitals, reviews and ASO ranks. It fixes data-proven problems,
  ships them to the test tracks first and halts a staged rollout on a crash
  spike. You follow it in the Project Hub's Operations tab.
- **Claude does the legwork.** Console setup runs through CLIs, MCPs and your
  signed-in browser, after one yes for the whole list. A step lands in your
  Needs Center only with a reason why it has to be you: a sign-in, a payment,
  a contract, a verification.
- **You always know what's going on.** The Project Hub shows the roadmap live,
  lists what Claude needs from you with step-by-step instructions, and marks
  what Claude has already done for you.

## Screenshots

**Project Hub — live roadmap**

![Project Hub roadmap](docs/images/hub-plan.jpg)

**Needs Center — what Claude needs from you, and where to find it**

![Needs Center](docs/images/hub-needs.jpg)

**Store screenshots — generated for every language and store size**

![Generated store screenshots](docs/images/store-screenshots.jpg)

## Quick start

Install as a Claude Code plugin:

```text
/plugin marketplace add alidemirci2307/zero-to-store
/plugin install zero-to-store@zero-to-store
```

Then open an empty folder and describe your app:

```text
/zero-to-store:kickoff A meal-planning app: weekly plans, recipes, an auto grocery list, premium without ads
```

Other ways to install:

- **Shell:** `claude plugin marketplace add alidemirci2307/zero-to-store && claude plugin install zero-to-store@zero-to-store`
- **skills.sh:** `npx skills add alidemirci2307/zero-to-store`
- **Manual:** clone the repo and run `./install.sh` (personal) or `./install.sh --project`

## How it works

1. **Memory first.** CLAUDE.md, the rules, TODO.md and the Project Hub are
   created and committed before anything else.
2. **Kickoff interview.** One short round at most: backend, monetization,
   web and admin panel, languages and countries, and only what your idea
   does not already answer. The rest gets a default you can change. Keys and
   passwords are never asked for, anywhere.
3. **Skeleton and tools.** A monorepo with only the apps you chose, a private
   GitHub repo and a check of the tools your stack needs.
4. **Plan.** An ASO-researched app name and package name (unique in both
   stores), keywords, ad and push plans, and detailed phases with test
   matrices, a dependency graph and parallel groups. One approval covers it
   all, including the list of everything Claude will set up for you.
5. **Claude sets everything up.** Firebase, the store consoles, AdMob,
   RevenueCat, keys and GitHub secrets, through CLIs, MCPs and Chrome. Only
   what truly needs you goes to the Needs Center.
6. **Design.** With Claude Design, a design system and every screen are
   created in Claude. UI work starts after your approval; backend and release
   work go on in the meantime.
7. **Build.** Phases run on parallel subagents. Each group ends with
   integration, a rule audit and the edge and negative tests, and progress
   shows up live in the Project Hub.
8. **Release.** A security phase, then `./release.sh mobile all internal` → test →
   `./release.sh mobile all promote`. Web and admin deploy by tag:
   `./release.sh web`.
9. **Operate (optional).** A local daily routine checks stability, reviews
   and ASO, writes a report and sends a short summary. Its autonomy level
   is your choice; the default ships fixes only to the test tracks.

## What's inside

| Part | What it does |
|---|---|
| `skills/zero-to-store/references/rules.md` | 20-section rule set (English; `rules.tr.md` Turkish, kept in sync by CI) |
| `skills/zero-to-store/references/store-facts.md` | Current store requirements and deadlines, dated and with official links |
| `assets/repo/` | Monorepo skeleton: `release.sh`, release scripts, CI on changed apps, tag-triggered deploys, pnpm workspace |
| `assets/project-hub/` | Dependency-free local web app: live roadmap + Needs Center (EN/TR UI), and `secret.mjs`, which moves keys without showing them |
| `assets/store-screenshots/` | Flutter capture per locale × device + framed renders at exact store sizes |
| `assets/templates/` | Fastfile with metadata/ASO validation, CLAUDE/PLAN/PHASE/TODO, the edge/negative test catalog, an access-rule test, Claude Design brief and daily-ops templates (EN + TR) |
| `commands/kickoff.md` | The `/zero-to-store:kickoff` command |

## Release commands (in your project)

| Command | Result |
|---|---|
| `./release.sh mobile all internal` | Play internal + closed testing, TestFlight "testers" group, tag `mobile/vX.Y.Z`, pre-release with AAB/IPA |
| `./release.sh mobile all promote` | The same tested build goes to production (staged on Play, App Store review) |
| `./release.sh web` / `./release.sh panel` | Tag `web/vX.Y.Z` → CI deploys and attaches `dist.zip` |
| `./release.sh changes mobile` | Commits, file summary and notes between the last two versions |
| `./release.sh rollout 0.5` / `./release.sh halt` | Widen the Play staged rollout, or halt it and pause the iOS phased release |

## Requirements

- Claude Code (Opus or Sonnet), Node 24+ (26 LTS), Git, GitHub CLI
- For mobile: Flutter, Xcode (iOS), Android SDK, Ruby + Bundler (fastlane)
- Google Chrome (store screenshot rendering)
- Apple Developer and Google Play Console accounts when you publish

## Updating

New versions are announced in [Releases](https://github.com/alidemirci2307/zero-to-store/releases)
and [CHANGELOG.md](CHANGELOG.md). Update with:

```text
claude plugin update zero-to-store@zero-to-store
```

Or turn on auto-update: `/plugin` → Marketplaces → zero-to-store → Enable auto-update.
Existing projects keep their own copy of the rules and the hub. Ask Claude to
"upgrade this project to the latest zero-to-store" to bring one up to date.

## FAQ

- **Does it work in other languages?** Claude talks to you in your language in
  every message, its questions included, and records the language in
  CLAUDE.md so later sessions keep it. Rules and templates ship in English and
  Turkish; project docs and the Project Hub page follow your language.
- **Do I need every part?** No. Only the apps you ask for are created. Without
  a website, a small legal-only site (privacy, terms, support, account
  deletion) is still published, because both stores require those URLs.
- **Do I have to use Supabase?** No. Supabase Cloud is the recommended
  default, but you can self-host Supabase on your own server, use Firebase,
  bring your own API or skip the backend; the rules adapt (rules Section
  13.11).
- **What can't Claude do for me?** Sign in, type passwords or 2FA codes,
  open developer accounts, pay fees, accept contracts, pass identity checks
  or solve CAPTCHAs. It prepares everything else and does it after one
  confirmation.
- **Can Claude see my keys?** No. `hub/secret.mjs` takes a key from a CLI, a
  download or the clipboard, checks its format, puts it in place (env, GitHub
  Secrets, `fastlane/keys/`) and deletes the copy. It prints "saved, format
  ok", never the value, and the project's settings block Claude from opening
  secret files.
- **Are my signing key and store keys in the repo?** Only as an encrypted
  copy. You keep the recovery key in your password manager; with it a new
  computer gets the files back in one command.

## Contributing

Issues and pull requests are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).
Rule changes must be made in both `rules.md` and `rules.tr.md`; CI checks that
their structure matches.

## License

[MIT](LICENSE) © Ali Demirci. If zero-to-store saves you time, a ⭐ helps others find it.
