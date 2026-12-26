# Keys without showing them (hub/SECRETS.md) — guide for Claude

Read this before you need any key, password or token (RULES.md Section 16.8).

**Three rules**
1. **Never ask the user for a key.** Not in the chat, not in a Needs Center form. You fetch it
   or you make it. The user signs in, pays and proves who they are; nothing else.
2. **Never see it.** Do not `cat`, `echo`, print, screenshot or type a secret, and do not reveal
   it on a page. `hub/secret.mjs` moves it and tells you only facts ("saved, format ok").
3. **Approval is not a hand-over.** Creating a key changes the user's account, so it needs one
   yes. Ask for it once, inside the setup batch (RULES.md Section 16.7), then do the work.

## 1. Which way? Take the first one that works
1. **No key at all.** A sign-in the tool already has, a public key (SSH), or short-lived access
   (GitHub Actions with Workload Identity Federation). A key that does not exist cannot leak.
2. **Make it here:** `gen`. Database passwords, keystore passwords, JWT and webhook secrets.
3. **CLI writes it to a file or a pipe:** `file` or `stdin`.
4. **Browser downloads it:** `file 'pattern*'` picks the fresh download.
5. **Browser copies it:** `arm`, the console's Copy button, `clip`.
6. **Only then** a record for the user with `onlyUser: "no-access"`, saying what you tried.

## 2. The tool
First write `hub/needs/<need>.json` (without `onlyUser`, so the hub shows "Claude is on it").
Give the key's field a `pattern`: a wrong copy is then refused instead of stored.

```bash
node hub/secret.mjs arm                               # empties the clipboard
#   … click the console's Copy button in Chrome …
node hub/secret.mjs clip resend api_key               # clipboard -> inbox, clipboard emptied
node hub/secret.mjs file asc-api-key p8 'AuthKey_*.p8'  # fresh download -> inbox (moved)
some-cli keys create --json | jq -r .token | node hub/secret.mjs stdin resend api_key
node hub/secret.mjs gen supabase-project db_password  # random value made on this machine

node hub/secret.mjs env   resend .env RESEND_API_KEY=api_key
node hub/secret.mjs place asc-api-key p8 apps/mobile/fastlane/keys/AuthKey_ABC1234567.p8
node hub/secret.mjs pipe  resend api_key -- gh secret set RESEND_API_KEY
node hub/secret.mjs run   resend KEY=api_key -- sh -c 'printf "Authorization: Bearer %s" "$KEY" | curl -s -o /dev/null -w "%{http_code}\n" -H @- https://api.resend.com/domains'
node hub/secret.mjs clean resend                      # when it is in place and works
```
- `show <need>` prints the user's plain answers in full and secrets only as facts. Use it instead
  of opening files in `hub/inbox/`.
- `run` and `pipe` hide the value in the command's output. Keep it out of command arguments as
  well: pass it on stdin (`-H @-`, `--data @-`) or as an environment variable.
- `env` and `place` refuse a target that git would commit. `--allow-tracked` is only for a
  value that is meant to be public. Store keys never need it: they are git-ignored (RULES.md Section 12.5).
- It prevents accidents; it is not a vault. Do not work around it with your own scripts.

Finish every key: use it once to prove it works, `clean`, then set the record to `processed` with
`processedBy: "claude"` and a note that says what you did and where the key is, never its value.

## 3. Recipes
Check the console's current wording before you click. Every "make" step belongs in the setup batch.

**Android upload key** — nothing to fetch, you make it.
```bash
node hub/secret.mjs gen upload-keystore password
node hub/secret.mjs run upload-keystore KS=password -- keytool -genkeypair -keystore apps/mobile/android/keys/upload-keystore.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=<app>" -storepass:env KS -keypass:env KS
node hub/secret.mjs env upload-keystore apps/mobile/android/key.properties storePassword=password keyPassword=password keyAlias==upload storeFile==../keys/upload-keystore.jks
```
Check: `run … -- keytool -list -keystore … -storepass:env KS`. Then the backup below.

**Backup of the release files** (keystore, store keys, tester list) — they are git-ignored; the repo gets an
encrypted copy.
```bash
node hub/secret.mjs backup      # after every change of these files; commit secrets/release-files.enc
node hub/secret.mjs restore     # on a new computer, with the recovery key in the clipboard
```
- The first run makes a recovery key. Open the `keystore-backup` record: the user saves the key and proves it
  with `recovery --check`. Do not run `recovery` yourself. Until then the key lies in `hub/inbox/`.
- "somebody else's key": the file in the repo was changed by someone. Do not use `--force`; tell the user.
- `backup --force` is only for a lost recovery key, and only while the files are still on this computer.

**Google Play upload (service account)** — `gcloud iam service-accounts create fastlane-release`, then
`gcloud iam service-accounts keys create <temporary file> --iam-account=<e-mail>` and `file … --move`.
Before the first click: `node scripts/accounts.mjs check play <page address>`; afterwards `… set play serviceAccount <e-mail>`.
Without gcloud: Cloud Console → Service Accounts → Keys → JSON, then `file play-service-account json
'<project>-*.json'`. Invite the e-mail in Play Console for this app only. Check: `fastlane
verify_accounts platform:android`; a new permission can take up to 36 hours. If an organization policy
blocks key creation, do not weaken it: use Workload Identity Federation in CI, or
`gcloud auth application-default login --scopes=openid,email,https://www.googleapis.com/auth/androidpublisher`
locally (fastlane uses it when no `json_key` is given).

**App Store Connect API key** — Users and Access → Integrations → Team Keys → Generate (App Manager)
→ Download, once only → `file asc-api-key p8 'AuthKey_*.p8'`. Key ID and Issuer ID are not secret: read
them. Before: `node scripts/accounts.mjs check apple <Team ID>`; afterwards `… set apple issuerId <Issuer ID>`. The first time, the Account Holder must request API access. Check: `fastlane verify_accounts
platform:ios`.

**Firebase** — the app config files come from `flutterfire configure` and are not secret. Hosting deploy:
`firebase init hosting:github` creates the account and the GitHub secret itself.

**Push** — *FCM:* a service account with the role "Firebase Cloud Messaging API Admin", like Play above;
check with `messages:send` and `validate_only: true`. *APNs key:* Apple Developer → Keys → + → Apple
Push Notifications → Download once. A team has at most 2 team-wide keys per environment, so look for an
existing one first or make a topic-specific key. Firebase documents no API for the upload, so that one click is the
user's (`onlyUser: "secret-form"`, the file ready, the page open).

**Sign in with Apple** — native sign-in on iOS needs no secret at all. Web and Android need a Services ID
and a key, and from it a token that lives at most 6 months; write its end date to `docs/RELEASE.md`.
```js
// apple-secret.mjs — run: KEY_ID=… TEAM_ID=… SERVICES_ID=… node hub/secret.mjs run apple-sign-in KEY=p8 -- node apple-secret.mjs | node hub/secret.mjs stdin apple-sign-in client_secret
import { sign } from "node:crypto";
import { readFileSync } from "node:fs";
const { KEY, KEY_ID, TEAM_ID, SERVICES_ID } = process.env;
const part = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const now = Math.floor(Date.now() / 1000);
const body = `${part({ alg: "ES256", kid: KEY_ID })}.${part({ iss: TEAM_ID, iat: now, exp: now + 180 * 86400, aud: "https://appleid.apple.com", sub: SERVICES_ID })}`;
process.stdout.write(`${body}.${sign("sha256", Buffer.from(body), { key: readFileSync(KEY), dsaEncoding: "ieee-p1363" }).toString("base64url")}`);
```

**Google sign-in** — the OAuth client is made in the console. Its secret is shown only at creation: use
"Download JSON" in that window, then `file`. iOS and Android clients have no secret.

**Supabase** — URL and publishable key (`sb_publishable_…`) are not secret: read them with the MCP or CLI.
Edge Functions already receive the secret key; do not fetch it. Other function secrets: `env … supabase/functions/.env`,
then `supabase secrets set --env-file supabase/functions/.env`. Sign-in providers: `secret = "env(NAME)"` in
`supabase/config.toml`, then `run … NAME=client_secret -- supabase config diff` and, if only your change is listed,
`… supabase config push --yes` (without `--yes` it skips the change silently). Database password: `gen` it before the
project is created. The legacy `anon` and `service_role` keys end in early 2027; do not build on them.

**RevenueCat** — app keys (`appl_…`, `goog_…`) are public: read them with the MCP. Store credentials go in
through its REST API from a file (`run`), not through a form.

**AdMob, Analytics, client IDs, Sentry DSN** — identifiers, not secrets. Read them and write them down.

**Cloudflare R2** — R2 → Manage API tokens → one bucket, Object Read & Write. Two values, shown once:
`arm` + Copy + `clip` for each.

**Web hosting (Hostinger)** — no password.
```bash
T=$(mktemp -d) && ssh-keygen -q -t ed25519 -N '' -C github-deploy -f "$T/deploy"
node hub/secret.mjs file hosting-deploy-key private_key "$T/deploy" --move
node hub/secret.mjs pipe hosting-deploy-key private_key -- gh secret set HOSTINGER_SSH_KEY
gh variable set HOSTINGER_KNOWN_HOSTS --body "$(ssh-keyscan -p 65002 <host> 2>/dev/null)"
```
Add `deploy.pub` with the Hostinger API or MCP (`hosting_ssh_add-key`) or in hPanel → SSH Access.

**Your own server** — `pipe <need> <field> -- ssh <host> 'umask 077; cat > /opt/<app>/secrets/<name>'`.

**E-mail, AI and other services** — the user opens the account and pays (`account`, `payment`). The key is
yours: CLI if there is one (`resend api-keys create …`), else `arm`, Copy, `clip`. Set a monthly limit
before the first call.

## 4. What stays with the user (`onlyUser` in the record)
| Reason | Use it for |
|---|---|
| `sign-in` | passwords, 2FA, passkeys; all consoles together in one `console-sign-ins` record |
| `account` | opening an account, accepting its terms |
| `payment` | a fee, a plan, a price, a spending limit |
| `verification` | identity, business, tax, bank, brand review, CAPTCHA |
| `legal` | contracts, declarations, legal texts |
| `secret-form` | a secret has to be typed or uploaded into another site's form |
| `device` | a physical device, another computer, an offline place |
| `owner-info` | facts or files only they have: testers, contact person, logo |
| `decision` | a decision you must not make alone (RULES.md Section 17.12) |
| `no-access` | no CLI, MCP or browser reaches it; say in `why` what you tried |

Not reasons: "it needs approval", "it is a secret", "it is shown only once", "only the owner can create
it" (you work in the owner's signed-in session), "I don't know this console".

## 5. When something goes wrong
| What happened | What to do |
|---|---|
| "clipboard is still empty" | the click did not land: bring the tab to the front, click Copy again, repeat `clip` |
| "masked preview" | the page copied the dots: use the Copy button of the full key, or create a new key |
| "does not match the expected format" | wrong value copied; `arm` and copy again. If the provider changed its format, check its docs, then the `pattern` |
| Several fresh downloads match | pass the full path of the right file |
| "no permission" for Downloads | macOS asks once; if it was refused, the user allows it in System Settings |
| The key was shown once and is lost | revoke it and create a new one; do not search for it |
| Key works nowhere | right account? right project? wait for the permission to spread, then create a new one |
| **A value became visible** in the chat, a log or a commit | say so at once, revoke it, make a new one, check where it was used |

## 6. The safety net
- `.claude/settings.json` (from the skeleton) blocks reading `hub/inbox/`, `.env` files and key files with
  the file tools and with `cat`, `head` or `sed`. Never remove these rules. `--status` warns if they are missing.
- With Claude Code's sandbox on, the same rules also stop `hub/secret.mjs`. Then the user decides whether to
  exclude it (`sandbox.excludedCommands`); you do not change that setting.
- A clipboard manager or Universal Clipboard can keep what the Copy button wrote. Prefer a CLI or a download,
  and tell the user once if you had to copy.
