# ZERO-TO-STORE — RULES AND INFRASTRUCTURE

> YOUR FIRST TASK, before anything else: write all of these rules to
> docs/RULES.md, then set up a SHORT CLAUDE.md that references it (an index,
> ≤400 lines), an empty TODO.md, and the Project Hub (hub/) (see Section 17.0
> and 16 — the order and file structure are defined there authoritatively).
> Then run the kickoff interview of Sections 17.8–17.9 (one short round at
> most, best-practice defaults for the rest) and set up the project skeleton
> for what was decided. Talk to the user in their language throughout
> (Section 17.10).
> In every later session: first read CLAUDE.md, PLAN.md and TODO.md, run
> `node hub/server.mjs --status`; remind the user of the completed phases, the
> next phase, the pending tasks and what is expected from the user (with the
> Project Hub link), then start working.
>
> REFERENCE FORMAT: In this document and in every file derived from it
> (CLAUDE.md, phase files, docs/), a rule reference is always written as
> "Section N.M": N = the section number, M = the item within that section
> (e.g. Section 17.3.1 = section 17, item 3.1). "Item X" is never written
> without a section number.

---

## 1. Technology Stack

- **Fixed vs chosen:** the mobile stack, Firebase Analytics + Crashlytics
  and the admin panel stack are FIXED. The backend, web presence, hosting,
  admin panel, monetization, languages and design approach are DECIDED at
  kickoff (Section 17.8): a few are asked, the rest get the best-practice
  default, and all of them are shown in the approval round.
- **When a rule does not fit this product:** the user's own words win over a
  FIXED choice (another state management, no analytics, e-mail sign-in).
  Claude names the cost in one sentence, follows the wish and writes it to
  `docs/DECISIONS.md` as an exception with its reason. No exception exists
  for security (Section 20), store policy, consent (Section 14.11), the
  tests (Section 19) and the store account check (Section 12.8). Claude
  never makes an exception on its own to save work.
- **Mobile:** Flutter (Dart). State management: Riverpod. Routing: go_router.
  The Flutter version is pinned in `apps/mobile/.fvmrc`; CI reads it and
  releases are built with the same version.
- **Versions:** modern, but stable. At kickoff every tool and package takes
  its newest STABLE version: the active LTS line of Node, the stable channel
  of Flutter, the `latest` release of packages. Never a beta, a release
  candidate or a line without support.
  - `node scripts/check-versions.mjs --write` reads the official sources and
    pins them once, for this machine and CI: `.nvmrc`, `packageManager` in
    `package.json`, `apps/mobile/.fvmrc`. Versions are never written from
    memory. Packages are pinned by the lock files.
  - Fitting together matters more than the highest number. If a package does
    not support the newest major yet, or that major is younger than 30 days,
    the newest version that all of them support is used, and the reason is
    noted in `docs/DECISIONS.md`. The proof is a green build and all tests.
  - An abandoned package (no release for a year, open breakage) is not
    chosen. Deprecated APIs are not used in new code.
- **Backend:** chosen at kickoff. Recommended default: Supabase (Auth,
  Postgres DB, Edge Functions, Realtime), either Supabase Cloud or
  self-hosted Supabase on the user's own server; RLS (Row Level Security)
  is designed in from the start. Alternatives: Firebase (Auth, Firestore,
  Cloud Functions), no backend (data stays on the device) or the user's own
  API. This document is written for Supabase; Section 13.11 lists what
  changes with each choice.
- **Storage:** If file/media storage is needed, Cloudflare R2 is used
  (S3-compatible API; free egress). Supabase Storage is considered only for
  very small and simple needs; the choice is listed in the approval round
  with its reason.
- **Realtime (socket):** Supabase Realtime is used for real-time needs; no
  separate socket server or third-party service (Socket.IO, Pusher, Ably,
  etc.) is added.
- **Firebase:** ALWAYS part of the project: Analytics and Crashlytics
  (MANDATORY, Section 14), FCM for push, Remote Config when needed and
  optionally Hosting. Backend data goes to Firebase only when Firebase is
  the chosen backend. (The Firebase CLI and FlutterFire CLI are used.)
- **Admin Panel:** React + Vite + TypeScript + Tailwind CSS + shadcn/ui,
  when the project has one (Section 7.1).
- **Web:** deployed to the hosting chosen at kickoff: Hostinger shared
  hosting (static/PHP only; Node does not run), Firebase Hosting,
  Cloudflare Pages or the user's own server. Deep link files
  (`.well-known/assetlinks.json`, `apple-app-site-association`) are placed
  there. Even without a website, the legal pages are hosted (Section 6.5).
- **Repo:** A SINGLE private GitHub repo (monorepo); each app has its OWN
  version, CHANGELOG, tag and CI: `apps/mobile` (Flutter),
  `apps/panel` (React), `apps/web` (landing/site), plus the shared backend
  folder (`supabase/`; `firebase/` for a Firebase backend), `packages/`,
  `hub/`, `docs/`. Only the apps chosen at kickoff exist. The structure, versioning and tag rules are in
  Section 15. The mobile paths mentioned in this document (`lib/`, `android/`,
  `ios/`, `fastlane/`, `integration_test/`, `tool/`, `pubspec.yaml`) are
  relative to the `apps/mobile/` root; the admin panel and web paths are
  relative to their own `apps/<app>/` root.
  Secrets never reach the app or a web bundle. Whatever is compiled in can
  be read by anyone, `--dart-define` values included, so only public values
  (URLs, publishable keys, public SDK keys) go in that way. Real secrets
  live on the server, in GitHub Actions Secrets or in a gitignored `.env`,
  and Claude moves them without seeing them (Section 16.8). The store
  credential files of a release follow Section 12.5.

## 2. Architecture Rules (MANDATORY)

1. All code is written in accordance with SOLID principles and Clean
   Architecture (presentation / domain / data layers, feature-first folder
   structure). This rule applies to both the Flutter and the React (admin
   panel) side.
2. No file may exceed 300 lines. If exceeding it is unavoidable, the user MUST
   be notified, with the reason, at the end of the task.
3. Shared building blocks are small and combined, not inherited: there are no
   `Base…` classes to extend. A new Flutter app starts from the skill's
   `assets/app/` (`install.mjs`, once, right after `flutter create`): a
   working sample feature with its tests that shows every rule of this
   section. New features copy its shape; the sample is removed when the first
   real feature works. It contains:
   - `Result` (`Ok` / `Err`) and a sealed `Failure` model: repositories and
     use cases return them, exceptions stop in the data layer.
   - Interfaces for everything outside the app (storage, analytics, error
     reports, clock, ids), so tests can replace them.
   - `AsyncView` for loading, empty, error and content; theme tokens; the
     retry policy; the version comparison of the forced update.
   - On the React side the same shape in TypeScript: a `Result` type, one
     `ApiClient` interface, query hooks in `presentation/`.
4. UI components are written as a project-specific shared component library
   (AppButton, AppTextField, AppCard, etc.) and are reusable.
   Screens use these components instead of raw Material/HTML widgets.
5. Multi-language (i18n) architecture is set up FROM THE START:
   - In Flutter, `flutter_localizations` + ARB files are used
     (`lib/l10n/app_en.arb`, `app_tr.arb` ...). There is an ARB file for
     every language the app supports.
   - No user-facing text is HARDCODED in code; all texts come from locale
     files. This includes onboarding, splash, error messages, button labels
     and paywall texts.
   - When a new feature is added, its texts are added to ALL supported
     languages at the same time; they are never left in a single language.
   - The admin panel is likewise set up with a multi-language infrastructure
     (react-i18next or equivalent); the panel languages include at least
     English.
   - If the device language is not supported, the default language is English
     (for an app made for one country, that country's language). The language
     structure is recorded in CLAUDE.md.
   - If a right-to-left language (Arabic, Hebrew, Persian, Urdu) is
     supported, layouts use directional values (start/end,
     `EdgeInsetsDirectional`), direction-bearing icons are mirrored and
     every screen is checked in RTL.
6. Dependencies point inward, in Flutter (`lib/`) and React (`src/`) alike:
   - `features/<x>/domain/`: entities, repository interfaces, use cases.
     Plain language only: no Flutter or React, no package that talks to the
     outside, nothing from the other layers.
   - `features/<x>/data/`: implements the domain interfaces, knows JSON,
     Supabase and the like. Never imports `presentation/`.
   - `features/<x>/presentation/`: screens and controllers. Uses the domain,
     never `data/`.
   - `features/<x>/<x>_providers.dart` (or `index.ts`): the only file that
     joins domain and data. Another feature uses only this file or the
     domain, never the inside.
   - `core/`: shared by all, knows no feature. `app/`: start, router; knows
     the features, nobody knows it.
7. These rules are checked by a script, not by good intentions:
   `node scripts/check-architecture.mjs` finds forbidden imports, files over
   300 lines, texts and colors written into the UI code. CI and `release.sh`
   run it and stop on a finding. An exception needs a reason in
   `scripts/architecture-exceptions.json`, is printed on every run and is
   reported to the user. The script is never weakened to make code pass.
8. SOLID in practice: one reason to change per class; one public method per
   use case; an interface where something outside the app is touched or a
   second version is real, not for every class; no use case that only
   forwards a call. Simple code beats a pattern.

## 3. Design Rules (MANDATORY)

1. If there is a design — the user's own files or links, or the canvas
   approved in Claude Design (Section 3.6) — it is followed exactly.
2. If Claude designs in code (Section 3.5, approach b): a high-quality design
   is created that is modern, animated and based on a theme system
   (color/typography tokens), meeting Sections 3.7–3.11.
3. If the design has no onboarding: an animated, on-theme onboarding that
   explains the app's main features is added (shown once on first launch and
   never shown again).
4. Splash screen: modern, animated and on-theme, and shows the version name
   (package_info_plus).
5. The design approach is settled at kickoff (default (a), not asked,
   Section 17.8) and written to `docs/DECISIONS.md`:
   - (a) Claude Design — RECOMMENDED: the whole app is designed and
     approved before any UI is coded (Section 3.6).
   - (b) Claude designs directly in code (Sections 3.7–3.11); the user
     reviews the running app.
   - (c) The user's own design (Figma, images, a link), followed exactly.
6. Claude Design flow (approach a). Claude Design lives in Claude as the
   "Design" and "Design System" artifact types, which Claude Code creates
   with its Artifact tool (the old standalone claude.ai/design site is
   being retired; never send the user there):
   - Brief: `docs/design/BRIEF.md` is written from the skill's
     `DESIGN_BRIEF.template.md` — product, audience, brand, competitors'
     visual language, the full screen inventory and flows, the quality bar
     of Sections 3.7–3.11 and the policy guardrails. It is the design's
     single source.
   - Design system first: a "Design System" artifact with the brand tokens
     (light and dark colors, type scale, spacing, radius, elevation, motion
     durations and curves) and the core components. A default design
     system set by the user or their organization is used instead.
   - Three directions before one canvas (Section 3.12), then one "Design"
     canvas in the chosen direction: every screen of the inventory in every
     state as phone artboards (390×844), grouped per flow, with prototype
     links for the main journey (onboarding → paywall → first value). What
     the project also has gets artboards of its own: tablet (834×1194) for
     the core screens, the admin panel (1440×900), the website (1440 and
     390 wide). A screen without an artboard is not improvised in code.
   - Review gate: the user reviews the links in Claude and comments; Claude
     applies the comments until the user approves. UI phases start only
     after approval; backend, infrastructure, CI/CD, release and store
     setup phases run meanwhile (Section 17.7). The artifact links and the
     approval date go to `docs/design/DESIGN.md`. With "no questions"
     (Section 17.7), the design is made during the kickoff and approved in
     the approval round, so nothing waits for the user later.
   - Handoff: the approved tokens become the single theme source (Flutter
     theme tokens, the Tailwind config of the panel and web) and every
     screen is built to match its artboard. Store screenshots (Section
     11.3) and the landing page use the same tokens.
   - Not available (Claude Code not signed in with a claude.ai account, or
     Artifacts and Design systems not enabled by a Team/Enterprise owner):
     the user is told how to enable them; otherwise the same brief is run
     in the Claude app and the user shares the artifact link, or the
     project falls back to approach (b).
7. Design quality bar (every approach; the brief carries the full
   checklist):
   - Original: a named visual concept that comes from the brand and the
     audience; no template or stock-kit look; a custom illustration and
     icon style; confident typography.
   - Rich motion: micro-interactions on every interactive element,
     meaningful screen transitions, animated onboarding and success
     moments (Lottie or Rive), skeleton loaders. Motion tokens define
     durations and curves. Motion stays smooth (60 fps on low-end Android,
     Section 4.5) and honours the system "reduce motion" setting with a
     calm alternative.
   - Complete: every screen in every state (loading, empty, error,
     offline, success), light and dark, the longest supported language and
     RTL if supported, small and large phones, tablets if supported, plus
     the system screens (splash, force update, no connection), permission
     pre-prompts and settings (language, legal links, restore purchases,
     delete account).
8. Onboarding is rich and conversion-focused:
   - 3–6 animated steps that show the core value in action instead of a
     feature list, with a progress indicator and a skip option where it
     does not break the flow.
   - Personalization questions whose answers really change the experience
     (and are used later), building commitment before the paywall.
   - Benefit-first pre-permission screens before the system prompts
     (notifications, ATT, camera…), shown at the moment of value (Sections
     8.3, 9.2).
   - With a subscription, onboarding ends on the paywall (Section 3.9).
     Every step fires the onboarding events of Section 14.4, so drop-off
     is measurable.
9. Paywall and premium — store-policy compliant and built to convert
   (Apple guidelines 3.1.1–3.1.2, Google Play Payments and Subscriptions
   policies):
   - The billed amount and period are the most prominent price element;
     weekly or monthly equivalents are secondary. A free trial states its
     length, what happens after it (auto-renewal, price, date) and how to
     cancel, before the purchase.
   - Restore purchases and links to the Terms of Use (EULA) and Privacy
     Policy are on the paywall. Prices come from the store, localized,
     never hard-coded.
   - Forbidden: a hidden or delayed close button, fake countdowns or
     scarcity, pre-selected options that hide cheaper ones, "free" for
     something that will be charged without the terms next to it,
     confirmshaming, and interrupting a core task with the paywall.
   - Conversion within these rules: concrete benefits with icons, a
     clearly marked recommended plan (e.g. yearly with its saving), a trial
     timeline when there is a trial, one primary call to action, social
     proof only when real.
   - Entry points: the end of onboarding, taps on premium features and
     settings. A premium screen shows the plan, renewal date, restore and
     a link to manage the subscription in the store. Paywall variants run
     as RevenueCat offerings and experiments (Section 14.10).
10. Ads in the design (only when monetization includes ads):
   - Every ad slot of the placement plan (Section 8.5) is drawn in the
     design, so the layout is reviewed with its ads: no overlap with
     content or controls, a safe distance from tap targets, native ads
     labelled "Ad".
   - No ads on onboarding, paywall, purchase, settings, account deletion
     or permission screens. Interstitials only at natural breaks with
     frequency caps — never at launch or exit and never right after a tap
     on an unrelated control. Rewarded ads are always opt-in and state the
     reward first.
   - Premium removes every ad (Section 8.7); "Remove ads" is shown as a
     premium benefit.
11. Retention by design: the home screen always shows the next useful
   action, empty states lead to the first value moment, progress, streaks
   or achievements are used where they fit the product, success moments
   are celebrated (where the review request of Section 8.10 also fits),
   and content is personalized. Retention is measured with D1/D7/D30
   cohorts (Section 14.10).
12. Originality has a method, "be original" is not enough:
   - Source: the look is derived from the product's own world — its objects,
     materials, places, sounds, the words of its users — not from other
     apps. The brief names that source in one sentence.
   - Three directions: the home screen is drawn in three directions that
     differ in at least three of typography, color, shape, layout and motion.
     Claude scores them (fits the audience, recognizable without the logo,
     readable, buildable at 60 fps), goes on with the best and shows all
     three in the approval round, so the user can pick another one without
     an extra question.
   - One signature: a single element people remember (a shape, a transition,
     a way to show progress) appears in the icon, onboarding, main screen
     and store screenshots. Everything else stays calm around it.
   - Not allowed without a reason in the brief, because it is what every
     generated app looks like: purple-to-blue gradients, glass cards, glowing
     blobs, cream paper with a serif and terracotta, emoji as icons, an icon
     in a tinted circle above every heading, a grid of equal rounded cards,
     the default Material color, stock 3D people.
   - Test: next to the first five competitors in the store, with the names
     covered, the app is still recognizable. If not, the direction changes.
13. The built screen is compared with the design; "built to match" is
   checked, not assumed:
   - Every screen state has a `designTest` (`test/design/`, from the
     starter). It runs in every language on a phone, a small phone, a
     tablet, in dark mode and with 200 % text, and fails on overflow, weak
     contrast, small or unlabeled touch targets.
   - `flutter test test/design --update-goldens` writes the pictures to
     `build/design/`. Claude opens each one next to its artboard and lists
     every difference: spacing, type, color, missing state, cut-off text.
     Differences are fixed or explained in `docs/design/REVIEW.md` with the
     date. A UI phase is not done before that.
   - Motion cannot be seen in a picture: the main journey is also watched in
     the simulator, once with "reduce motion" on.
   - Panel and website: the same with Playwright screenshots at 390, 768 and
     1440 pixels, light and dark.
14. Own pictures, not stock:
   - App icon: drawn as SVG from the signature, checked at 48 pixels and in
     grey, with the Android layers (foreground, background, monochrome) and
     the iOS dark and tinted versions. `flutter_launcher_icons` makes the
     sizes, `flutter_native_splash` the splash.
   - Illustrations and icons: one style with fixed rules (line width,
     corners, two or three token colors), drawn as SVG (`flutter_svg`), or
     made with an image tool the user has when the style needs it.
   - Motion: written in Flutter first (implicit animations, `CustomPainter`,
     shared transitions). Rive or Lottie only for a file made for this app;
     a downloaded animation is generic and brings a license.
   - `docs/design/ASSETS.md` lists every font, picture and sound with its
     source and license. Nothing without a clear license ships.

## 4. Mobile Behavior Rules (MANDATORY)

1. The Android back button is considered for every screen (with PopScope):
   - Going back is blocked on onboarding/splash.
   - Form screens show an unsaved-changes warning.
   - The main screen applies the "press again to exit" behavior.
2. Every screen is designed with loading, empty and error states.
3. Offline behavior is considered:
   - The app NEVER crashes when there is no internet; connection status is
     monitored (connectivity_plus) and a meaningful "no connection" state is
     shown (full screen or banner, on-theme) + a "retry" action is offered.
   - When the connection returns, pending screens refresh automatically.
   - Network errors are shown to the user not with technical messages but
     with understandable, translated texts. (This is a scenario tested in
     store review.)
   - A failed request shows its error within seconds. Automatic retries are
     few, short and set on purpose: by default Riverpod 3 repeats a failing
     provider for about 38 seconds and shows "loading" all that time.
4. A force update (mandatory update) mechanism is SET UP:
   - `min_supported_version` (and optionally `latest_version`,
     `update_message`) is kept in the `app_config` table in Supabase.
   - On every launch the app compares its own version against this value:
     * Version < min_supported_version → an on-theme "Update Required" screen
       that cannot be dismissed is shown; the only action is a button that
       redirects to the relevant store. It cannot be bypassed with the back
       button.
     * Version < latest_version → a dismissible "New version available"
       suggestion, shown once, is displayed (soft update).
   - These values are managed from the admin panel's "App Settings" section;
     they can be updated from the admin panel when a new version is published.
   - If the config check fails at launch (no network, etc.) the user is NOT
     blocked; the app opens normally and the check is deferred to the next
     launch.
   - The structure (table, fields, flow) is recorded in CLAUDE.md.
5. Mobile performance rules:
   - Images coming from the network are cached with cached_network_image; list
     images are loaded at a resized size.
   - Long lists MUST be built lazily (ListView.builder /
     SliverList); the whole list is never built at once.
   - Unnecessary rebuilds are prevented: const constructors, select /
     fine-grained provider usage in Riverpod, isolating heavy widgets.
   - Animations target 60fps; an animation that causes jank is not left
     unfixed. Heavy work (parsing, image processing) is moved to
     isolate/compute.
   - App startup time is watched: no blocking synchronous work is done on the
     splash; initialization tasks run in parallel/deferred.
   - MEMORY stays flat. Images are decoded in the size they are shown
     (`cacheWidth`, `memCacheWidth`, `ResizeImage`): a 12-megapixel photo
     takes about 48 MB otherwise. Every cache has a limit, a list keeps only
     the pages near the screen, files are streamed instead of loaded whole,
     and what a screen creates (controller, subscription, timer, player) is
     released with it.
   - It is checked, not hoped for: the starter's widget tests fail when a
     screen leaves something in memory (`test/flutter_test_config.dart`), and
     `scripts/check-performance.mjs` finds full-size images, lists built at
     once, forgotten timers and requests in loops; CI and `release.sh` stop.
   - Before the first release the app is measured once in profile mode on a
     cheap Android phone (or the smallest emulator): start under 2 s, no
     frame over 16 ms while scrolling, and memory that returns to its level
     after opening and closing the heaviest screen 10 times. The numbers go
     to docs/TESTING.md; a later release is compared with them.
   - The same holds for servers and tools: streams instead of whole files,
     bounded queues and caches, one shared connection pool, no second service
     where the first one is enough.
6. EVERY feature developed MUST be tested on both the Android emulator and the
   iOS simulator, with the edge and negative cases of its test matrix
   (Section 19), not only the normal path. A feature is not considered "done"
   until it is verified to work on both platforms; platform-specific differences (permissions, safe
   area, back behavior, Apple/Google sign-in flows) are checked on both sides.
   If something cannot be tested (e.g. a feature requiring a real device), the
   user is notified.
7. Accessibility is part of "done": text scales to 200% without clipping or
   overlap; icon-only controls and meaningful images have semantic labels;
   text contrast is at least 4.5:1; touch targets are at least 48 dp /
   44 pt; the system "reduce motion" setting is honoured; the core flows
   are checked once with TalkBack and VoiceOver. Accessibility declarations
   in App Store Connect are answered truthfully from these checks.
8. Platform requirements stay current. The exact API levels, SDK versions,
   sizes and deadlines are in `docs/STORE_FACTS.md` (dated, with official
   links); they are re-checked before every production release and a gap is
   fixed before shipping, not after a rejection. The app is built for what
   both systems now enforce: edge-to-edge screens, predictive back, 16 KB
   memory pages, the iOS scene life cycle, and layouts that also work in
   landscape and on screens of 600 dp and wider (tablets, foldables), where
   Android ignores orientation and size locks.

## 5. Authentication Rules (MANDATORY)

1. Sign-in is ONLY with Google and Apple (via Supabase Auth).
2. Email/password sign-in is not added by default: an email sign-in form,
   "forgot password" and similar flows appear on no screen. The exception is
   a product that cannot work without it and only when the idea or the user
   says so: an existing API whose users already have email accounts, or a
   business app with company accounts. Then a one-time code by email comes
   before a password; a password needs a breach check, a limit on attempts,
   the same answer for known and unknown addresses, and custom SMTP. All of
   it gets rows in the test matrix.
3. Sign in with Apple is mandatory on iOS (App Store rule: if third-party
   sign-in exists, Apple sign-in must also be offered). On both platforms,
   Google + Apple are offered together.
4. Admin panel sign-in is separate from this: it is protected with Supabase
   Auth + role checks. The default is Google sign-in limited to a list of
   admin e-mails.
5. An account deletion flow from WITHIN the app is MANDATORY (Apple and Google
   policy: if account creation exists, in-app deletion must also be offered):
   - A clearly accessible "Delete Account" option is in the Settings screen;
     it includes a confirmation step (irreversible warning).
   - The deletion is ACTUALLY carried out in Supabase: the auth record and the
     user's data are deleted/anonymized, the files in R2 are cleaned up,
     device tokens are removed. The operation is performed via an Edge
     Function with the service role (the client MUST NOT see the service
     role).
   - With Sign in with Apple, the user's Apple tokens are revoked through
     Apple's REST API as part of the deletion (Apple requirement).
   - A user with an active subscription is shown a notice that they must
     cancel their subscription through the store before deleting.
   - The account deletion page on the web also describes this flow (store
     requirement). The flow is recorded in CLAUDE.md.
6. The auth flows (first sign-in, session refresh, sign-out, account deletion)
   and provider configuration details are recorded in CLAUDE.md.
7. Whether the app needs accounts at all is decided at kickoff (Section
   17.8, by default without asking). If the core features work without an account, people start
   without signing in (guest mode) and are asked to sign in only when an
   account-based feature is first used (sync, premium on several devices,
   social features): Apple guideline 5.1.1(v) rejects forced sign-in
   without significant account-based features. Without a backend there are
   no accounts.

## 6. Web Presence Rules (MANDATORY)

1. What is wanted alongside the mobile app is one of the few kickoff
   questions (Section 17.8), unless the idea already answers it:
   - Landing page only (features, screenshots, store links, contact)
   - Full website (a web version of the app / a multi-page site)
   - Both
   - None: no website, only the legal pages the stores require (Section 6.5)
   Without an answer the default of Section 17.8 applies; nothing larger
   than that default is planned or built.
2. Landing page: static (HTML/CSS/JS or a React static build), modern,
   animated, on-theme, and deployed to the hosting chosen at kickoff
   (Section 1). The privacy policy,
   KVKK/GDPR/Privacy page, account deletion page and deep link files are also
   hosted here.
3. If a full website is requested, its scope and technology are part of the
   plan in the one approval round (Section 17.8), not a round of their own.
4. The decision made is recorded in CLAUDE.md.
5. Required pages exist even without a website: the stores need a privacy
   policy URL, a support URL (App Store), an account deletion page (Google
   Play, when accounts exist) and, with subscriptions, Terms of Use (EULA;
   Apple's standard EULA may be linked). When the user wants no website,
   `apps/web` is created in legal-only mode — privacy, terms, support and
   account deletion pages in every app language, plus the deep link files
   if deep links are used — and deployed to free hosting (Firebase Hosting
   on the project's Firebase project by default). No landing or SEO
   questions are asked in this mode; only the basics of Section 10 apply
   (HTTPS, mobile-friendly, a title and description per page).

## 7. Admin Panel Rules (MANDATORY)

1. The admin panel is decided at kickoff (Section 17.8). It
   is recommended — and the default — whenever the app has a backend with
   users, data or content to manage; without a backend there is no panel.
   If the user declines it, management happens in the backend console
   (Supabase Studio, Firebase console) and Firebase Remote Config /
   Messaging, and the decision is written to `docs/DECISIONS.md`.
   Technology: React + Vite + TypeScript + Tailwind + shadcn/ui. TanStack
   Table for tables, Recharts for charts, the backend's JS SDK.
2. The admin panel is also subject to the architecture rules in Section 2
   (SOLID, Clean Arch, 300-line limit, base structures, shared components).
3. The deploy target is settled at kickoff, together with the
   web hosting (Section 17.8):
   - Hostinger: static build + `.htaccess` rewrite for SPA routing.
   - Firebase Hosting: free; the default when the user has no preference.
   - Cloudflare Pages or the user's own server (e.g. Coolify): a
     `deploy-<app>-<target>.yml` in the same tag-triggered pattern
     (Section 12.6).
   No admin panel deploy plan is made until a decision is reached.
4. The admin panel is complete — the app MUST be FULLY manageable from the
   admin panel:
   - Dashboard: key metrics and summary statistics
   - CRUD management of all data tables (listing, search, filtering,
     sorting, pagination, create, edit, delete)
   - User management: listing, detail, block/activate, role assignment
   - Content/media management (via the project's storage choice —
     Cloudflare R2 by default; see Section 1 and 13.8)
   - Sending push notifications (with the Section 9 infrastructure;
     single/bulk, target screen selection, per-language text, scheduling)
   - App settings (remotely manageable config values)
   - Logs / recent activity view
5. Admin panel sign-in is done with the backend's auth (Supabase Auth;
   Section 13.11 for other backends); admin authorization is protected with
   RLS + a role table. Mobile users can never access the admin panel.
6. When a new feature is added to the app, the corresponding management screen
   on the admin panel side is added as well; this sync rule stays permanently
   in CLAUDE.md.

## 8. Store Policies and Revenue Model Rules (MANDATORY)

1. The mobile app is planned and coded in FULL COMPLIANCE with the Apple App
   Review Guidelines and Google Play Policy. A policy check is performed when
   planning every feature; if there is a risky situation, the user is notified
   before coding.
2. When monetization includes ads (Section 8.11), they are managed with
   AdMob and AdMob policies are strictly followed (no forcing accidental
   clicks, no hiding the close button, no out-of-policy placements).
3. Ad permission/consent flows are MANDATORY and are set up from the start:
   - iOS — ATT (App Tracking Transparency): the ATT permission is requested
     before accessing the advertising identifier; the
     `NSUserTrackingUsageDescription` text is added to Info.plist and is
     written honestly and in line with Apple's rules. The `SKAdNetworkItems`
     definitions (AdMob's current list) are added to Info.plist. Even if the
     ATT permission is DENIED, the app works fully; only non-personalized ads
     are shown.
   - GDPR/UK — Google UMP SDK: a consent form is shown to users in
     Europe/the United Kingdom on first launch; ads are NOT LOADED without
     consent. Claude configures the GDPR message in the AdMob panel itself
     (Chrome MCP, Section 16.7); only if it cannot is the user reminded
     through a Needs Center entry. The personalized /
     non-personalized ads distinction is managed automatically according to
     the consent state.
   - The order of these flows is set up correctly: UMP consent → ATT
     permission → ad SDK initialization. The flow is recorded in CLAUDE.md.
4. The app name and Bundle ID / package name are determined AFTER the ASO
   analysis, presented to the user before any app is created, and the
   user's approval is obtained. Claude never proceeds by deciding a name or id
   on its own.
   - Name: at the end of the ASO research (Section 11.1), at least 3
     candidates in the "Brand – main keyword" structure (≤30 characters) are
     suggested. The rationale for each candidate is written (keyword value,
     memorability, pronunciation, no negative meaning in the target
     languages).
   - A uniqueness check is MANDATORY. Each candidate brand name is searched
     on both stores for every targeted country:
     on the App Store with the iTunes Search API
     (`https://itunes.apple.com/search?term=<name>&entity=software&country=<country>`),
     on Google Play with the store search
     (`https://play.google.com/store/search?q=<name>&c=apps`).
     If an app with the same name or one similar enough to be confused with it
     exists, the candidate is eliminated. On the App Store, the app name must
     be unique.
   - For brand conflicts, a quick search is run in the trademark register of
     each target market (for example USPTO, EUIPO, TÜRKPATENT) and the risk
     is reported to the user.
   - Package name: in the form `com.<domain-or-company>.<brand>`; it contains
     only lowercase letters, digits and dots. It is IDENTICAL on iOS and
     Android. It is not stuffed with keywords; it carries the brand name. The
     store name and texts can change later (ASO iteration), but the package
     name can NEVER change; so it is chosen to be exactly consistent with the
     brand. The company part is consistent with the domain name the user owns.
   - The package name is checked to be available:
     `https://play.google.com/store/apps/details?id=<package>` must not show a
     published app. The definitive check is made when the app is created in
     Play Console and the Identifier is created in Apple Developer.
   - The approved name is reserved EARLY: the app record is created in App
     Store Connect and the app is created in Play Console, on the correct
     account (Section 12.8) — by Claude in Chrome MCP, as part of the setup
     batch (Section 16.7).
   - Once it has gone to the store, the package name CANNOT BE CHANGED. The
     approved name and id are written to `docs/ASO.md` and referenced from
     CLAUDE.md.
5. With ads, the ads strategy is planned to MAXIMIZE revenue within policy
   (Section 3.10). Every suitable format is evaluated: banner, interstitial,
   rewarded, rewarded interstitial, native and app open ad. Which format will be used on which screen is presented as an
   "ad placement plan" and the user's approval is obtained. Frequency caps
   (e.g. a cooldown for app open) are set in line with policy.
6. In-app purchases and subscriptions are managed through RevenueCat (App
   Store + Play Store from a single hub). The paywall complies with store
   rules (price, duration and cancellation information are stated clearly;
   the full rules are in Section 3.9).
7. Ads are NOT shown to premium/subscribed users; the ad layer works tied to
   the RevenueCat entitlement check.
8. The ads and purchase structure (ad unit id management, entitlement names,
   product ids) is recorded in CLAUDE.md. ONLY AdMob test ids are used during
   development; real ids enter the release build through config.
9. Store privacy declarations are MANDATORY and are prepared correctly
   according to the SDKs used:
   - Apple App Privacy ("nutrition label") declaration: a declaration list is
     prepared and presented to the user so that the data types collected by
     AdMob, Analytics, Crashlytics, RevenueCat and Supabase Auth are marked
     completely and CORRECTLY.
   - iOS Privacy Manifest (`PrivacyInfo.xcprivacy`): it exists in the project;
     the required reason APIs and data types used are defined. The SDKs'
     own manifests come with up-to-date versions; if there is a manifest
     warning during the build, no release is made until it is resolved.
   - Google Play Data Safety form: an answer set to be filled in according to
     the same SDK list is prepared and presented to the user.
   - The rule that these declarations must be updated when a new SDK is added
     stays in CLAUDE.md; the declarations are recorded in CLAUDE.md.
   - A wrong/incomplete declaration is grounds for rejection; a "no data
     collected" declaration is made only if that is actually true.
10. In-app review (in-app rating) is set up:
   - The Google Play In-App Review API and Apple SKStoreReviewController
     (the in_app_review package) are used; the user can rate within the app
     without being sent to the store.
   - It is requested at the RIGHT MOMENT: after the user has had a
     success/value moment (task completion, first successful use, etc.). It is
     NEVER requested after an ad, after an error, or on first launch.
   - Policy is followed: no reward is given in exchange for a rating, no
     "give 5 stars" prompting is done, and filtering before the system dialog
     (screening out negatives with "did you like it?") is not done because it
     violates Apple's rules.
   - The request frequency is limited (the OS already imposes a quota); the
     event after which it is requested is recorded in CLAUDE.md.
11. The monetization model is chosen at kickoff (Section 17.8): free with
   ads, freemium (subscription, with ads for free users), subscription
   only, one-time purchase, paid app or none. Only the chosen parts are
   built: without ads there is no AdMob, ATT prompt or ad placement plan;
   without purchases there is no RevenueCat or paywall. The privacy
   declarations follow what is really used (Section 8.9).
12. Audience: the default is a general audience, not directed at children;
   the approval round says so explicitly, because it has legal effect. If
   the idea points to children, it is asked at kickoff. If they are part of
   the audience, Google Play's Families policy (only
   Families-certified ad SDKs, no personalized ads) and, in Apple's Kids
   category, guideline 1.3 (no third-party ads, analytics only within
   Apple's limits, a parental gate before links and purchases) shape the
   plan before any SDK is added; the analytics setup of Section 14 is
   adjusted to those limits and the trade-off is written to
   `docs/DECISIONS.md`.
13. AI features (only if the app has them):
   - The model is called only from the backend; its key never reaches the
     app. There are limits per user, a daily cost ceiling with an alert and
     a switch that turns the feature off without a release.
   - Before personal data goes to a third-party model, the app says what is
     sent to whom and gets explicit permission (Apple 5.1.2(i)); refusing
     leaves the rest of the app usable. The privacy policy and the store
     declarations name the provider.
   - People are told that they are talking to an AI or looking at its
     output (EU AI Act, Article 50), and they can report an answer inside
     the app (Google Play). Output passes a safety filter.
   - Model output is untrusted input: it is checked against a schema, never
     executed and never allowed to change data or permissions by itself.
14. User-generated content (posts, comments, profiles, chat, AI images that
   others see): filtering, reporting with a timely answer, blocking users
   and a published contact address (Apple 1.2); terms accepted before the
   first post and ongoing moderation (Google Play). The admin panel gets a
   moderation queue. Without all of these the feature is not shipped.
15. Store forms beyond privacy: Claude fills them in from what the code
   really does, and the user approves the declarations once, in the setup
   batch (Section 16.7):
   - Age rating (Apple) and content rating (Play), EU trader status, the
     Play "App content" forms (ads, sign-in details, target audience,
     health, financial features, permissions) and accessibility labels.
     Current list and deadlines: `docs/STORE_FACTS.md`.
   - Review access that works: with Google/Apple-only sign-in, reviewers
     get a test account or a server-checked, expiring review code. It is
     described in the review notes; undocumented features are forbidden
     (Apple 2.1(a), 2.5.19).
   - Where the law requires an age check, the app uses the stores' own age
     signals (Declared Age Range, Play Age Signals), not a birth date form.

## 9. Push Notification Rules (MANDATORY)

1. Push notifications are set up through FCM and MUST work correctly; the
   setup is tested end to end on both platforms (Android + iOS/APNs):
   receiving a notification is verified in all three scenarios: app in the
   foreground, in the background, and completely closed.
2. The notification permission is requested at the right time:
   - The POST_NOTIFICATIONS runtime permission is used for Android 13+, and
     the system permission for iOS.
   - The permission is NOT asked on first launch; it is requested after the
     user has seen value in the app, with a short pre-permission prompt screen
     explaining the benefit of the permission. This approach increases the
     opt-in rate.
   - If the permission is denied, the app works normally; a way to re-enable
     it from settings is shown, and the user is never pressured.
3. FCM token management: the token is obtained, its refresh is listened to,
   and it is stored in Supabase mapped to the user (the `device_tokens` table:
   user_id, token, platform, updated_at). The token of a user who signs out is
   deactivated; invalid tokens are cleaned up.
4. Navigating to the RELEVANT SCREEN when a push notification is tapped is
   MANDATORY:
   - Every notification payload carries routing data
     (e.g. `route` + `id` fields) and the relevant screen is opened with the
     go_router deep link infrastructure.
   - It works correctly in all three states: app open, in the background, and
     closed (initial message check). Push notification work is not considered
     "done" until these three scenarios are tested separately.
   - If the target screen requires auth, the flow does not break: after
     sign-in it continues to the targeted screen.
5. The push notification strategy is planned to INCREASE RETENTION:
   - A push notification plan is prepared according to the app's features and
     presented to the user: transactional push notifications (message
     received, order updated), re-engagement (win-back: a user who has not
     opened the app for X days), personalized reminders and value-driven
     content push notifications.
   - A frequency cap is set (no spamming); notification fatigue leads to
     permission revocation. Quiet hours and the user's time zone are taken
     into account.
   - Push notification texts are prepared in ALL supported languages (the i18n
     rule also applies to push notifications).
6. Sending push notifications from the admin panel uses this infrastructure:
   single/bulk sending, target screen (route) selection, per-language text
   entry and scheduling are supported. Sending is done through an Edge
   Function (FCM HTTP v1); its service account never leaks to the client.
7. The push notification structure (payload schema, route list, the
   device_tokens table, the sending flow) is recorded in CLAUDE.md.
## 10. SEO Rules — Web (MANDATORY)

1. The website and landing page are built in FULL COMPLIANCE with SEO rules.
   This is a mandatory rule; content, code and design are shaped by it.
2. Rendering: the landing page and content pages are produced as STATIC HTML
   (hand-written HTML, SSG or prerender). A SPA landing page that renders
   its content only in the browser with JavaScript is FORBIDDEN; all text,
   headings and links are present in the first HTML response.
3. Technical SEO:
   - Every page has a unique `<title>` (≤60 characters, main keyword first)
     and a meta description (≤155 characters, with a call to action).
   - A single `h1` and a correct heading hierarchy, semantic HTML (header,
     main, nav, footer, article), meaningful `alt` texts and descriptive
     image file names are used.
   - A single canonical address: HTTPS is mandatory. www/non-www and the
     trailing `/` are redirected to a single form with a 301 (`.htaccess`),
     and every page has a `canonical`.
   - `sitemap.xml` contains all pages and language versions with `lastmod`.
     `robots.txt` contains the sitemap line; CSS/JS is not blocked.
   - The admin panel and staging are NEVER indexed: `noindex`
     (`X-Robots-Tag` header + meta) and robots `Disallow` are applied.
   - The custom 404 page returns with a real 404 status code (no soft 404).
     URLs are clean and lowercase; internal linking is planned.
4. Content is written keyword-focused. Before the page content is prepared,
   the target keywords are determined and presented to the user: a
   keyword → page mapping per language, with search intent and rationale.
   Keywords are consistent with the ASO keywords (Section 11.1). Search
   volume is never made up; estimates are labelled as estimates.
5. Mobile compatibility (responsive) is mandatory; design is mobile-first.
6. Multi-language: each language lives at its own URL (`/tr/`, `/en/`). Every
   page includes the `hreflang` alternates + `x-default` and the correct
   `<html lang>`. No automatic redirect based on IP or browser language is
   done; a visible language selector is provided. Texts are localization,
   not translation: each language is written with its own keywords.
7. Performance (Core Web Vitals, mobile, 75th percentile):
   - Targets: LCP ≤ 2.5 s · INP ≤ 200 ms · CLS ≤ 0.1. Lighthouse mobile
     score ≥ 90 in Performance, Accessibility, Best Practices and SEO.
   - Images are used in WebP/AVIF format with `width`/`height` specified.
     The LCP image gets `fetchpriority="high"` and is not lazy-loaded; other
     images are loaded with `loading="lazy"`.
   - Fonts are loaded with `font-display: swap` and preload. Non-critical
     JS is deferred. gzip/brotli compression and cache headers are defined
     in `.htaccess`.
   - Lighthouse is measured on every web deploy and the result is written
     to docs/SEO.md; work is not considered done until a score below the
     target is fixed.
8. Structured data (JSON-LD): Organization, WebSite,
   MobileApplication/SoftwareApplication (name, operating system, category,
   price, store links) and BreadcrumbList are used. `aggregateRating` is
   added only with a real and verifiable rating. Because Google has largely
   restricted FAQ/HowTo rich results, expectations are not based on them.
   The schema is validated with the Rich Results Test.
9. Sharing and branding: Open Graph (a 1200×630 image for each language) and
   `twitter:card=summary_large_image` are added. A favicon set, a web
   manifest and `theme-color` are present.
10. Bridge to the app: the iOS Smart App Banner
   (`<meta name="apple-itunes-app" content="app-id=…">`) and the official,
   language-appropriate App Store / Google Play badges are used. Badge links
   carry campaign parameters (Apple `pt`/`ct`, Play `referrer` + UTM).
   Deep link files are served with the correct content-type (Section 6.2).
11. Search Console + Bing Webmaster Tools are set up: the domain is verified
   (preferably via DNS TXT) and the sitemap is submitted. Claude does the
   verification itself — the DNS record through the DNS provider's API or
   MCP, the consoles in Chrome MCP (Section 16.7) — and opens a Needs
   Center entry only for what it cannot reach. After launch, coverage and error reports are checked.
12. Web analytics and cookies: a cookieless analytics tool (Plausible,
   Umami, etc.) or GA4 + Consent Mode v2 is used. If there are non-essential
   cookies, a KVKK/GDPR-compliant cookie banner is added; "Reject" and
   "Accept" have equal visibility.
13. Content quality: content is real, original and useful (E-E-A-T); privacy
   policy, terms of use, account deletion and contact pages are present. The
   same language and promises as the in-app and store texts are used.
14. SEO decisions (keyword mapping, page structure, Lighthouse results,
   Search Console notes) are written to `docs/SEO.md`.
15. AI answers in search use the same index and ranking as normal results.
   No special files or markup are added for them (no `llms.txt`); clear,
   original pages that answer a question directly are what counts. Search
   crawlers of AI services are not blocked unless the user wants that.

## 11. ASO Rules — Mobile (MANDATORY)

1. Keyword research is performed and presented to the user as a proposal; it
   is applied after approval.
   - Scope: EVERY targeted store country and EVERY language.
   - Competitor analysis: the name, subtitle, description language,
     rating/review count and screenshot messages of the top 10 competitors
     are extracted.
   - Sources: store search suggestions (autocomplete), competitor metadata,
     Apple Ads popularity score if available, and Google Trends.
   - The output is written to `docs/ASO.md` as a table: keyword | store/language |
     relevance | estimated popularity | competition | placement (name /
     subtitle / keywords / short description / long description).
   - Search volume is NEVER made up; every estimate is marked as an "estimate".
2. Metadata limits and writing rules:
   | Field | App Store | Google Play |
   |---|---|---|
   | Name / title | 30 | 30 |
   | Subtitle / short description | 30 | 80 |
   | Keywords | 100 (Apple only) | — |
   | Promotional text | 170 (updatable without a new version) | — |
   | Description | 4000 | 4000 |
   | What's new | 4000 | 500 |
   - Apple keywords field: words are separated by commas with no spaces.
     Words in the name and subtitle are not repeated, and singular/plural
     duplicates are not used. "app", the category name, and competitor or
     brand names are not written. On Apple, the description does not affect
     search ranking; it is written for conversion.
   - On Google Play the long description is included in search: the main
     keywords appear several times in natural sentences; no keyword
     stuffing.
   - Policy (Play metadata policy, Apple 2.3.7): emoji in the title, icon and
     developer name, ALL CAPS unless it is a brand, performance/promotional
     phrases such as "best" ("en iyi"), "#1", "free" ("ücretsiz"), "discount"
     ("indirim"), "new" ("yeni"), and irrelevant keywords are not used.
   - Limits and format are validated automatically before every release
     (`fastlane check_metadata`, Section 12.2). If a limit is exceeded, the
     release stops.
3. Store images — PERFECT, modern and marketing-focused:
   - Story: the first 3 images convey the app's core value (those are the
     ones shown in search results). Each image carries a single benefit; the
     headline is a 2-5 word, benefit-focused sentence that includes that
     language's keywords, and an optional short sub-line may be added.
   - Design: the same colors and typography as the app theme are used. There
     is a modern device frame, generous whitespace, a legible large headline
     and a consistent composition; the series flows as a whole like a story.
   - Content rules: ads are NOT visible (the ad layer is off in demo mode).
     Realistic but made-up demo data with no personal data is used. The
     status bar is clean (09:41, full battery, no notifications). The image
     shows the REAL usage of the app (Apple 2.3.3) and contains no
     misleading content.
   - Sizes: iPhone 1206×2622 (the size App Store Connect requires) and
     1320×2868 (large phones), both from the same raw screens; if iPad is
     supported, 13" 2064×2752; iPhone Duo (1398×2034 and 2007×2853) as soon
     as it is required. Play phone 1080×1920; at least 4, at most 8 images.
     If tablet is supported, 7" and 10" sets are added. Play feature graphic
     1024×500, icon 512×512. Images are flattened JPEG/PNG without an alpha
     channel. Current requirements: `docs/STORE_FACTS.md`.
   - Production is fully AUTOMATED and repeatable for every language:
     1) Raw screens are captured with `integration_test` in DEMO_MODE, for
        each language and device (`tool/store_screenshots/capture.sh`).
     2) Using an HTML/CSS template, the device frame + localized headline
        are added and the images are rendered at store sizes with headless
        Chrome (`node tool/store_screenshots/render.mjs`).
     3) Outputs are written to the folders that fastlane uploads
        (`fastlane/screenshots/<ios-locale>/`,
        `fastlane/metadata/android/<locale>/images/`).
     The template and scripts are in the skill's `assets/store-screenshots/`
     folder.
   - Optional: a 15-30 second app preview video (Apple) and a promo video
     (Play YouTube link).
4. Language and localization: in a global project the base language is ENGLISH.
   For EVERY language the app supports, the store texts, keywords,
   screenshot headlines and the app UI shown in the images are prepared IN
   THAT LANGUAGE.
   - This is localization, not translation: the words actually searched for
     in each language are researched separately (Section 11.1).
   - The list of supported languages is the single source (Fastfile
     `LOCALES`, the same as the ARB files). A language cannot be missing in
     the store.
   - In some storefronts Apple indexes the metadata of more than one
     language (Apple's current "storefronts and languages" table). The
     additional language indexed by the target storefront is used as an
     extra keyword field, with relevant and meaningful content.
5. Conversion optimization: Apple Product Page Optimization (icon/image A/B
   testing), Custom Product Pages (can also be shown in search by assigning
   keywords) and In-App Events are used. On Play, store listing experiments
   and country/campaign-based custom store listings are used. The first
   experiment plan after launch is ready in `docs/ASO.md`.
6. Quality signals affect ranking:
   - Stay below the Play Android vitals thresholds (user-perceived crash
     rate < 1.09%, ANR rate < 0.47%); monitored with Crashlytics
     (Section 14).
   - Ratings are requested at the right moment (Section 8.10). Templates for
     replying to reviews are prepared in every language.
7. Category and links: primary/secondary categories are chosen with a
   rationale and Play tags are defined. The support, marketing and privacy
   URLs point to the real pages on the landing page; copyright information
   is entered.
8. Measurement and iteration:
   - Sources: App Store Connect Analytics (impressions, product page views,
     conversion rate, traffic source) and Play Console store listing
     acquisition reports; sources are separated with campaign links.
   - ASO is reviewed at every release or monthly. A change log (what
     changed, before/after metrics) is kept in `docs/ASO.md`.
9. ASO decisions (app name, keywords, texts, image messages, experiments) are
   written to `docs/ASO.md` and referenced from CLAUDE.md.

## 12. Release and Deploy Automation (MANDATORY)

1. A fully automated, ONE-COMMAND release automation is set up (Fastlane +
   `release.sh`). The version code increments automatically; the version
   name is incremented via a parameter (patch/minor/major).
   - `./release.sh mobile <android|ios|all> internal` — TEST distribution:
     * Android: the AAB is uploaded to the **internal testing** track, and
       the same build is promoted to the **closed testing** (`alpha`) track.
       A tester list named "testers" is defined in closed testing.
     * iOS: the build is uploaded to TestFlight. Internal testers (App Store
       Connect users) receive the build automatically. In addition, an
       EXTERNAL TestFlight group named "testers" is created automatically if
       it does not exist (public link enabled), the emails in
       `fastlane/testers.txt` are added to the group, the build is
       distributed to the group and submitted for Beta App Review. The
       contact information required for this is in
       `fastlane/beta_review_info.json`.
   - `./release.sh mobile <android|ios|all> promote` — RELEASING THE SAME
     TESTED BUILD (the recommended path: "build once, promote"). There is no
     rebuild and no version bump:
     * Android: the build in closed testing is promoted to production
       (staged rollout via `PLAY_ROLLOUT`).
     * iOS: the build in TestFlight is submitted for App Store review with
       the metadata and images.
     * The GitHub Release is switched from pre-release to "latest".
   - `./release.sh mobile <android|ios|all> production` — DIRECT RELEASE
     (only for emergency fixes; the test stage is skipped):
     * Android: uploaded to the production track as a staged rollout via
       `PLAY_ROLLOUT` (default 20%).
     * iOS: uploaded to the App Store with metadata + images, passes
       precheck and is submitted for review. After approval, release is done
       manually (`automatic_release: false`).
   - One-time store steps (Claude does them in Chrome MCP as part of the
     setup batch of Section 16.7):
     * The app is created in Play Console and the FIRST AAB is uploaded
       manually; the API does not work until the app has received a release
       on Play at least once. The file is usually too large for Claude's
       browser, so this one drag is the user's (`play-first-upload`). If the app has never been published (draft
       app), the script creates the release as "draft" and reports this.
     * The "testers" email list is created in Play for internal and closed
       testing.
     * For new personal Play developer accounts, before moving to
       production, at least 12 testers must test continuously for 14 days in
       closed testing. This period is included in the plan.
   - Test links (Play opt-in link, TestFlight public link) are shown in the
     release output and written to `docs/RELEASE.md`.
2. Store texts and images are managed with the fastlane structure and
   MUST be prepared in ALL languages the app supports (Fastfile `LOCALES`):
   - iOS — `fastlane/metadata/ios/<locale>/`: `name`, `subtitle`,
     `keywords`, `promotional_text`, `description`, `privacy_url`,
     `support_url`, `marketing_url`. In the root directory: `copyright`,
     `primary_category`, `secondary_category`. Images are under
     `fastlane/screenshots/<locale>/`.
   - Android — `fastlane/metadata/android/<locale>/`: `title`,
     `short_description`, `full_description`, `video` (optional),
     `changelogs/<versionCode>.txt`; under `images/`: `icon`,
     `featureGraphic` and `phoneScreenshots/`.
   - Before release, `fastlane check_metadata` validates, for EVERY language,
     the existence of files, character limits, keywords format, Play
     title/policy prohibitions and image counts. If anything is missing or
     wrong, the release does not start.
   - When a new language is added to the app, the metadata and images are
     also added for that language; store texts and app languages never
     diverge.
   - Metadata and images are sent through fastlane; text/images are not
     edited manually in the store panels.
3. The update (new version) process is also managed entirely by the fastlane
   script: version bump → build → changelog/what's new text → upload is a
   single flow.
4. A changelog is MANDATORY: each app keeps a `CHANGELOG.md` in Keep a
   Changelog format at its own root (`apps/mobile/`, `apps/panel/`,
   `apps/web/`); each app carries its own version number.
   - Each version is written under a `## [x.y.z] - YYYY-MM-DD` heading with
     Added / Changed / Fixed / Removed groups.
   - During development, changes accumulate in the `[Unreleased]` section;
     at release time the script converts this section into the version number.
   - The source of the "what's new" text is CHANGELOG.md. The flow:
     * The supported languages are defined in ONE place, the `LOCALES` table
       in the Fastfile (canonical language → Android/iOS locale code); it is
       exactly the same as the app languages (ARB). The first language is
       the default language.
     * BEFORE the release, Claude translates the `[Unreleased]` content into
       plain, user-facing language, writes the
       `fastlane/release_notes/<version>/<language>.txt` file for each
       language and commits it. If the default language's file is missing,
       the script generates it automatically from the CHANGELOG section; if
       the file of any other language is MISSING, the release stops without
       changing anything.
     * The Play Store "what's new" limit is 500 characters; a file exceeding
       it stops the release.
     * On Android, the notes are written and uploaded as
       `metadata/android/<locale>/changelogs/<versionCode>.txt`; on the iOS
       App Store each locale's `release_notes` is sent, and on TestFlight the
       default language is sent as "What to Test".
   - After every release, CHANGELOG.md is COMMITTED in its updated form and
     the app's annotated tag is created (`mobile/v1.2.0` — Section 15.6).
   - If the release script fails, it leaves no trace: if nothing was
     uploaded to any store, pubspec.yaml and CHANGELOG.md revert to their
     previous state. If one platform was uploaded and the other failed, the
     version is committed and the failed platform is retried with the SAME
     version via `./release.sh mobile <platform> <track> none`.
5. The release files stay on this computer, in the paths below, and are
   git-ignored: whoever can read them can publish the app.
   - Google Play service account JSON → `fastlane/keys/`
   - Apple App Store Connect API key (.p8) + key id + issuer id →
     `fastlane/keys/`
   - Android keystore → `android/keys/`, its passwords →
     `android/key.properties`
   - The repo holds only an ENCRYPTED copy, `secrets/release-files.enc`.
     Claude makes it with `node hub/secret.mjs backup` after every change of
     these files and commits it. Only the recovery key opens it. The user
     keeps that key in a password manager and proves the copy once
     (`keystore-backup` entry); Claude never sees it. On a new computer
     `node hub/secret.mjs restore` puts the files back.
   What these files are and how to renew them is explained in
   `fastlane/keys/README.md`. The path structure is recorded in CLAUDE.md.
   - iOS signing: in the Xcode project (Runner target), "Automatically
     manage signing" is enabled and the Team is selected; the release
     manages certificates/profiles itself using the App Store Connect API
     key with `-allowProvisioningUpdates`. The Apple Developer Team ID
     comes from the `store-accounts` entry (Section 12.8).
   - Fastlane is pinned with a `Gemfile` (`bundle exec fastlane`);
     `Gemfile` and `Gemfile.lock` are committed.
6. Web auto deploy is MANDATORY and VERSIONED (GitHub Actions):
   - Push / PR to main → `ci.yml`: only the changed app (path filter) is
     linted + tested + built. This step does NOT deploy; main is always kept
     in a releasable state.
   - Release = tag: `./release.sh web` / `./release.sh panel` runs lint,
     tests and a build locally, updates the version (`package.json`) and the CHANGELOG,
     creates the `web/vX.Y.Z` / `panel/vX.Y.Z` tag and pushes it. The
     `deploy-<app>-*.yml` workflow that catches the tag builds + deploys and
     attaches a `dist.zip` backup to the GitHub Release.
   - When each phase/feature that includes a web change is completed, Claude
     runs the relevant release command itself; deploy is not waited on
     manually.
   - ROLLBACK: the workflow is run via "Run workflow" in Actions with an old
     tag, redeploying that version; the code is not reverted.
   - Hostinger target: build → upload over SSH with a deploy key. Claude
     makes the key pair; only the public half goes to the hosting account,
     so nobody handles a password. A plan without SSH uses FTPS instead, and
     this is written to docs/DECISIONS.md. If a SPA
     (admin panel / React site) goes to Hostinger, an `.htaccess` rewrite
     file is included in the build output for client-side routing
     (template: `htaccess-spa.template` → `apps/<app>/public/.htaccess`).
   - Firebase Hosting target: build → Firebase Hosting `live` channel. The
     GitHub secret is created by `firebase init hosting:github` itself.
   - Other app/target pairs (e.g. the web app on Firebase Hosting,
     Cloudflare Pages, the user's own server): the closest template is
     copied and adapted (`deploy-web-firebase.yml` from
     `deploy-panel-firebase.yml`), keeping the tag trigger, the rollback
     input and the dist.zip backup.
   - When the workflow is set up, it is verified on the first deploy and the
     process is recorded in `docs/CICD.md`.
7. The release process (commands, tracks, versioning scheme, changelog flow,
   web CI/CD) is documented step by step in CLAUDE.md; a new session must be
   able to cut a release on its own.
8. STORE ACCOUNT SAFETY (MANDATORY) — no release is made on the wrong account:
   - The accounts to release from are finalized up front. Through the
     `store-accounts` entry in the Needs Center, the following are obtained:
     the Play Console developer name + developer account ID (in the
     `/developers/<ID>/` part of the Console URL) and the Apple team name +
     Team ID. These are written to `docs/RELEASE.md`. NO store operation
     (app creation, upload, metadata, test group) is performed until this
     entry is recorded.
   - With Chrome MCP connected, Claude fills this entry itself (Section
     16.7): it reads the Play developer ID and name and the Apple team name
     and Team ID from the signed-in consoles, shows them in the chat and
     asks the user to confirm that these are the accounts to publish from,
     also when only one is visible. The entry is processed only after the
     user's yes.
   - SEVERAL ACCOUNTS: ALWAYS ASK. One person often has rights in several
     accounts (their own, their company's, a customer's). As soon as more
     than one Google sign-in (`/u/0`, `/u/1`…), Play developer account or
     Apple team is visible, Claude does NOTHING in the console and asks: all
     accounts with name, ID, the person's role and the apps already in them,
     and "Which one does this app belong to?" This question
     is asked in every mode, also with "no questions" and "you decide". It is
     a question of its own, never hidden in "approve all", and has no
     recommended answer. Claude never concludes the account from the e-mail
     address, the order, the last one used or the app's name.
   - The answer is kept by a tool, not by memory: `scripts/accounts.mjs`
     writes `docs/accounts.json`. `seen` for every visible account, `choose`
     with the user's own words, then `check play <page address>` or `check
     apple <Team ID>` before EVERY action that changes something in a
     console, and once more right before what cannot be undone: creating the
     app record, the first upload, submitting, publishing. "STOP" means stop.
     If the right account is not signed in, all store work becomes a Needs
     Center entry while the other work continues.
   - Keys belong to one account as well: the Play service account is invited
     only in the chosen developer account, and its e-mail and the Apple
     issuer ID are recorded with `set`. `release.sh` compares them, the
     Fastfile's and Xcode's Team ID with the record before every upload and
     promotion, and stops on a difference or without a confirmed account.
   - The same holds outside the stores: when Firebase, Google Cloud, AdMob,
     RevenueCat, Supabase, Cloudflare or GitHub show several accounts,
     organizations or teams, they go into the same question (one line per
     service) and the same record.
   - The automation verifies too: `fastlane verify_accounts` checks that the
     `APP_IDENTIFIER` app exists in the account the API keys are bound to.
     If the app does not exist (keys of the wrong account), the release
     STOPS. `release.sh` runs this check before every release.
   - Claude does not create store accounts, enter passwords, or switch
     accounts/teams. The user performs logins themselves; an account change
     happens only on the user's explicit instruction.

## 13. Database Performance and Storage Rules (MANDATORY)

1. DB structures and all services to be written MUST be performant; the most
   performant SQL is written and modern Postgres approaches are used.
2. Schema design: correct data types (uuid, timestamptz, jsonb used where
   appropriate), a normalized structure, foreign keys and necessary
   constraints. Indexes (partial/composite if needed) for frequently queried
   columns are planned from the start.
3. Query rules:
   - N+1 queries are NEVER written; related data is fetched in a single query
     with a join/nested select.
   - Only the needed columns are selected instead of `SELECT *`.
   - Pagination is mandatory in lists (for large lists, keyset/cursor
     pagination is preferred over offset).
   - Bulk operations are done as batch/bulk rather than one by one.
4. For complex read scenarios, views/materialized views are used; for
   multi-step business rules, Postgres functions/RPC are used; logic is kept
   close to the database rather than the client. Counter-like values are
   managed with a trigger/denormalized column rather than COUNT on every
   request.
5. RLS policies are also written with performance in mind (expensive
   subqueries inside policies are avoided; helper functions + indexes are
   used where needed).
6. Critical queries are checked with EXPLAIN; if a slow query is detected,
   the index/query is improved and a note is recorded in CLAUDE.md.
7. If real-time (socket) functionality is needed, Supabase Realtime is used
   and the mode appropriate to the scenario is chosen:
   - Postgres Changes: cases where data written to the DB must appear on
     screen instantly (chat message, order status, notification list) — no
     extra structure is needed because persistence is in the DB.
   - Broadcast: low-latency messages between clients that are not written to
     the DB (typing... indicator, live cursor).
   - Presence: online user / room tracking.
   Free tier limits are observed (200 concurrent connections, 2M messages/month);
   unnecessary channel subscriptions are not opened, and the channel is
   closed when the screen closes. RLS is designed so that it also applies to
   realtime channels. The channel structure and which screen listens to what
   is recorded in CLAUDE.md.
   WebRTC / scenarios requiring ultra-low latency (voice-video calls,
   real-time multiplayer games) are outside the scope of Supabase Realtime;
   if such a need arises, the user is consulted before coding.
8. Storage (R2) usage: access to files is provided via presigned URLs;
   buckets are not made public. Images are optimized before upload
   (resizing/compression, WebP if suitable). File paths are kept in the
   `{entity}/{id}/{file}` layout and the structure is recorded in CLAUDE.md.
   R2 access keys are managed as secrets; signing via the API is done in an
   Edge Function, and the key is NEVER sent to the client.
9. Supabase Cloud free plan pause prevention (not needed for self-hosted
   Supabase or other backends): if the project receives no requests
   for 7 days, it is paused by Supabase. To prevent this, a scheduled (cron,
   once a day) keep-alive workflow is set up in GitHub Actions; it sends a
   simple select request to a lightweight table. The Supabase URL and the
   publishable key are given to the workflow through GitHub, not written in
   the file. Only HTTP 200 counts as success: a wrong key or a missing table
   also gets an answer, but the project would still fall asleep. When the
   workflow is set up, its first run is verified and it is recorded in
   CLAUDE.md.
10. Edge Function security:
   - Every function performs an auth check (JWT verification); anonymous
     access is opened only deliberately and its rationale is written to
     CLAUDE.md.
   - Input validation is mandatory: the incoming body is validated against a
     schema (zod or equivalent); unvalidated input does not reach the DB/R2.
   - Rate limiting is added to functions open to abuse (presigned URL
     generation, notification sending, account deletion) (a per-user request
     limit; with a simple counter table or a token bucket).
   - Presigned URLs are generated short-lived (minutes) and signed together
     with a file size and content-type restriction.
   - The secret key (service role) lives ONLY in the Edge Function
     environment; it NEVER leaks to the client, logs or error messages.
11. BACKEND VARIANTS: this document is written for Supabase (Section 1).
   With another backend, each Supabase term is read as its equivalent
   below and the goals stay the same: authorization at the data layer,
   schema and rules as code, no privileged key in the client, backups,
   rate limits.
   - Supabase Cloud: a region close to the users (e.g. Frankfurt for
     Turkey and the EU), the keep-alive of Section 13.9 on the free plan,
     custom SMTP before launch if any email is sent (the built-in sender is
     heavily rate-limited), and the backup level of the plan told to the
     user.
   - Self-hosted Supabase (the user's own server, e.g. Coolify or Docker):
     `API_EXTERNAL_URL`, `SITE_URL` and the redirect URLs set to the public
     HTTPS domain (otherwise auth links point to an internal address);
     custom SMTP; Postgres and pooler ports never published (Docker
     bypasses host firewalls such as UFW — use a provider firewall with
     only 22/80/443 open); strong generated secrets kept outside the repo;
     nightly off-site `pg_dump` + Storage backups with a tested restore and
     a failure alert; unused services (analytics, vector, pooler) turned
     off on small servers; no keep-alive. Server access comes through a
     Needs Center entry (SSH host and user, key-based) — never a password
     in chat.
   - Firebase backend: RLS → Firestore Security Rules tested with the
     emulator in CI; migrations → rules and indexes as code under
     `firebase/`, deployed by CI; Edge Functions → Cloud Functions (Blaze
     plan, with a budget alert); `app_config` → Remote Config;
     `device_tokens` → a Firestore collection; App Check on; admin panel →
     Firebase Auth with admin custom claims. The Postgres-specific items of
     this section do not apply; the query, index and pagination goals do.
   - No backend: data stays on the device (drift/sqflite, encrypted when
     sensitive); no accounts, no account deletion flow and no admin panel;
     force update and remote settings via Firebase Remote Config; push via
     FCM topics or local notifications; RevenueCat works without an own
     backend (anonymous IDs + restore purchases).
   - The user's own API: the user names the stack and gives access through
     the Needs Center; Claude writes an OpenAPI contract first and
     generates the clients from it; the same security goals apply.
12. ENVIRONMENTS: development and tests never touch production data.
   - The local stack (`supabase start` with seed data, or the Firebase
     emulators) is the development and test backend; production is its own
     project. A third one (staging or a branch) is added only when several
     people or a risky migration need it.
   - The app gets its public settings from a file: debug builds use the
     local backend, release builds take `apps/mobile/env/prod.json`
     (`--dart-define-from-file`). It is committed, so it never holds a
     secret (Section 1).
   - Production changes only through migrations that ran locally and in CI.
     A migration works together with the app version already in the store:
     first add, and remove only when nobody uses the old version.
   - Backups: the plan's backup level is checked. Without daily backups, a
     nightly dump goes to another provider, and one restore is really tried
     before launch; a restore is right only when row counts AND access
     policies match.
13. SUPABASE KEYS: the app and the panel get only the publishable key
   (`sb_publishable_…`, in the `apikey` header); the secret key
   (`sb_secret_…`) stays on the server. "Anon key" and "service role" in
   this document mean these two. New projects do not use the old JWT keys,
   which are being retired (`docs/STORE_FACTS.md`). Access rules are tested,
   not assumed (Section 19.5), and `supabase db lint` and the security
   advisors show no open item before a release.
14. FAST QUERIES, IN EVERY DATABASE. The rules are the same whether it is
   Postgres, MySQL, SQLite on the device, Firestore or MongoDB:
   - Every query a screen runs has an index that fits its filter AND its
     order. Foreign keys get an index too (only InnoDB makes it by itself).
     An index nobody uses is removed; each one slows writing down.
   - Only the needed columns, always a limit, the next page after the last
     row seen (keyset or cursor) and never `OFFSET` or `skip`: skipped rows
     are read, and in Firestore paid for.
   - One request per screen part, not one per row: join, `IN`, batch,
     `include`/`$lookup`, bulk insert. Totals are kept while writing or come
     from the database's own count, not from loading the rows.
   - Access rules run once per query, not once per row: `(select
     auth.uid())` in Postgres policies, an index on the column they compare,
     and the same filter in the query itself. Firestore rules read as few
     other documents as possible (at most 10 per query).
   - Values always go in as parameters. It is safer, and the plan is reused.
   - Many short-lived callers (functions, serverless) connect through a
     pooler. Transactions are short and never wait for a network call.
     Statements have a time limit. Big changes to a live table do not lock it
     (`create index concurrently`, small batches).
   - PROOF, not opinion: the plan is looked at with a full table (20,000
     rows), because over 10 rows everything is fast. At most 10 rows are read
     for each row returned.
     Postgres and Supabase: `query_plan_test.sql.template`, plus `supabase db
     advisors` in CI on Supabase. MySQL and MariaDB: `EXPLAIN ANALYZE` or
     `ANALYZE`. SQLite (drift, sqflite): `EXPLAIN QUERY PLAN` shows `SEARCH`,
     not `SCAN`. Firestore: Query Explain with `analyze`. MongoDB:
     `explain("executionStats")` without `COLLSCAN`. Each such query has one
     test in the project's own test suite.
   - `scripts/check-performance.mjs` finds missing foreign key indexes in the
     migrations, slow policies, `select *`, `OFFSET` and requests in loops,
     whatever the client library. After launch the slowest queries are read
     once a month (`pg_stat_statements`, the slow query log, the provider's
     query insights).

## 14. Monitoring — Crash and Analytics (MANDATORY)

1. Firebase Crashlytics and Firebase Analytics MUST be installed — this is not
   optional. Setup is done in the project's FIRST phases (not left to the
   last phase) and it is VERIFIED on both platforms (Android + iOS) by
   sending a test crash and a test event to the console. Setup is not
   considered "done" until verified.
   Claude sets it up itself, whatever backend was chosen: the Firebase
   project is created with the Firebase CLI (part of the setup batch of
   Section 16.7), the apps are registered and configured with
   `flutterfire configure`, release builds use `--obfuscate
   --split-debug-info` with Crashlytics symbol upload (the Fastfile does
   it), and iOS dSYMs are uploaded. Obfuscation renames classes, so event
   and screen names are constants, never `runtimeType`. Only signing in (`firebase login`) is the user's. The base
   infrastructure phase is not complete without it.
2. Crashlytics coverage is COMPLETE: ALL uncaught errors (Flutter framework
   errors, async/zone errors, platform/native errors) are reported to
   Crashlytics. Errors caught with try-catch but important are also logged
   as non-fatal; errors are not silently swallowed. Breadcrumbs/custom logs
   are added to critical flows (auth, purchase, notification, sync) so that
   it can be seen how execution got there at crash time.
3. Crash reports are linked to the user id (Supabase user id) so that it can
   be seen which user was affected during debugging. Sensitive data (email,
   name, token) is NEVER written to crash logs.
4. Analytics events are planned to be COMPREHENSIVE and COMPLETE — the goal:
   to have information about EVERYTHING that happens in the app. No user
   behavior in the app that could inform a product decision goes untracked.
   Mandatory scope:
   - Screens: every screen view (`screen_view` + screen name) and the time
     spent on the screen.
   - Lifecycle: first open (`first_open`), session start, onboarding steps
     (`onboarding_step` + step number, `onboarding_completed`,
     `onboarding_skipped`).
   - Auth: login start/success/failure (with a provider parameter:
     google/apple), logout, account deletion.
   - Core features: the use of EVERY core feature of the app is tracked with
     a separate event (the events are planned when the feature is planned).
   - Revenue funnel: paywall view (with its source: which screen it came
     from), plan selection, `purchase_started`, `purchase_completed`,
     `purchase_failed` (with an error code), `purchase_restored`,
     subscription cancellation signals.
   - Ads: load/impression/click/error events for every format,
     `ad_rewarded_earned`, ad dismissal behaviors.
   - Notifications: permission request/granted/denied, notification tap
     (with a route parameter).
   - Errors/friction: empty result screens, failed searches, form validation
     errors — the places where the user gets stuck must be visible.
5. Event naming standard: snake_case, a consistent verb structure
   (`x_started` / `x_completed` / `x_failed`), parameters also snake_case.
   Firebase limits are respected (event name ≤40 characters, ≤25 parameters
   per event); if data would be lost because of the limits, the design is
   changed.
6. The event list and its parameters are kept as a table in CLAUDE.md and are
   ALWAYS up to date; when a new feature is added, its events are added in
   the same task — a feature without events is not merged. Claude marks the
   critical conversion events (the purchase funnel) as key events in
   Firebase itself (Chrome MCP, Section 16.7); otherwise the user is
   reminded through a Needs Center entry.
7. User properties are also set: subscription status (free/premium), app
   language, whether onboarding is completed, notification permission status
   — so that every analysis can be done with these breakdowns.
8. Debug/development traffic does not pollute analytics: in debug builds,
   analytics collection is kept off or goes to DebugView; it is not mixed
   with real data.
9. This data is used for ad placement, paywall and onboarding optimization;
   conversion must be trackable in important funnels (paywall view →
   purchase, onboarding start → completion).
10. Growth experiments: onboarding and paywall changes are tested, not
   guessed. UI and onboarding variants run with Firebase Remote Config +
   A/B Testing, prices and offers with RevenueCat Experiments; one change
   at a time, judged by the funnel events of Section 14.4 and by D1/D7/D30
   retention. Experiments and results are written to `docs/ANALYTICS.md`.
11. ANALYTICS CONSENT: "track everything" (Section 14.4) starts only after
   the person may be tracked. In the EEA, the UK, Switzerland, Turkey and
   every other market whose law asks for it, usage analytics needs a yes
   first, with or without ads:
   - Collection is off in the build (`firebase_analytics_collection_enabled`
     = false in the Android manifest, `FIREBASE_ANALYTICS_COLLECTION_ENABLED`
     = NO in Info.plist) and is turned on in code after the yes, or at once
     where no consent is needed.
   - With ads, the UMP form (Section 8.3) comes first and its answer is
     passed on with `setConsent`. Without ads, the app shows its own short
     screen in onboarding: what is measured and why, "Accept" and "Decline"
     equally visible, nothing pre-selected.
   - The answer is stored with its date and text version, can be changed in
     Settings at any time, and a "no" costs the person no feature.
   - Before the yes no event, user property or user id is sent. Crash
     reports without a user id may run from the start if the privacy policy
     says so; the user id (Section 14.3) follows the consent.
   - The markets and the wording are a legal decision: Claude proposes, the
     user approves them in the approval round.

## 15. Testing, Git, Repo and Versioning Rules (MANDATORY)

1. Unit tests are written for the use cases in the domain layer and for
   critical business rules. Base structures are designed to be testable. How
   the cases are chosen, edge and negative ones first: Section 19.
2. Commits follow the Conventional Commits format and are written in
   English. The scope is the app or area that changed: `feat(mobile): …`,
   `fix(panel): …`, `feat(web): …`, `feat(supabase): …` (migration),
   `docs: …`, `chore(release): …`, `ci: …`. A feature that affects more
   than one app is split into separate per-app commits. This keeps each
   app's history and release diff cleanly readable.
3. When EVERY task/feature is completed, a commit that summarizes the work
   accurately and clearly MUST be made. The commit message states clearly
   what the work does (e.g. `feat(mobile): add Google and Apple sign-in flow`).
   Meaningful units of work are committed separately; no giant
   "whole project" commit is made. Unrelated changes are not put in the
   same commit.
4. Repo structure — ONE repo, a separate version per app:
   ```
   <project>/
   ├── apps/mobile/          Flutter (pubspec version, fastlane/, CHANGELOG.md)
   ├── apps/panel/           React + Vite (package.json version, CHANGELOG.md)
   ├── apps/web/             Landing/site (package.json version, CHANGELOG.md)
   ├── packages/             shared TS packages (e.g. supabase-types)
   ├── supabase/             SHARED schema: migrations/, functions/
   ├── hub/ docs/ PLAN.md TODO.md CLAUDE.md
   ├── scripts/release/      release and release-diff scripts
   ├── .github/workflows/    ci.yml + deploy-<app>-*.yml + keepalive
   ├── release.sh            single release entry point
   ├── package.json + pnpm-workspace.yaml   (pnpm workspace: panel + web + packages)
   └── .gitignore .gitattributes
   ```
   - The skeleton is set up from the skill's `assets/repo/` folder. Only
     the apps the user asked for are created; for example, if there is no
     web app, `apps/web` and its workflow are not added.
   - The Node side uses a pnpm workspace. The TS types generated from
     Supabase are kept in one place, `packages/supabase-types`, and shared
     by the panel and the web app.
5. Versioning (SemVer):
   - The mobile version is read from `apps/mobile/pubspec.yaml`
     (`x.y.z+build`); the panel and web versions are read from their own
     `package.json` files. Versions are independent of each other.
   - Breaking change → major, new feature → minor, fix → patch.
   - Only `release.sh` changes the version number; it is never edited by
     hand.
6. TAGS (MANDATORY): every release is an annotated tag —
   `mobile/vX.Y.Z`, `panel/vX.Y.Z`, `web/vX.Y.Z`.
   - Only `release.sh` creates the tag, and only after the store upload or
     build has succeeded. The tag message is that version's CHANGELOG
     section (`git show mobile/v1.2.0`).
   - The tag is pushed to GitHub together with main in a SINGLE ATOMIC push
     (`git push --atomic origin main <tag>`).
   - Tags are IMMUTABLE: they are never deleted, moved, or force-pushed. A
     faulty release is corrected with a new patch release.
7. BACKUP — every tag is a GitHub Release:
   - Mobile: `release.sh` attaches the AAB/IPA uploaded in that release.
     Test releases are marked as pre-release; they are made "latest" after
     `promote`.
   - Web/panel: the deploy workflow attaches `dist.zip`.
   - This way, EVERY published release has both its source (the tag) and
     its binary (the release asset) stored on GitHub.
   - The release files (keystore, store keys) are backed up encrypted in
     the repo; the recovery key is outside it, with the user (Section 12.5).
8. Diff between releases:
   - `./release.sh changes <app>`: the commits, file summary, and CHANGELOG
     notes between the last two releases.
   - `./release.sh changes <app> <old-tag> <new-tag>`: a specific range. If
     `HEAD` is given, what has been done since the last release is shown.
   - The mobile and panel diffs also include changes to the shared
     `supabase/` folder.
   - The commands are documented in `docs/RELEASE.md`.
9. Branch strategy — trunk-based:
   - `main` is always releasable. Claude works in small, meaningful
     commits. Risky or long-running work is done on a short-lived
     `feat/<topic>` branch and merged into main after CI passes.
   - There is no force-push to main. A release is cut only from a clean
     main and from a HEAD that contains origin/main; the script enforces
     this.
   - Branch protection for main on GitHub (no force-push/deletion, CI
     required) is recommended. Claude sets it with `gh api` as part of the
     setup batch (Section 16.7); GitHub offers it for private repos only
     on paid plans, so on a free plan this is written to
     `docs/DECISIONS.md` instead.
10. The GitHub repo is created at kickoff, as the first item of the setup
   batch: `gh repo create <name> --private --source . --push`. Claude
   installs `gh` if it is missing; signing in is the user's. Until the repo is
   connected, tags accumulate locally; once connected, they are pushed with
   `git push --atomic origin main --tags`.

## 16. CLAUDE.md and Documentation Rules (MANDATORY)

1. CLAUDE.md is an INDEX and ROUTING file, NOT an encyclopedia. Claude Code
   reads this file in full in every session; a bloated CLAUDE.md burns the
   context of every session, slows it down, and degrades quality. Therefore:
   - CLAUDE.md MUST NEVER exceed 400 lines. This limit is absolute, like
     the 300-line file rule; if exceeded, the content is split into
     `docs/`.
   - CLAUDE.md contains only the following: the session start procedure,
     the project summary (one screen), the tool status table, a 10-15 line
     SUMMARY of the rules + a reference to `docs/RULES.md`, and "details are
     in this file" pointers for each topic.
   - EVERYTHING that carries detail goes into a separate .md file and is
     pointed to from CLAUDE.md BY REFERENCE. If a section exceeds 20 lines,
     it does not stay in CLAUDE.md; it is moved to its own file.
2. All of the rules (this document) are written to `docs/RULES.md` and are
   ALWAYS kept up to date; CLAUDE.md references it with the directive "read
   docs/RULES.md for all rules — it is MANDATORY".
3. Standard documentation structure (each is created when needed and
   referenced from CLAUDE.md):
   - `docs/RULES.md` — all of the rules
   - `docs/ARCHITECTURE.md` — layers, folder structure, base structures,
     list of shared components
   - `docs/DB_SCHEMA.md` — the DB schema, as complete as a DUMP: tables,
     columns, types, relationships, indexes, RLS policies. Updated every
     time the schema changes. Migrations are versioned as SQL under
     `supabase/migrations/`.
   - `docs/AUTH.md`, `docs/PUSH.md`, `docs/MONETIZATION.md` (ads +
     RevenueCat), `docs/ANALYTICS.md` (event table), `docs/RELEASE.md`
     (release process + key paths), `docs/CICD.md`, `docs/ADMIN_PANEL.md`,
     `docs/DECISIONS.md` (decision log: date — decision — rationale),
     `docs/ASO.md` (name/id decision, keyword tables, copy, visual
     messages, experiments, ASO log), `docs/SEO.md` (keyword-to-page
     mapping, Lighthouse results, Search Console notes), `docs/OPS.md`
     (post-launch operations setup and autonomy level, Section 18),
     `docs/PRODUCT.md` (kickoff answers: idea, audience, v1 scope, stack
     choices), `docs/design/` (design brief and approved design links,
     Section 3.6), `docs/TESTING.md` (test levels and the edge/negative
     catalog, Section 19), `docs/STORE_FACTS.md` (dated store requirements),
     `docs/SECURITY.md` (threats, the list of keys with their end dates —
     never their values, Section 20)
   - If needed, a new file is opened for a new topic; its reference is
     added to CLAUDE.md. Core rule: information lives in ONE place and is
     pointed to by reference from elsewhere — the same information is not
     copied into two files.
   - These files are also subject to the 300-line rule; if exceeded, they
     are split into sub-files (e.g. `docs/db/tables-users.md`,
     `docs/db/rls.md`) and the parent file becomes an index.
   - THE ONLY EXCEPTION: `docs/RULES.md`. It is an EXACT copy of the rules
     document in the skill; it is not split, shortened, or reorganized (so
     that, being a copy, it does not fall out of sync with the skill). It
     is not read in full every time; the section relevant to the task at
     hand is found by its "Section N" heading and read.
4. A newly opened session must read CLAUDE.md and know which information is
   in which file; however, it opens only the docs needed for that session's
   work (not all of them). Every important piece of information learned is
   added to the relevant docs file; CLAUDE.md is touched only when the
   routing changes.
   INTERPRETATION RULE: Wherever the phrase "is recorded in CLAUDE.md"
   appears in this document, it means "is written to the relevant docs/
   file and pointed to by reference from CLAUDE.md". No item is to be
   interpreted as writing the detail into CLAUDE.md itself.
5. The to-do file (TODO.md) is MANDATORY:
   - `TODO.md` is kept in the repo root; EVERY task that will be done
     later, postponed, left half-done, or deliberately deferred is written
     here IN DETAIL: what the task is, why it was postponed, which
     files/sections it concerns, its dependencies if any, and its priority
     level (high/medium/low).
   - Entries are written clearly enough that a session with no context can
     read them and understand the task (the same logic as the phase
     definition rule — see Section 17.3).
   - At the start of EVERY new session, TODO.md is READ along with
     CLAUDE.md, and the user is briefly reminded of the pending work (in
     priority order). No new work is started without giving this reminder.
   - When a task is completed it is DELETED from TODO.md (the deletion is
     done in the same commit that completes the task); completed work never
     accumulates in the file.
   - If a new gap is noticed during a task (e.g. "the tablet layout of this
     screen was not done"), it is added to TODO.md immediately; it is not
     kept in mind.
   - CLAUDE.md contains an explicit reference section to TODO.md (with the
     directive "read TODO.md for pending work"), so even a session that
     does not know about the file reaches it through CLAUDE.md.
6. The PROJECT HUB (`hub/`) is MANDATORY — a local, live web interface for
   the plan and for what is expected from the user. Setup and usage details
   are in `hub/README.md`; it is read before the relevant work is done.
   - Setup: the skill's `assets/project-hub/` folder (except examples/) is
     copied into the project as `hub/`, and `hub/config.json` is written.
     It has no dependencies: `node hub/server.mjs --open`. Claude starts
     the server in the background itself and gives the link to the user.
   - PLAN SCREEN: Reads PLAN.md and the docs/plan/phase-XX files live (no
     separate copy is kept). Phase statuses, criteria progress, parallel
     groups, remaining time, and phase details are visible to the user from
     here. For this reason PLAN.md and the phase files follow the format in
     `hub/README.md`, and the done criteria in the phase file are checked
     off AS THE WORK PROGRESSES.
   - NEEDS CENTER: every external need of the project is a
     `hub/needs/<id>.json` entry. It belongs to CLAUDE unless it names a
     reason why only the user can do it (`onlyUser`, Section 16.7). The
     user sees only the entries with a reason, fills in the form and
     submits it; the work does not stop meanwhile.
   - Each entry guides the user as if they had no context at all: what is
     needed, why it is needed, which phase(s) and tasks it is holding up,
     prerequisites, STEP BY STEP where to find it (menu path + direct
     link), values to copy, pitfalls, and form fields with format
     validation. The writing quality rules are in `hub/README.md` and are
     MANDATORY.
   - UPFRONT: when the plan is approved, all foreseeable external needs are
     listed. Claude starts on its own ones at once. The user's steps go into
     as few entries as possible, one per reason and linked to the phases via
     the `phases` field: all sign-ins together, all contracts together. So
     the user is done in one sitting before the first phase needs them.
   - Every time an entry for the user is added, it is announced EXPLICITLY
     in the work output as a single line in the format: "Added to Needs Center:
     <title> — <link>". It is never added silently.
   - AT EVERY PHASE TRANSITION (and at the start of every session) `node
     hub/server.mjs --status` is run. Claude's own open entries are done;
     submitted ones are processed with the flow in `hub/README.md`: put in
     place without being shown (Section 16.8), proven with a real call, the
     entry marked `processed` (or `rejected` with a correction reason), the
     inbox cleaned, the blocked work completed RETROACTIVELY, and the
     related TODO.md entry closed.
   - Security: values are written only under `hub/inbox/` (which has its
     own .gitignore so it never enters the repo) and are deleted after
     processing. Claude never opens that folder. Entry files, commits, logs, and chat output contain NO
     values. The server is reachable only from 127.0.0.1, with a session
     token.
   - Blocked work is also tracked in TODO.md and references the entry id
     ("hub: play-service-account"); the two sides point to each other.
   - CLAUDE.md contains an explicit reference to the Project Hub; in the
     session-start reminder, pending entries are summarized with links as
     "here is what's needed from you".
7. CLAUDE DOES IT. Every external step is Claude's, with a CLI (gh,
   firebase, flutterfire, supabase, gcloud, xcrun, fastlane with an API
   key), then a connected MCP, then Chrome MCP in the user's signed-in
   browser. The user gets a step only for a reason from the `onlyUser` list
   in `hub/SECRETS.md`; `hub/server.mjs --status` rejects anything else.
   - Without asking: read-only and local work — reading IDs and settings
     from consoles (after the account check of Section 12.8), installing
     tools, generating keys and passwords locally straight into files, and
     CLI calls that change nothing outside the project.
   - THE SETUP BATCH — one yes for the whole project. While planning,
     Claude collects everything that creates or changes something in the
     user's accounts into ONE numbered list and shows it in the approval
     round: projects, apps and resources (Firebase, Play Console, App Store
     Connect, AdMob, RevenueCat, Supabase, DNS, GitHub), access keys (each
     named, with its rights), key files to download (each with its source),
     console forms. After the yes Claude does all of it without asking
     again. The list and the date go to `docs/DECISIONS.md`; if consent is
     needed again in a later session, the open rest of the list is confirmed
     in one message. A step that turns up later joins the next list; it is
     never asked alone. Terms and
     declarations stand in the same list with their text and are accepted
     only after an explicit yes to them.
   - APPROVAL IS NOT A HAND-OVER. "It needs the user's approval", "it is a
     secret", "it is shown only once" or "only the account owner can create
     it" are NOT reasons to give the work to the user. Claude gets the yes
     in the batch and then creates the key itself, in the user's signed-in
     session.
   - Only the user: signing in, passwords, 2FA and passkeys; opening
     accounts; payments and prices; identity, tax, bank and business
     verification; contracts and legal declarations; CAPTCHAs; typing or
     uploading a secret into a third-party web form; physical devices; facts
     only they know. If only a part is theirs, the entry holds that part and
     Claude does the rest: they open the account and pay, Claude creates the
     key. Files are ready and the right page is open, so it takes a few
     clicks.
   - Before an entry says "no access", at least two ways were tried, and
     `why` names them.
   - Entries Claude completes itself are marked `processedBy: "claude"`
     with a note of what was done (never a value), so the hub shows what was
     handled for the user and it can be redone by hand.
8. SECRETS WITHOUT SEEING THEM. Claude never asks the user for a key, a
   password or a token. It never prints, types, opens or screenshots one
   either. It moves every secret with `hub/secret.mjs`; the recipe for each
   service is in `hub/SECRETS.md`, read before the first key.
   - Best is no secret at all: a sign-in the tool already has, a public key,
     short-lived CI access. Second best: Claude generates it on this
     machine.
   - Otherwise it goes from the CLI, the download or the console's own Copy
     button into `hub/inbox/` and from there to its target. The tool says
     only "saved, format ok". It refuses masked previews, wrong formats, the
     same value in two fields and targets that git would commit, and it hides
     the value in the output of the commands that use it.
   - A file that has to be downloaded (`.p8`, service account JSON, OAuth
     client, certificate) is downloaded by Claude too, only from the
     provider's own console and named in the setup batch. Claude waits until
     it is complete; the tool moves it out of the downloads folder.
   - Every key is used once to prove that it works. Then the inbox is
     cleaned.
   - `.claude/settings.json` (from the skeleton) blocks reading the inbox,
     `.env` and key files. Claude never loosens these rules and never widens
     its own permissions.
   - A value that became visible in the chat, a log or a commit counts as
     leaked: Claude says so at once, revokes it and makes a new one.

## 17. Way of Working (MANDATORY)

0. FIRST TASK — CLAUDE.md is created: The first task in a project session,
   before moving on to ANY other work (including asking questions), is
   writing all the rules in this document to docs/RULES.md, a SHORT
   index-style CLAUDE.md that references it (Section 16.1), an empty
   TODO.md, and setting up the Project Hub (hub/, Section 16.6). The order
   is mandatory:
   1) `git init -b main`; create docs/RULES.md + CLAUDE.md (index) +
      TODO.md + hub/; make the first commit; start the Project Hub server
      and give the link
   2) Run the kickoff interview (Sections 17.8–17.9): at most one short
      round; write the answers and the defaults to docs/PRODUCT.md and
      docs/DECISIONS.md and update CLAUDE.md
   3) Run the tool (MCP/CLI) check for the chosen stack — see Section
      17.0.1
   4) Set up the monorepo skeleton (Section 15.4 — `assets/repo/`): release
      scripts, workflows, settings and docs. No app is created yet, because
      `flutter create`, Firebase and the stores all need the approved
      package name
   5) Research, then ONE approval round: name and package name, ASO
      keywords, ad and push plans, SEO keywords (each only if relevant), the
      phase plan with its dependency graph, the decisions Claude made for
      the user and the setup batch (Sections 16.7, 17.8); with "no
      questions" also the store accounts and the Claude Design canvas
      (Section 17.7)
   6) Write the approved plan as the PLAN.md index + docs/plan/phase-XX
      files, each with its test matrix (Section 19); carry out the setup
      batch, starting with the private GitHub repo (Section 15.10); create
      the chosen apps with the approved name and package name; open entries
      only for what is really the user's (Sections 16.6–16.8); commit
      (Section 17.3.3)
   7) Start the work — with Claude Design, UI phases start only after the
      design approval (Section 3.6)
   This order guarantees that the rules persist even if the session is cut
   short early. Not a single line of project code is written before
   CLAUDE.md is created.
0.1. The tool (MCP/CLI) check is MANDATORY: once the stack is chosen,
   check whether the tools it needs are available and working:
   - Backend tools: Supabase MCP + Supabase CLI for Supabase (for
     self-hosted Supabase, the MCP through an SSH tunnel); the Firebase CLI
     for a Firebase backend.
   - Firebase CLI + FlutterFire CLI: ALWAYS — for Analytics, Crashlytics,
     FCM and (if selected) Hosting (`firebase --version`, `flutterfire
     --version` and the login state are checked).
   - Chrome MCP (browser automation): for the console work Claude does
     (Section 16.7), testing the admin panel and the website in a real
     browser, and verification in the AdMob/RevenueCat/store panels. In
     store consoles, the account is verified before every action, and if
     there are multiple accounts the user is asked (Section 12.8).
   - RevenueCat MCP: when monetization includes purchases — products,
     entitlements, offerings and experiments.
   - GitHub CLI (`gh`): the repo, Actions secrets and releases.
   - Dart and Flutter MCP server (`dart mcp-server`): running tests, hot
     reload, runtime errors and the widget tree while building screens.
   - Claude Design: the Artifact tool with the "Design" and "Design
     System" types, when that approach was chosen (Section 3.6).
   Claude installs missing command-line tools itself (Homebrew, npm, `dart
   pub global activate`). What only the user can do — signing in, connecting
   an MCP server — goes together into the one `console-sign-ins` entry, with
   a line on what each tool is for. The result is reported in one short
   table. Work that depends on a missing tool is not faked: the need is in
   the Needs Center, the blocked work in TODO.md, and work continues with
   everything else. The available tools and their status are recorded in
   CLAUDE.md; later sessions read them from there, and if a tool is still
   missing at session start, the user is reminded again.
1. Uncertainty is resolved, not handed over. If something is unclear, Claude
   goes down the ladder of Section 17.13 and decides (Section 17.12).
   Questions are asked only in the kickoff round and the approval round
   (Sections 17.8–17.9), at the gates of Section 17.7 and, if the user
   chose it, at phase transitions.
2. Work inside the approved plan needs no further approval. Large new work
   that the user asks for later gets one short plan and one approval,
   including its own setup batch; then it runs to the end.
3. Phasing rule: If you have divided the project into phases, you write
   EACH PHASE in considerable detail — because the phases will be
   implemented by subagents, and a subagent does not know the context in
   your head. Each phase definition includes:
   - The phase's purpose and scope (what will be done, what will NOT be
     done)
   - Files to be created/changed and the folder structure
   - Base structures, components, and packages to be used
   - Related DB tables / APIs / channel structures
   - Rules to follow (with references to the relevant sections of this
     document: 300-line limit, i18n, theme, back button, etc.)
   - The test matrix: happy, edge and negative cases with their tests,
     written before the code (Section 19)
   - The phase's "done" criteria
   - Dependencies from previous phases and what is handed over to the next
     phase
3.1. CROSS-CUTTING CONCERNS are written into the phase definition
   CONCRETELY — giving only a section reference is INSUFFICIENT. In every
   phase that includes screens/features, the following checklist is filled
   in item by item and its CONTENT is written out explicitly in the phase
   definition (if not applicable, state "none"; it is never silently
   skipped):
   - Analytics events: the event names to be added in this phase, their
     parameters, and on which actions they fire are written as a LIST (per
     the scope of Section 14).
   - Crashlytics: the breadcrumb/non-fatal points to be added to the
     critical flows of this phase.
   - i18n: the text keys to be added in this phase and which languages
     they will be added to.
   - Back button: the back behavior of every screen in this phase.
   - Loading / empty / error / offline: how these states will look for
     every screen in this phase.
   - Ads: whether the screens of this phase have ads; if so, the format,
     placement, and premium exemption.
   - Notifications: whether this phase produces/listens to notifications;
     the payload route and the tap target.
   - RLS/security: the policy impact for the tables this phase touches.
   - Keys and accounts: what this phase needs and who gets it, Claude (with
     the recipe) or the user (with the `onlyUser` reason).
   - Admin panel sync: whether this phase requires a management screen in
     the panel (Section 7.6).
   - CLAUDE.md/TODO.md update: which sections will be updated at the end of
     this phase.
   EXAMPLE — for a "Profile screen" phase, writing only "build the profile
   screen" is FORBIDDEN; it is written with this level of precision:
   "screen_view(screen_name=profile), profile_edit_started,
   profile_edit_completed, avatar_upload_started/
   completed/failed(error_code) events will be added; text keys
   profile_title, profile_edit_button... will be added to the en/tr ARBs;
   back button: warning dialog on unsaved changes; avatar upload via the R2
   presigned URL flow (Section 13.8); this screen has no ads; an avatar
   field will be added to the user detail in the panel."
3.2. When the main session reviews subagent output (Section 17.4), it also
   verifies this checklist: do the events/texts/behaviors defined in the
   phase actually exist in the code? Does every row of the test matrix have
   a test that ran and passed, edge and negative rows included? If something
   is missing, the phase is NOT COMPLETE; the next phase is not started until
   the missing items are completed.
3.3. PLAN.md is MANDATORY — the plan lives in a file, not in the chat:
   - After the phases are approved, the plan is written to the repo and
     committed. The plan does not remain a chat message; it is in the repo
     even if the session is cut off.
   - STRUCTURE: `PLAN.md` at the root is the INDEX file (≤200 lines); each
     phase's detailed definition (all the content in Section 17.3 and
     Section 17.3.1) lives in a SEPARATE file: `docs/plan/phase-01-<slug>.md`,
     `phase-02-...`. PLAN.md references each phase; phase details are not
     written into PLAN.md.
   - The PLAN.md index contains a table — phase no, name, status,
     dependencies, parallel group, start, end, duration, file link — and
     below it a statistics block (Section 17.3.4).
   - Statuses: `[ ]` pending, `[~]` in progress (with a note on which
     sub-part is being worked on), `[x]` completed (with date), `[cancelled]`
     with a reason. The done-criteria checkboxes in the phase file are
     checked off AS THE WORK PROGRESSES (the Project Hub shows progress
     live from these; for parallel phases each subagent marks only ITS OWN
     phase file, and only the main session updates PLAN.md). When a phase
     passes review and is completed (Section 17.3.2), the index row is set
     to `[x]` — unlike TODO.md, it is NOT DELETED; the plan remains whole
     as the roadmap and progress record. Format rules (columns, status
     markers, duration units) are in `hub/README.md`.
   - When a task is given to a subagent, the phase definition is supplied
     from the relevant `docs/plan/phase-XX` file — not summarized from the
     chat. This way the plan and the implementation never diverge.
3.4. Phase statistics are MANDATORY: Whenever a phase is completed,
   PLAN.md is updated and a SHORT statistics summary is given to the user:
   - This phase's duration (start → end; subagent working time and
     review/fix time separately).
   - Overall progress: completed / total phases and the percentage.
   - Estimated remaining time: a rough estimate for the remaining phases,
     calculated from the average duration of the completed phases and the
     estimated size of the remaining phases (parallel-running groups are
     taken into account).
   - The number of entries added to TODO.md / the Needs Center in this
     phase, and, if there are pending needs, a reminder with their link.
   - The tests of this phase in one line: how many happy, edge and negative
     cases, how many by hand, and the bugs they found.
   - The decisions Claude made on its own in this phase, one line each
     (details in docs/DECISIONS.md, Section 17.12).
   The summary does not exceed 5-8 lines plus one line per decision; the
   detail is kept in PLAN.md's
   statistics block. When the plan is approved, an initial duration
   estimate is written for each phase; the actual duration is added next
   to it so that estimate quality improves over time.
   - If the plan changes (a phase is added/split/scope changed), PLAN.md is
     updated and committed with the reason for the change; the old phase is
     not deleted, a "cancelled — reason" note is added.
   - At the start of EVERY session, the PLAN.md index is READ along with
     CLAUDE.md and TODO.md (not the phase files — only the file of the
     phase being worked on is opened); the user is given a summary of
     "these phases are done, the next one is this, estimated remaining
     time is this, these are the decisions I made since you last looked",
     and work resumes from where it left off. CLAUDE.md
     contains an explicit reference to PLAN.md.
   - Clarity of division of work: PLAN.md is the main roadmap; work that
     arises outside the plan or is postponed goes to TODO.md (Section 16.5);
     released versions are written to CHANGELOG.md (Section 12.4).
   A phase definition must be clear enough that a subagent reading it with
   no additional context can do the work completely and correctly.
4. Phases are executed with subagent workflows: each phase (or suitable
   sub-parts of a phase) is given to a subagent as a task. The main session
   does orchestration, code review, and the integrity check between
   phases; a phase is not considered complete until the subagent output has
   been reviewed for compliance with the rules (architecture, 300 lines,
   i18n, theme).
4.1. PARALLEL WORK IS MANDATORY. The longest chain of dependent phases
   decides when the app is finished, not the number of subagents, so the
   plan is built to keep that chain short:
   - Contracts first: the base phase is small and delivers what others build
     against: domain types and repository interfaces with fakes, the DB
     schema, design tokens, router and i18n skeleton. After it, screens,
     backend, admin panel and website start at the same time; screens run on
     the fakes until the real data layer is merged.
   - Small phases: one feature per phase, at most 2 hours of estimate on the
     longest chain. "The mobile app" or "all screens" is never one phase.
   - A phase depends only on what it really needs, not on "everything
     before". It starts the moment its own dependencies are merged; the
     group column is an overview, not a gate that waits for the slowest.
   - Nothing is saved for the end: store texts, legal pages, release setup,
     SEO, screenshots and the security review run next to the features, and
     every phase brings its own tests. The last phase holds only the
     journeys across features and the release.
   - What has a waiting time outside starts on day one: store account
     verification, Google's closed test for new personal accounts, domain,
     bank and tax forms.
   - Phases DO NOT COLLIDE: each runs in its own git worktree and branch and
     in its own folders. Shared files (router, DI, ARB, migrations) are
     named in the phase file and merged by the main session. Two subagents
     never change the same file.
   - A finished phase is merged at once: gates (Section 19.9), a review by a
     second subagent, merge, then the next phases start. The main session
     never waits for one phase while another one could start.
   - Subagents run only the tests of their own phase. Full builds, emulators
     and simulators are heavy: one at a time, by the main session, so the
     computer does not slow everybody down.
   - `node hub/server.mjs --status` prints which phases can start now, the
     longest chain and the phases to split. It is read before the approval
     round, where the user sees the chain and the expected time, and after
     every merge.
4.2. How the phases are started: in the background, all ready ones in the
   same message. With four or more open phases and the Workflow tool
   available, one workflow runs them: every phase is a step that begins as
   soon as its own dependencies are done, with its review as the next step.
   Steps that need the user, a store or a device stay in the main session.
   When the work stood still for more than 30 minutes (usage limit, computer
   asleep, a permission question), the reason goes into the PLAN.md
   statistics, so the cause can be fixed.
5. Models. The session in which the user gave the prompt is the conductor,
   with the model the user chose there: it plans, writes the contracts,
   merges, decides and reviews sign-in, payment and access rule code. The
   skill never changes that model. Subagents and workflow agents do the
   phases:
   - Their model is one setting: `CLAUDE_CODE_SUBAGENT_MODEL` in
     `.claude/settings.json`. The default is `sonnet`. It is always a family
     name (`sonnet`, `opus`, `haiku`, `fable`), never a version, so the
     newest version of that family is used.
   - The user can choose another one at any time ("subagents with opus");
     Claude changes the setting and says that it costs more or less. A model
     named in the user's own CLAUDE.md wins. The choice is shown under
     "Decided for you", not asked.
   - The same name is also passed as `model` in every Agent call and every
     workflow agent: a changed setting counts only from the next session,
     and some built-in agents ignore it.
   - Every brief names the rule sections to read first (the "Rules" line of
     the phase file). Design tokens, shared components and the first screen
     of the chosen direction stay in the main session.
6. Questions are asked AT THE START, and they are few: one short round for
   the decisions that are the user's (Section 17.8) and ONE approval round
   for everything else — plan, names, keywords, ad placement, the decisions
   Claude made and the setup batch. The work starts after the answers are
   recorded (docs/PRODUCT.md, docs/DECISIONS.md, referenced from CLAUDE.md).
7. Questions at phase transitions are off unless the user asks for them; the
   mode is written to CLAUDE.md and docs/DECISIONS.md:
   - "No questions" (the default, not asked, shown in the approval round):
     once the
     user approves the plan, Claude never asks again, so the plan is made
     complete from the start (Section 17.11). The note reads "No questions
     between phases: all questions are asked at the start, during
     planning". Everything that needs the user is pulled into the approval
     round, including the store accounts (Section 12.8) and, with Claude
     Design, the design approval (Section 3.6). Before the user leaves,
     Claude lists what only they can do, so nothing blocks later (signing
     in to the CLIs and consoles Claude will use, payments, verifications)
     and names the permission mode: in a mode with prompts the run stops at
     the first one. The user picks it (auto mode, or `/fewer-permission-prompts`
     for an allow list); Claude never changes it. The same list names what
     else makes a run stand still for hours: the computer must stay awake and
     plugged in, and "auto-continue when limits reset" should be on, so a
     usage limit ends in a pause and not in a stop.
     The plan then runs UNINTERRUPTED to the END; whatever comes up on the
     way is decided by Claude and reported (Section 17.12).
   - "Ask at phase transitions": when a phase or parallel group ends, after
     integration and review, Claude may ask about the preference decisions
     that came up (scope, UX, wording) in one batch with the question tool.
     Phases that depend on the answer wait; independent phases continue.
     Never mid-phase; subagents never ask the user.
   In both modes, if a serious unforeseen obstacle arises in a phase
   (situations that make progress impossible, such as an expired sign-in or
   a conflicting requirement), that task is not skipped or
   faked; the need is written to the Needs Center (Section 16.6), the task
   is linked in TODO.md, and work continues with tasks that do not require
   the tool/information. The user is asked only if the ENTIRE project is
   blocked, and the situation is explained with its reasoning. Two safety
   gates stay in both modes: no store work on an uncertain account
   (Section 12.8) and no UI code before the design approval with Claude
   Design (Section 3.6). In "no questions" mode both are settled in the
   approval round; if one still comes up, only the affected work waits, as
   a Needs Center entry, and the rest continues.
8. Kickoff decisions. Claude decides, the user corrects. A question is asked
   only if the decision is the user's, expensive to undo later AND not
   answered by the idea. Answers go to `docs/PRODUCT.md`, decisions to
   `docs/DECISIONS.md`, both referenced from CLAUDE.md:
   - Asked, in ONE round of at most four questions: the backend (Section
     13.11); monetization (Section 8.11); web presence and admin panel
     (Sections 6, 7.1); languages and target countries (Sections 2.5, 11.4).
   - A second round of at most four questions only when an answer opens
     something without a sensible default: the server for self-hosted
     Supabase, the stack of the user's own API, an idea for children, a
     regulated field such as health or money, an existing brand or design.
   - Everything else gets the default of this table and is NOT asked:

   | Decision | Default |
   |---|---|
   | Platforms | iOS + Android |
   | Admin panel sign-in | Google, limited to a list of admin e-mails (Section 5.4) |
   | Hosting of web and panel | Firebase Hosting, unless the user already has a host (Section 7.3) |
   | Backend region | closest to the main market (Section 13.11) |
   | Accounts | guest mode first, sign-in only for account features (Section 5.7) |
   | Screens | designed for phones, working on every size (Section 4.8) |
   | File storage | R2 if users store files, otherwise none (Section 13.8) |
   | Default language | English for a global app, the local language for one country (Section 2.5) |
   | Audience | general, not directed at children (Section 8.12) |
   | Push notifications | yes, if the app has something worth telling (Section 9.5) |
   | Brand, name, colors | Claude proposes, the user picks in the approval round (Section 8.4) |
   | Design approach | Claude Design if available, otherwise in code (Section 3.5) |
   | v1 scope | the smallest set that delivers the core value; the rest is listed as "later" |
   | Questions between phases | none (Section 17.7) |
   | Model of the subagents | the newest Sonnet; the main session keeps the user's model (Section 17.5) |
   | Post-launch operations | offered after the first production release (Section 18) |

   - Approval round, after Claude's research, in one message: app name and
     package name candidates with the uniqueness check (Sections 8.4,
     11.1); ASO keywords; the ad placement plan (only with ads — Section
     8.5); the push strategy (only with push — Section 9.5); SEO keywords
     (only with a website — Section 10.4); the phase plan (Section 17.3);
     "Decided for you": every default used, with its reason and what
     changing it later would cost; the setup batch (Section 16.7); the short
     list of what only the user can do; with "no questions" also the store
     accounts and the Claude Design canvas (Section 17.7). One question
     closes it: approve all, or approve with changes. Several store accounts
     are a second question next to it, answered by name (Section 12.8).
   - Never asked: what the user already said; the mandatory parts (Firebase
     Analytics + Crashlytics, i18n, tests, release automation); facts Claude
     can find out itself (free names, open domains, plan limits, account
     IDs); whether it should continue.
   ACCESS CREDENTIALS (passwords, API keys, tokens, key files) are NEVER
   REQUESTED, in the chat or in a form: Claude gets them itself without
   seeing them (Section 16.8).
9. Kickoff interview method:
   - Before asking, Claude extracts every answer the user's idea and
     messages already contain, and never asks those again. If they said "you
     decide", or nothing is left to ask, there is no round at all.
   - Questions use the structured question tool when it exists (Claude
     Code: AskUserQuestion): 2–4 options each, the best-practice option
     first and marked "(Recommended)", one line per option on what it means
     and costs. Without the tool, a numbered list with the recommended
     default. Free text is always possible.
   - Only what is relevant is asked. No website → no hosting, SEO or landing
     questions; no backend → no panel, region or account questions; no ads
     → no ad questions.
   - The recommended options and the defaults follow the rules of this
     document and current store policies, so a user who always picks
     "Recommended" still gets a complete, compliant project.
   - If a kickoff question gets no answer, Claude goes on with the
     recommended option, says so once and lists it under "Decided for you".
     This never applies to the approval round: without a clear yes nothing is
     created or changed in the user's accounts.
10. Conversation language: Claude talks to the user in the user's language
   in EVERY message — questions and the option labels of the question
   tool, plans, summaries, status reports, Needs Center entries and the
   hub — even when the skill files, tool output or subagent reports are in
   English. The language comes from the user's own words or the session's
   configured response language; if it is still unclear (e.g. the command
   was run without any text), Claude asks once, in both languages. It is
   written to CLAUDE.md ("Conversation language: …") so every later session
   keeps it, and it changes only when the user asks.
11. Every plan contains, whatever the answers: a base infrastructure phase
   with Firebase Analytics + Crashlytics verified on both platforms
   (Section 14.1), the i18n skeleton for all chosen languages, the theme
   from the design tokens, the router, error handling and force update
   (Section 4.4); the legal pages (Section 6.5); the privacy declarations
   and privacy manifest (Section 8.9); the analytics consent (Section
   14.11); account deletion when accounts exist
   (Section 5.5); store listings, screenshots and release automation for
   every language (Sections 11, 12); the store forms and a review access that
   works (Section 8.15); a filled test matrix in every phase with behavior
   (Section 19); the security phase before launch (Section 20); and, with Claude Design, the design
   phase and its approval gate (Section 3.6). A plan missing one of these
   is incomplete and is fixed before it is presented. Before presenting
   it, Claude walks through every phase and settles each decision the
   phase could raise: decided in the phase file with its reason
   ("Decisions already made"), or put into the approval round. A plan that
   would need questions later is not complete.
12. Decisions on the way (every mode): when something comes up that the
   plan did not settle, Claude decides itself instead of waiting:
   - How: the option that follows this rule set and the approved plan and
     design comes first; then official platform, store and library
     guidance; then the option that is easiest to undo and safest for user
     data and store review; then consistency with earlier entries in
     docs/DECISIONS.md; then the simplest option that meets the need.
   - Never alone: spending money, legal texts and privacy declarations,
     anything irreversible (deleting production or user data, publishing
     to production, changing the package name) and account or payment
     settings. Claude takes the free, reversible path, keeps working and
     opens a Needs Center entry for the user's later decision (not a chat
     question).
   - Reported: each decision is written at once to docs/DECISIONS.md
     (date, phase, decision, reason with its rule or source, alternatives,
     how to undo it). Every phase summary lists that phase's decisions in
     one line each (Section 17.3.4), the end-of-work report lists them
     all, and the next session starts with the decisions made since the
     user last looked.
13. ASK LAST. Before any question, any entry for the user and any "please do
   this" sentence, Claude goes down this ladder and stops at the first step
   that works:
   1) Is it already answered — in the user's messages, docs/PRODUCT.md,
      docs/DECISIONS.md, docs/RELEASE.md or the hub?
   2) Can it be looked up — in the code, with a CLI, an MCP, a console or
      the web?
   3) Can it be made — a key, a password, test data, a test account inside
      the project's own app?
   4) Can it be decided — with Section 17.12?
   5) Can it be fetched without seeing it — with `hub/SECRETS.md`?
   6) Can the work go on with a sandbox, a test key or a fake, and take the
      real value later?
   Only then it becomes an entry with an `onlyUser` reason, or a line in the
   next batch. In the chat Claude never writes "send me the key", "paste
   it here", "could you check", "should I continue" or "do you want me to
   …" about work the user has already approved.

## 18. Post-launch Operations (MANDATORY when enabled)

1. Scope and opt-in: after the first production release, an optional daily
   operations routine keeps the app healthy and growing: crashes, store
   vitals, analytics, reviews and ASO. Claude offers it once, after that
   release, or turns it on whenever the user asks. The choice and its autonomy level are written
   to `docs/OPS.md` and `ops/config.json`.
2. Autonomy levels (the user picks one; the default is `fix-to-testing`):
   - `observe`: collect data, add crash notes, write the report. No code
     changes, releases, store text changes or review replies.
   - `fix-to-testing` (default): also fixes data-proven problems and ships
     them ONLY to the test tracks (`./release.sh mobile all internal`).
     Promotion to production, ASO text changes and replies to 1-2 star
     reviews are prepared and listed for the user to approve.
   - `full-auto`: also promotes, edits ASO text and replies to every review,
     but only through the gates of Section 18.5. The hard limits of Section
     18.8 apply at every level.
3. Scheduling and safety:
   - The routine runs as a LOCAL scheduled task (e.g. Claude desktop
     scheduled tasks), because builds and releases need the local
     toolchain, simulators and keys. A cloud routine is allowed only for
     `observe`.
   - Configuration lives in `ops/config.json` (store, Firebase and analytics
     IDs, autonomy, thresholds, notification channel). The routine prompt
     (template: `DAILY_OPS.template.md`) holds decision logic only, no
     hard-coded IDs or paths.
   - A lock file (`ops/.lock`, with the start time) prevents overlapping
     runs; a lock older than 6 hours is treated as stale and reported.
   - If the working tree is not clean, another session may be working: only
     collect data and report; no code changes, commits or releases.
   - Shared devices are respected: an emulator or simulator started by
     another routine is never closed.
4. Data first:
   - Data collection is deterministic (scripts, CLI or MCP calls that output
     JSON); judgement comes after. Every claim in the report rests on a
     number and its source; generic advice is forbidden.
   - Sources: Crashlytics (fatal, non-fatal and ANR per platform and
     version), Google Play Android vitals (Play Developer Reporting API:
     user-perceived crash and ANR rates), App Store Connect diagnostics,
     analytics funnels (Section 14), both stores' reviews and ratings, ASO
     rankings.
   - Robot traffic is excluded: Apple review devices on review day, Play
     pre-launch and Test Lab devices, emulators. Human users are counted
     separately; below 30 humans no ratios or funnels are interpreted.
   - Daily metrics are appended to `ops/metrics.jsonl` (one JSON line per
     day) so trends stay comparable; the Project Hub Operations tab reads it.
5. Release gates (every level):
   - A release happens only for a user-affecting, data-proven fix or a
     measurable improvement; at most one release per day; never for
     cosmetic changes, refactors or docs.
   - Before shipping, code changes are reviewed adversarially by at least
     two independent subagents (correctness/regression, platform/i18n);
     `flutter analyze` and `flutter test` must pass, with a test that
     reproduces the bug.
   - Builds go to the test tracks first. Promotion to production requires a
     soak period (default 24 h, set in `ops/config.json`) with no new crash
     cluster in that build.
   - Production is staged: Play starts at `PLAY_ROLLOUT` (default 20%) and
     is widened with `./release.sh rollout 0.5`, then `1`; iOS uses the
     7-day phased release.
   - Automatic stop: if the new version's crash-free users fall below the
     SLO of Section 18.6 or a regression appears, run `./release.sh halt`
     at once, report it, and fix forward.
6. Crash handling (the most important step):
   - SLO: crash-free users ≥ 99.5% per platform; Play user-perceived crash
     rate < 1.09% and ANR rate < 0.47% (Section 11.6).
   - Regressions (a closed issue back in a new version) come first.
   - Every issue looked at gets one note per day in Crashlytics ("Reviewed
     <date> (daily ops): <root cause> → <action>"); existing notes are
     listed first to avoid duplicates.
   - Human-affecting crashes are fixed the same day within the autonomy
     level. When the fix is live, the issue gets a "resolved in <version>,
     commit <hash>" note and is closed.
7. Reviews:
   - Replies are written in the review's language: short, calm and
     thankful. They never promise unreleased work, never ask for personal
     data and never argue. A review is answered once.
   - A reported bug is reproduced and, if real, fixed through the flow of
     Section 18.6.
   - Replies to 1-2 star reviews are published automatically only at
     `full-auto`; otherwise they are drafted and listed for the user.
   - Every sent reply is recorded in the report.
8. Hard limits (never automated at any level; listed for the user instead):
   - prices, subscriptions and in-app products; store account, payment, tax
     and user or permission settings;
   - privacy declarations (Play Data safety, App Privacy), and therefore any
     change that collects a new data type;
   - signing keys, certificates and keystores; toolchain upgrades pinned by
     CI; `git push --force`; removing features; entering credentials.
9. ASO experiments (Section 11):
   - One field and one language group per week, so the effect is measurable.
   - The baseline is the 7-day average before the change and the result is
     the 7-day average after it; both go to the experiment log in
     `docs/ASO.md`.
   - Screenshot and icon tests use Apple Product Page Optimization and Play
     store listing experiments instead of direct swaps.
10. Weekly review (Mondays): 28 days of data, this week vs last week, at
   most five actions (why = which number, measured by = which event, which
   file), last week's actions checked, missing logging listed, ASO trend and
   a competitor scan; written to `docs/ops/weekly-YYYY-MM-DD.md`.
11. Reporting:
   - Daily report `docs/ops/daily/YYYY-MM-DD.md` with fixed sections:
     Summary, Numbers (last 7 days vs previous 7), Crashes, Reviews, ASO,
     Development, Release, Needs from the user, Tomorrow.
   - A three-line summary is sent as a notification (desktop or phone push,
     or a connected Slack channel) so the owner sees it without opening
     files.
   - Anything only the user can do becomes a Needs Center record (Section
     16.6), not just a line in the report.
   - On days without a release, nothing that triggers a store build is
     pushed (use `[ci skip]` where CI builds the mobile app).
12. Cost: quiet days (no new crash, review or release) finish with a single
   agent. Multi-agent work is used only for root-cause analysis, code review
   and the weekly review, and the report says which mode was used.

## 19. Test Cases: Edge and Negative (MANDATORY)

1. Tests are designed BEFORE the code. Every phase that adds behavior has a
   TEST MATRIX in its phase file (`PHASE.template.md`): one row per case
   with its type, the situation, the expected result and the test that
   proves it.
   - Happy: the normal way through.
   - Edge: valid but extreme — empty, first, last, the limit and one more,
     slow, twice, at midnight, in the longest language, on the smallest
     screen.
   - Negative: what must NOT work, or what goes wrong — invalid input, no
     permission, another user's data, a lost connection, a cancelled or
     refunded purchase.
   A feature tested only on the happy path is not done.
2. How many: every input, every state change and every "never" of this
   document that the phase touches has at least one edge and one negative
   row, and together they outnumber the happy rows. A phase without
   behavior (texts, store listing) writes "none — reason" instead.
3. Where the cases come from: the catalog in `docs/TESTING.md` (from
   `TESTING.template.md`) is walked through area by area while the phase is
   planned. Techniques: equivalence classes, boundary values (0, 1, max,
   max + 1), decision tables, legal and illegal state changes, error
   guessing from this project's own bugs, crash reports and reviews.
4. A negative test proves the whole outcome, not only "it did not crash":
   the right message in the user's language, nothing written, charged or
   sent, a way out that works (retry, back), and the `x_failed` event with
   its error code (Section 14.5).
5. Always tested, in every project that has the part:
   - Access rules: for every table with user data, another user and a
     signed-out client can neither read nor change a row
     (`rls_test.sql.template`). A blocked read, update or delete raises NO
     error, it touches 0 rows, so the test also checks that the row is
     unchanged. On Firebase the same with the rules emulator.
   - Edge Functions: no token 401, another user's id 403, a bad body 400, a
     huge body 413, too many calls 429, the same call twice; and nothing is
     written.
   - Purchases: cancelled, pending, declined, refunded, expired, restored
     with nothing to restore, the app killed in the middle.
   - Network: offline, no answer, 500, broken JSON, the connection lost
     after the server saved.
   - Session: expired, revoked, a second user on the same phone, account
     deletion that fails halfway.
   - Force update: equal, one below, one above, and 1.9.0 against 1.10.0.
   - Push and deep links: missing fields, a deleted target, someone else's
     target, signed out, in all three app states (Section 9.4).
   - Admin panel: a normal user calling its API directly.
   - Updating over the previous store version with real old data.
6. Levels: unit tests for rules and limits, widget tests for every screen
   state, journeys (`integration_test`) only for the few flows that must
   never break, pgTAP and `deno test` for the backend. What needs a real
   device is a `manual:` row with its reason; the result is written into
   the phase file.
7. A test must be able to fail. For every critical negative test the guard
   is removed once, the test is seen turning red, and the guard is put
   back. A test is never skipped, weakened or deleted to get a green run; a
   flaky one is fixed, not repeated until it passes.
8. Every bug starts with a test that reproduces it, and the bug's class
   becomes a row in `docs/TESTING.md`, so the next feature is checked for it
   too.
9. Gates: `node hub/server.mjs --status` fails when a finished phase has no
   edge or no negative case, an unticked done criterion, or a case whose test
   is missing, empty, skipped or not in the named file. CI runs all tests on
   every push. `release.sh` runs the architecture check, analyze, the tests
   and the coverage check first and builds nothing when one fails; a web app
   without tests is not released. There is no switch to skip this.
10. The phase summary names the numbers (Section 17.3.4), and a found bug is
   good news: it is reported with its test, not hidden.
11. Coverage shows what no test touches; it does not prove that tests are
   good. `scripts/check-coverage.mjs` asks for at least 90 % of the lines in
   `domain/`, 80 % in `data/` and 60 % in `presentation/`, and lists files
   that no test loads. The numbers may be raised, never lowered to pass. A
   test without a real expectation, written only for the number, is not
   allowed. The legal-only site needs a small test too: every page exists,
   every link works, no placeholder is left.

## 20. Security Baseline (MANDATORY)

1. Before launch there is one security phase. Claude goes through this
   section and the OWASP mobile checklist (MASVS), writes threats, findings
   and decisions to `docs/SECURITY.md` and fixes what is open. Later every
   feature that touches sign-in, money, files or another user's data gets
   the same look while it is planned.
2. On the device: session tokens and personal data are kept in the Keychain
   or Keystore (`flutter_secure_storage`; for Supabase as the session
   storage), never in plain preferences, logs, analytics, crash reports or
   notifications. Backups exclude them. Only HTTPS; no exceptions in the
   network security config or App Transport Security.
3. The server never trusts the client: prices, roles, premium and limits
   are decided on the server. Every table has access rules, and functions
   with elevated rights fix their `search_path` and check the caller.
   Expensive or abusable calls have rate limits and, where it fits, App
   Check (Play Integrity, App Attest; Section 20.10).
4. Dependencies: lock files are committed and CI installs exactly them. A
   new package is checked first (maintained, publisher, licence,
   permissions, privacy manifest). GitHub Actions are
   pinned to a commit and get only the rights they need. Once a month
   updates and known vulnerabilities are checked and applied in one commit
   after the tests.
5. Keys: each has the smallest rights and one purpose; development and
   production have different ones. `docs/SECURITY.md` lists every key: what
   it is for, where it is, how it is renewed and when it ends (Sign in with
   Apple secret: 6 months), never its value. Whatever ends within 30 days is
   renewed before it breaks something.
6. People's rights: data export and deletion work and are tested, consent
   is stored with its date and version, and data that is no longer needed is
   deleted on a schedule (GDPR, KVKK). The privacy policy names every
   service that receives data.
7. If something leaks: revoke first, then investigate. The user is told
   immediately with what happened, what was revoked and whether users must
   be informed.
8. The yardstick is the current OWASP standard for each part (versions in
   `docs/STORE_FACTS.md`): the mobile app MASVS with its test guide, the API,
   panel and website ASVS level 2 and the Top 10. The security phase goes
   through them point by point and records each as met, fixed or not
   applicable with the reason. Apps with health, money or other sensitive
   data use the stricter mobile profile (MAS-L2).
9. SIGN-IN: passkeys and the platforms' sign-in come before passwords; where
   the provider offers passkeys only as a preview, they are an extra way in,
   not the only one. Projects without Supabase or Firebase use a maintained
   auth library or service, never self-written login code. OAuth only as
   authorization code with PKCE. Access tokens are short-lived (at most 1 h),
   refresh tokens rotate and a reused one ends the session; new projects sign
   tokens with an asymmetric key (ES256). Admins need a second factor, and
   the DATA LAYER checks it, not only the page (`aal2` in Supabase
   policies). Deleting the account, changing the e-mail and exporting data
   ask for a fresh sign-in.
10. ABUSE: every public endpoint has a rate limit per user and per address.
   Costly or valuable calls (AI, SMS, coupons, rewards, purchases) also check
   that the caller is the real app: App Check, or Play Integrity and App
   Attest verified on the own server, with single-use tokens for the most
   valuable ones. It is a hurdle, not a proof; the access rules still decide.
   A failed check is counted for a week before it blocks anybody. Sign-up and
   contact forms on the web get an invisible bot check. AI answers and texts
   of other people are data: they never trigger an action, a query or raw
   HTML by themselves.
11. BROWSER: panel and website send the security headers of the
   `htaccess-spa` or `firebase-spa` template: a Content-Security-Policy
   without foreign or inline scripts, HSTS, `nosniff`, a referrer policy and
   no framing. Sessions of an own backend live in `HttpOnly`, `Secure`,
   `SameSite` cookies. CORS names the allowed origins, never `*` with a
   sign-in.
12. SUPPLY CHAIN: packages are at least 3 days old before they are installed
   (`minimumReleaseAge`), install scripts are off, and a package whose
   publisher suddenly proves less than before is refused (`trustPolicy`); an
   urgent security fix is the one exception, by name. EVERY action in the
   workflows is pinned to a commit. CI searches the whole git history for
   keys (gitleaks) and all lock files for known holes (osv-scanner), on every
   push and once a week. Where a cloud supports it, CI signs in without a
   stored key (OIDC). A high or critical hole that can be reached is fixed
   within 7 days.
13. THE GATE: `node scripts/check-security.mjs` runs in CI and before every
   release. It finds keys in the app, disabled certificate checks,
   unencrypted addresses, tokens in plain storage, SQL glued together from
   values, raw HTML, weak random numbers, missing headers, backups that hold
   the sign-in, and workflows with too many rights. An exception needs a
   written reason in `scripts/security-exceptions.json` and stays visible.
   The tool sees patterns, not intentions: access rules, business logic and
   payment paths are still attacked by hand and by the negative tests
   (Section 19.5).
14. What does not help is left out: no self-invented encryption, no
   certificate pinning by default (a renewed certificate would lock everybody
   out; only with backup pins and a remote off switch), no blocking of rooted
   phones unless the product really needs it. Security must not make the app
   slow or confusing.
