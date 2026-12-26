# Store and platform facts

**Checked: 2026-12-25**, each line on the official page linked next to it.

Numbers and dates that change several times a year live here, not in the rules. Claude copies this
file to `docs/STORE_FACTS.md` at kickoff. It re-checks the lines the project uses, on the linked pages,
when the date above is older than 30 days and always before a production release; then it updates the
line and the date. When this file and an official page differ, the page wins.

## Deadlines ahead
| Date | What | Who |
|---|---|---|
| 2027-01-12 | Every App Store app must have answered the age rating questions on Shared Location and on Dating and Relationships ([Apple](https://developer.apple.com/news/?id=yxkh08us)) | all iOS apps |
| 2027-02-15 | Too much memory, bitmap memory or unoptimized DEX code can lower visibility on Google Play ([Android vitals](https://developer.android.com/topic/performance/vitals)) | all Android apps |
| early 2027 | Supabase retires the `anon` and `service_role` keys ([Supabase](https://supabase.com/docs/guides/getting-started/api-keys)) | Supabase projects |
| April 2027 | Uploads need the iOS 27 SDK (Xcode 27) and must target iOS 15 or later ([Apple](https://developer.apple.com/app-store/submitting/)) | all iOS apps |
| April 2027 | iPhone Duo screenshots for apps built with the iOS 27.1 SDK or later ([Apple](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/)) | all iOS apps |
| 2027 | Android developer verification becomes worldwide ([Android](https://developer.android.com/developer-verification/guides)) | all Android apps |
| 2027-08-31 | Play Billing Library 8 ends, version 9 needed; extension to 2027-11-01 ([Android](https://developer.android.com/google/play/billing/deprecation-faq)) | apps with purchases |

## App Store, today
| Topic | Fact | Source |
|---|---|---|
| Build | Xcode 26 or later with an iOS 26 SDK, target iOS 13 or later | [Upcoming requirements](https://developer.apple.com/news/upcoming-requirements/) |
| Xcode 27 | Builds only for iOS 15 or later: set `IPHONEOS_DEPLOYMENT_TARGET = 15.0` in projects that still say 13.0 | error message of Xcode 27.2 |
| Flutter with Xcode 27 | Simulator builds fail ("does not contain architectures") before Flutter 3.44.8; use the current stable | [flutter/188346](https://github.com/flutter/flutter/issues/188346), seen with 3.44.2 on 2026-12-26 |
| Scene life cycle | Apps built with Xcode 27 that do not use UIScene do not start. Flutter 3.41+ migrates an unmodified AppDelegate by itself; a custom one needs manual work | [Flutter](https://docs.flutter.dev/release/breaking-changes/uiscenedelegate) |
| iPhone screenshots | Required: medium Dynamic Island size, 1206×2622 or 1179×2556. Large phones: 1320×2868, 1290×2796 or 1260×2736 | [Screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/) |
| iPad screenshots | 13-inch, 2064×2752 or 2048×2732, if the app runs on iPad | same page |
| iPhone Duo screenshots | Outer 1398×2034, inner 2007×2853 | same page |
| Screenshot files | 1 to 10 per size, JPEG or PNG, no transparency | same page |
| Review access | Demo account and a running backend if there is a login (2.1a); hidden or undocumented features are grounds for removal (2.5.19) | [Guidelines](https://developer.apple.com/app-store/review/guidelines/), last updated 2026-10-16 |
| User content and AI creation apps | Filter, report with a timely answer, block, published contact (1.2) | same page |
| Third-party AI | Say where personal data goes and get explicit permission first (5.1.2i) | same page |
| EU trader status | Without it the app is removed from the EU App Store | [Upcoming requirements](https://developer.apple.com/news/upcoming-requirements/) |
| Age laws | Apps get an age category through the Declared Age Range API. Texas since 2026-06-04, California from 2027-01-01; other regions follow | [Age assurance](https://developer.apple.com/support/age-assurance/) |
| Accessibility labels | Voluntary for now | [Accessibility Nutrition Labels](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/overview-of-accessibility-nutrition-labels) |

## Google Play, today
| Topic | Fact | Source |
|---|---|---|
| Target API | New apps and updates: Android 16 (API 36). Existing apps: API 35 to reach new users on newer phones | [Target API](https://developer.android.com/google/play/requirements/target-sdk) |
| Effects of API 36 | Edge-to-edge cannot be turned off; predictive back is on; orientation and size limits are ignored on screens of 600 dp and wider | [Android 16](https://developer.android.com/about/versions/16/behavior-changes-16) |
| Effects of API 37 | The opt-out for large screens is gone: every layout must work in landscape and in any window size | [Android 17](https://developer.android.com/about/versions/17/behavior-changes-17) |
| 16 KB memory pages | Required when targeting Android 15 or later | [Page sizes](https://developer.android.com/guide/practices/page-sizes) |
| Purchases | Play Billing Library 8 or later | [Billing versions](https://developer.android.com/google/play/billing/deprecation-faq) |
| New personal accounts | 12 testers for 14 days in a row in closed testing before production (accounts created after 2023-11-13) | [Testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465) |
| App content forms | Privacy policy, ads, sign-in details, target audience, content rating, data safety, permissions; the health form for every developer; the financial form if it applies | [App content](https://support.google.com/googleplay/android-developer/answer/9859455), [Health](https://support.google.com/googleplay/android-developer/answer/16679511) |
| AI-generated content | Users can report it inside the app | [AI policy](https://support.google.com/googleplay/android-developer/answer/13985936) |
| User content | Terms accepted before posting, reporting, blocking, moderation | [UGC policy](https://support.google.com/googleplay/android-developer/answer/9876937) |
| Vitals limits | Crash 1.09%, ANR 0.47%, both 8% per phone model; excessive wake locks 5% | [Android vitals](https://developer.android.com/topic/performance/vitals) |
| Developer verification | Apps created in Play Console register by themselves; check the Console home page for exceptions | [Play Console guide](https://developer.android.com/developer-verification/guides/google-play-console) |

## Law and tools, today
| Topic | Fact | Source |
|---|---|---|
| EU AI Act | People must be told when they talk to an AI system; in force since 2026-08-02 | [European Commission](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai) |
| Flutter on iOS | Swift Package Manager is the default since 3.44; the CocoaPods registry is read-only since 2026-12-02 | [Flutter](https://docs.flutter.dev/packages-and-plugins/swift-package-manager/for-app-developers) |
| GitHub Actions | Node 20 is gone from the runners; use action versions built for Node 24 | [GitHub](https://github.blog/changelog/2026-09-24-node-20-is-no-longer-available-in-github-actions/) |
| Supabase keys | `sb_publishable_…` in apps, sent in the `apikey` header; `sb_secret_…` only on a server | [API keys](https://supabase.com/docs/guides/getting-started/api-keys) |
| Security standards | Mobile: MASVS 2.1.0 with the test guide MASTG 2.0.0 (profiles MAS-L1, MAS-L2, MAS-R, MAS-P). API and web: ASVS 5.0.0 and Top 10:2025 | [MASTG](https://mas.owasp.org/MASTG/), [ASVS](https://github.com/OWASP/ASVS), [Top 10](https://owasp.org/Top10/2025/), checked 2026-12-26 |
| Supabase passkeys | A preview: `supabase_flutter` 2.15 or newer, switched on in the dashboard, plus a passkey plugin | [Passkeys](https://supabase.com/docs/guides/auth/passkeys), checked 2026-12-26 |
| flutter_secure_storage | 11 cannot read what versions before 10 saved: existing apps ship 10 first, then 11 | [Changelog](https://pub.dev/packages/flutter_secure_storage/changelog), checked 2026-12-26 |
| pnpm protections | Install scripts and foreign sources are off by default; `minimumReleaseAge` is 1 day by default, `trustPolicy` is off | [Supply chain](https://pnpm.io/supply-chain-security), checked 2026-12-26 |
