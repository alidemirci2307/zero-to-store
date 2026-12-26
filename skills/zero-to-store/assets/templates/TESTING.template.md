# Testing — {{PROJECT_NAME}}

> How this project chooses, writes and proves its tests (RULES Section 19).
> While planning a phase, walk through the catalog in Section 3 and copy
> every case that applies into the phase's Test Matrix. At kickoff, delete
> the areas this project does not have.

## 1. Where tests live
| Level | Folder | Tool | What belongs here |
|---|---|---|---|
| Unit | `apps/mobile/test/` (mirrors `lib/`) | `flutter_test` | use cases, validators, mappers, version comparison |
| Widget | `apps/mobile/test/` | `flutter_test` | every screen in every state, forms, 200% text |
| Journey | `apps/mobile/integration_test/` | `integration_test`; Patrol for system dialogs | the few flows that must never break |
| Database | `supabase/tests/` | pgTAP, `supabase test db`; another database: its own test tool | access rules of every table, constraints, functions, query plans over 20,000 rows |
| Functions | `supabase/functions/tests/` | `deno test` | status codes, bad bodies, duplicates |
| Panel and web | `apps/panel`, `apps/web` | Vitest; Playwright for journeys | roles, forms, server errors |
| By hand | a `manual:` row in the phase file | a real device | push, sandbox purchases, camera, TalkBack and VoiceOver |

## 2. How to find the cases
- **Classes:** split every input into groups that behave the same and take one case from each group.
- **Limits:** test just below, at and just above every limit (0, 1, max, max + 1).
- **Combinations:** when two or more conditions decide the result, write the table of all combinations.
- **States:** list the legal and the illegal state changes (pay twice, sign out while saving).
- **Experience:** every bug of this project becomes a row; read the crash reports and reviews too.
- **Wide inputs** (parsers, prices, dates): check a rule against many generated values (`kiri_check`).

## 3. Catalog
### Input
| Situation | Expected result | Type |
|---|---|---|
| Required field empty or only spaces | message at the field, no request sent | negative |
| Length at the maximum, and one more | accepted; refused in the app and on the server | edge |
| Emoji, right-to-left text, Turkish İ/ı, very long word | saved and shown unchanged, nothing overflows | edge |
| `<script>`, SQL-like text, a formula such as `=1+1` | treated as plain text everywhere, also in the panel and exports | negative |
| Number: 0, negative, decimal comma, far too large | handled or refused with a clear message | edge |

### Network and server
| Situation | Expected result | Type |
|---|---|---|
| Offline at launch | saved content or an offline screen with retry, no crash | negative |
| Connected to Wi-Fi without internet | same as offline, not an endless spinner | edge |
| Request never answers | message after the timeout, spinner stops, retry works | negative |
| 500, 503, an HTML page or broken JSON | friendly translated error, logged as non-fatal | negative |
| Connection lost after the server saved | retry does not create a second record | negative |
| Answer arrives after the user left the screen | ignored, no error | edge |

### Sign-in and session
| Situation | Expected result | Type |
|---|---|---|
| User closes the Google or Apple window | back to the screen, no error dialog | negative |
| Access token expired | one silent refresh, the request is repeated | edge |
| Refresh token revoked, or account deleted on another device | sign-in screen, local data cleared | negative |
| User A signs out, user B signs in on the same phone | nothing of A is visible, A's push token is off | negative |
| Apple "Hide My Email", or no name given | account works without them | edge |
| Delete account without network, or with a subscription | nothing half deleted; the subscription notice is shown | negative |

### Permissions
| Situation | Expected result | Type |
|---|---|---|
| Denied once, denied for good | the app works, a way to Settings is offered, no repeated prompt | negative |
| Revoked in Settings while the app is in the background | handled at the next use | edge |
| Limited photo access, approximate location | the feature works with what it got | edge |
| Analytics refused, or the question not answered yet | no event and no user id is sent, every feature works | negative |

### Purchases
| Situation | Expected result | Type |
|---|---|---|
| User cancels the payment sheet | no error, no premium | negative |
| Payment pending (slow card, Ask to Buy) | premium only after approval; a refusal stays locked | edge |
| Card declined, store not reachable | clear message, no premium | negative |
| Refunded, expired, billing retry, grace period | premium follows the entitlement | negative |
| Restore with nothing bought, or on a second account | clear message; premium is not shared by mistake | negative |
| App killed between payment and confirmation | premium appears at the next start | edge |
| Webhook sent twice or in the wrong order | the final state is right | edge |

### Ads
| Situation | Expected result | Type |
|---|---|---|
| Consent refused, tracking refused | non-personalized ads or none, the app is complete | negative |
| Ad does not load | no empty hole, no waiting | negative |
| User becomes premium while an ad is loaded | the ad is not shown | edge |
| Rewarded ad closed early | no reward, no error | negative |

### Push and deep links
| Situation | Expected result | Type |
|---|---|---|
| App open, in the background, closed | the right screen opens in all three | edge |
| Payload with missing or unknown fields | safe start screen, no crash | negative |
| Target deleted, or it belongs to someone else | "not found", no detail leaks | negative |
| Target needs sign-in and the user is signed out | sign-in, then the target | edge |

### Lifecycle and devices
| Situation | Expected result | Type |
|---|---|---|
| App killed by the system in the middle of a form | draft restored or a clean start | edge |
| Rotation, split screen, foldable opened, 200% text | nothing is cut off, no data lost | edge |
| Low storage, low memory, battery saver | clear message, no broken file | negative |
| Update over the previous store version | data migrated, still signed in | edge |

### Time, language, region
| Situation | Expected result | Type |
|---|---|---|
| Device clock wrong or changed by hand | server time decides rewards and expiry | negative |
| 23:59 to 00:00, 29 February, daylight-saving change, new time zone | no day skipped or doubled | edge |
| Unsupported language, right-to-left language, plural forms 0, 1, 2, 5 | fallback language, mirrored layout, correct plural | edge |

### Data on the device and concurrency
| Situation | Expected result | Type |
|---|---|---|
| Local database or cache damaged | thrown away and loaded again | negative |
| Empty list, one item, 10,000 items | empty state; smooth scrolling | edge |
| Double tap on save or buy | one operation | negative |
| Two searches, the older answer arrives last | the newer result stays | edge |
| Same record edited on two devices | the defined rule wins, no silent loss | edge |

### Database and functions
| Situation | Expected result | Type |
|---|---|---|
| User A reads, changes or deletes B's row | 0 rows and B's row unchanged (no error is raised) | negative |
| User A inserts a row in B's name | error 42501 | negative |
| Signed-out client reads a private table | 0 rows or a permission error | negative |
| Client writes `role`, `is_premium`, `created_at` | refused or ignored | negative |
| Function without a token, with another user's id | 401, 403 | negative |
| Function with a bad body, a huge body, too many calls | 400, 413, 429, and nothing written | negative |

### Force update and settings
| Situation | Expected result | Type |
|---|---|---|
| Version equal to, one below and one above the minimum | open, blocked, open | edge |
| 1.9.0 compared with 1.10.0 | 1.10.0 is newer (numbers, not text) | edge |
| Setting missing, empty or unreadable | the app opens normally | negative |

### Admin panel
| Situation | Expected result | Type |
|---|---|---|
| A normal user opens a panel address or calls its API | the server refuses, not only the menu | negative |
| Two admins edit the same record | a conflict is shown | edge |
| Push to everyone: wrong audience, double click | preview with the count, confirmation, sent once | negative |

### AI features and user content
| Situation | Expected result | Type |
|---|---|---|
| Model slow, over the limit, or refuses | clear message, the app stays usable | negative |
| Answer is empty, cut off or not the agreed format | not shown as a result, not saved | negative |
| Input tries to change the instructions | no data of others, no action without the app's own check | negative |
| Consent to send data to the provider refused | feature off, the rest works | negative |
| Reported content, blocked user | hidden at once, in the moderation list | negative |

## 4. How to cause hard situations
| Situation | In a test | On a device |
|---|---|---|
| Small screen, 200% text | `tester.view.physicalSize`, `tester.platformDispatcher.textScaleFactorTestValue = 2` | font size in Settings |
| Timeout, 500, broken JSON | a fake repository, or `MockClient` from `package:http/testing.dart` | `adb shell svc wifi disable`, `adb shell svc data disable` |
| Waiting time, debounce | `fakeAsync` and `async.elapse(...)` | — |
| Midnight, leap day | `withClock(Clock.fixed(...), ...)`; for daylight saving run `TZ=America/New_York flutter test` | date and time zone in Settings |
| Background, killed by the system | `tester.binding.handleAppLifecycleStateChanged(...)` | `adb shell am kill <package>` in the background |
| Permission refused | a fake permission service | `adb shell pm revoke <package> <permission>`, `xcrun simctl privacy booted revoke <service> <bundle>` |
| Broken deep link | `router.go('/item/unknown')` | `adb shell am start -W -a android.intent.action.VIEW -d "<url>" <package>`, `xcrun simctl openurl booted "<url>"` |
| Push payload | unit test of the payload parser | `xcrun simctl push booted <bundle> payload.json` |
| Purchase states | RevenueCat Test Store, a StoreKit configuration file | Play license testers with the "declines" and "slow" test cards |
| Accessibility | `meetsGuideline(textContrastGuideline)`, `labeledTapTargetGuideline`, `androidTapTargetGuideline` | TalkBack, VoiceOver |
| Server errors in the panel | Playwright `route.fulfill({ status: 500 })`, `route.abort()` | — |

- Riverpod 3 repeats a provider that fails with an exception by itself: 10 times, about 38 seconds, and it shows "loading" all that time. Set the app's `retry` on purpose (for example 2 short tries) so people see the error instead of a spinner. In error tests use `ProviderContainer.test(retry: (_, _) => null)`.
- Access rules: copy the skill's `rls_test.sql.template` to `supabase/tests/<table>_rls.test.sql` for every table with user data.

## 5. What a negative test must prove
- The right message in the user's language, not only "no crash".
- Nothing was written, charged or sent; check the data, not only the screen.
- The way out works: retry, back, sign in again.
- The `x_failed` event with its error code was sent (RULES Section 14.5).
- It can fail: remove the guard once, see the test turn red, put the guard back.

## 6. Commands
```bash
cd apps/mobile && flutter analyze && flutter test
supabase db start && supabase test db
deno test --allow-env --allow-net supabase/functions/tests
pnpm --filter ./apps/panel test
```
