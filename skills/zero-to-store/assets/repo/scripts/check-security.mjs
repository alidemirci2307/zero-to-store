#!/usr/bin/env node
// Finds security mistakes a machine can see (RULES.md Section 20), whatever backend the project has.
//   node scripts/check-security.mjs               the whole repo
//   node scripts/check-security.mjs apps/mobile   one app (plus the repo-wide settings)
// CI and release.sh run it. Known holes in packages and leaked keys in the git history are found by
// osv-scanner and gitleaks in CI. No dependencies, Node 24+.
// An exception needs a reason, in scripts/security-exceptions.json: [{ "file", "rule", "reason" }]
import fs from "node:fs";
import path from "node:path";
import { ROOT, appsFrom, isMain, lineAt, read, relative, report, stripComments, walk } from "./lib/scan.mjs";

const LOCAL = String.raw`(?:localhost|127\.0\.0\.1|10\.0\.2\.2|0\.0\.0\.0|\[::1\]|[\w.-]+\.(?:test|localhost|local|invalid)|www\.w3\.org|www\.google\.com\/schemas|www\.sitemaps\.org|schemas\.\w+)`;
const SECRETISH = "(?:token|password|passwd|secret|api_?key|\\bpin\\b)";
// [rule, pattern, why]; `client` rules count only for code that runs on the user's device or in the browser
const CLIENT = [
  ["secret", /\bsb_secret_\w+|\bsk_live_\w+|\brk_live_\w+|\bAKIA[0-9A-Z]{16}\b|-----BEGIN (?:RSA |EC )?PRIVATE KEY-----(?:\\n|\s)*[A-Za-z0-9+/]{20}|\bservice_role\b/g, "a server key in code that everybody can read; it belongs on the server (Section 13.13)"],
  ["database", /\b(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|redis):\/\/[^\s'"`]+/g, "the app talks to the database directly; put an API with access rules in between"],
  ["storage", new RegExp(String.raw`\b(?:setString|localStorage\.setItem|sessionStorage\.setItem|AsyncStorage\.setItem)\(\s*['"\x60][^'"\x60]*${SECRETISH}`, "gi"), "a token or password in plain storage; use the Keychain or Keystore, in the browser an HttpOnly cookie or the auth library's session (Section 20.2)"],
];
const EVERYWHERE = [
  ["tls", /badCertificateCallback|rejectUnauthorized\s*:\s*false|NODE_TLS_REJECT_UNAUTHORIZED|onBadCertificate/g, "certificate checks are switched off; anybody in the same network could read along"],
  ["http", new RegExp(String.raw`['"\x60]http:\/\/(?!${LOCAL})[\w.-]+\.\w+`, "g"), "an unencrypted address; use https"],
  ["html", /dangerouslySetInnerHTML=(?!\{\{\s*__html:\s*(?:[A-Z][A-Z0-9_]+\b|JSON\.stringify\([^\n]*\.replace\())|\.(?:inner|outer)HTML\s*=(?!=)|document\.write\(|\bset:html=/g, "raw HTML; a stored script would run in another user's session. Render text, or sanitize it"],
  ["eval", /\beval\(|\bnew Function\(/g, "text is run as code"],
  ["random", new RegExp(String.raw`(?:${SECRETISH}|otp|code|nonce|invite)\w*\s*[:=][^;\n]*(?:Math\.random\(|(?<!\.)\bRandom\(\))`, "gi"), "predictable random numbers for something secret; use Random.secure() or crypto.randomUUID()"],
  ["hash", new RegExp(String.raw`\b(?:md5|sha1|sha256|sha512)\b[^;\n]*(?:password|passwd|parola|sifre)`, "gi"), "a fast hash for a password; leave passwords to the auth service, or use Argon2id"],
];

// SQL text with a value glued in. Constants, quoted identifiers and lists of placeholders are fine.
const SQL_CALL = /\b(?:query|execute|exec|raw|unsafe|rawQuery|rawInsert|rawUpdate|rawDelete|customSelect|customStatement|\$queryRawUnsafe|\$executeRawUnsafe)\s*(?:<[^()]*>)?\s*\(\s*/g;
const TEXT = /^(?:'''[\s\S]*?'''|"""[\s\S]*?"""|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`)/;
const HARMLESS = /^(?:[A-Z][A-Z0-9_]*|\w*[pP]laceholders?\w*|.*\.join\(.*|.*\b(?:ident|quoteIdent|escapeId)\w*\(.*)$/s;
function* gluedSql(code, dart) {
  for (const m of code.matchAll(SQL_CALL)) {
    const rest = code.slice(m.index + m[0].length);
    const text = rest.match(TEXT)?.[0];
    if (!text || !/\b(?:select|insert|update|delete)\b/i.test(text)) continue;
    const values = [];
    if (dart) for (const v of text.matchAll(/(?<!\\)\$(?:\{([^{}]*)\}|([A-Za-z_]\w*))/g)) values.push(v[1] ?? v[2]);
    else if (text.startsWith("`")) for (const v of text.matchAll(/\$\{([^{}]*)\}/g)) values.push(v[1]);
    if (/^\s*\+/.test(rest.slice(text.length)) || values.some((v) => !HARMLESS.test(v.trim()))) yield m.index;
  }
}

function checkCode(app) {
  const found = [];
  const root = fs.existsSync(path.join(app, "pubspec.yaml")) ? path.join(app, "lib") : app;
  // apps/api and the like run on a server; there a database address comes from the environment anyway
  const client = !/^(?:api|server|backend|functions|worker)$/.test(path.basename(app)) && !/supabase\/functions|firebase\/functions/.test(relative(app));
  for (const file of walk(root, /\.(dart|ts|tsx|js|jsx|mjs|astro|vue|svelte)$/, ["ios", "android", "test", "tests", "e2e", "scripts", "public", "assets"])) {
    if (/\.(test|spec|stories)\.|\.config\./.test(file)) continue;
    const code = stripComments(read(file));
    for (const [rule, re, why] of client ? [...CLIENT, ...EVERYWHERE] : EVERYWHERE) {
      for (const m of code.matchAll(re)) found.push({ file: relative(file), rule, line: lineAt(code, m.index), why });
    }
    for (const index of gluedSql(code, file.endsWith(".dart"))) found.push({ file: relative(file), rule: "injection", line: lineAt(code, index), why: "a value is glued into the SQL text; pass it as a parameter" });
  }
  return found;
}

function checkMobile(app) {
  const found = [];
  const look = (rel, rule, re, why) => { const text = read(path.join(app, rel)); const m = text?.replace(/<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, " ")).match(re); if (m) found.push({ file: relative(path.join(app, rel)), rule, line: lineAt(text, m.index), why }); };
  const manifest = "android/app/src/main/AndroidManifest.xml";
  look(manifest, "http", /usesCleartextTraffic="true"/, "Android may send unencrypted data; remove it");
  look(manifest, "debug", /android:debuggable="true"/, "a release that can be debugged gives everybody the app's data");
  look("android/app/src/main/res/xml/network_security_config.xml", "http", /cleartextTrafficPermitted="true"|<certificates\s+src="user"/, "unencrypted traffic or user-installed certificates are allowed in the release");
  look("ios/Runner/Info.plist", "http", /<key>NSAllowsArbitraryLoads<\/key>\s*<true\/>/, "iOS may send unencrypted data; remove the exception");
  const xml = read(path.join(app, manifest));
  if (xml && !/allowBackup="false"|dataExtractionRules=/.test(xml)) found.push({ file: relative(path.join(app, manifest)), rule: "backup", line: 1, why: "cloud backups would contain the sign-in; exclude the secure storage (dataExtractionRules)" });
  const env = read(path.join(app, "env/prod.json"));
  const bad = env?.match(/sb_secret_|service_role|PRIVATE KEY|sk_live_|"[^"]*(?:SECRET|PASSWORD|PRIVATE)[^"]*"\s*:/i);
  if (bad) found.push({ file: relative(path.join(app, "env/prod.json")), rule: "secret", line: lineAt(env, bad.index), why: "this file is compiled into the app, so everybody can read it; only public values" });
  return found;
}

// The page headers of a panel or website: Apache, Firebase Hosting, Netlify/Cloudflare or Next/Astro middleware
function checkHeaders(app) {
  const files = ["public/.htaccess", "firebase.json", "public/_headers", "vercel.json", "next.config.mjs", "next.config.ts", "src/middleware.ts", "nginx.conf"].map((f) => path.join(app, f)).filter((f) => fs.existsSync(f));
  const at = (file, why, index = 0) => ({ file: relative(file), rule: "headers", line: lineAt(read(file), index), why });
  const file = files.find((f) => /content-security-policy/i.test(read(f)));
  if (!file) return [{ file: relative(path.join(app, "package.json")), rule: "headers", line: 1, why: "no Content-Security-Policy; take the headers from the htaccess-spa or firebase-spa template (Section 20.11)" }];
  const text = read(file);
  const found = [];
  const csp = text.match(/content-security-policy[^\n]*(?:\n[^\n]*"value"[^\n]*)?/i);
  const scripts = csp[0].match(/script-src([^;"]*)/i)?.[1] ?? csp[0].match(/default-src([^;"]*)/i)?.[1] ?? "";
  if (/'unsafe-inline'|'unsafe-eval'|(?:^|\s)(?:\*|https?:)(?=\s|$)/.test(scripts)) found.push(at(file, `script-src${scripts} lets foreign scripts run; name the sources, use a hash or a nonce`, csp.index));
  if (/\{\{\w+\}\}/.test(csp[0])) found.push(at(file, "a placeholder is still in the Content-Security-Policy", csp.index));
  for (const [re, name] of [[/strict-transport-security/i, "Strict-Transport-Security"], [/x-content-type-options/i, "X-Content-Type-Options"], [/referrer-policy/i, "Referrer-Policy"], [/frame-ancestors/i, "frame-ancestors"]]) if (!re.test(text)) found.push(at(file, `${name} is missing`));
  return found;
}

function checkWorkflows() {
  const found = [];
  for (const file of walk(path.join(ROOT, ".github/workflows"), /\.ya?ml$/)) {
    const text = read(file).replace(/(^|\s)#[^\n]*/g, (c) => c.replace(/[^\n]/g, " "));
    const add = (rule, index, why) => found.push({ file: relative(file), rule, line: lineAt(text, index), why });
    for (const m of text.matchAll(/\buses:\s*["']?([^\s"'#]+)/g)) if (!m[1].startsWith("./") && !/@[0-9a-f]{40}$|@sha256:[0-9a-f]{64}$/.test(m[1])) add("pin", m.index, `${m[1]} is not pinned to a commit; a hijacked tag would run with your keys`);
    if (!/^permissions:/m.test(text)) add("rights", 0, "no top-level permissions; name the few rights it needs");
    if (/\bwrite-all\b/.test(text)) add("rights", text.search(/\bwrite-all\b/), "write-all gives every right");
    for (const m of text.matchAll(/^\s*(?:pull_request_target|workflow_run):|\bon:[^\n]*\bpull_request_target\b/gm)) add("trigger", m.index, "code from a stranger's pull request can reach your keys; use pull_request");
    // Only inside `run:` blocks: there the text becomes part of a shell command
    for (const m of text.matchAll(/^(\s*)(?:- )?run:([^\n]*(?:\n(?:\1\s+[^\n]*|\s*(?=\n)))*)/gm)) for (const x of m[2].matchAll(/\$\{\{\s*(github\.(?:event\.|head_ref|ref_name)[\w.]*|inputs\.\w+)/g)) add("injection", m.index + m[0].length - m[2].length + x.index, `${x[1]} is pasted into a shell command; pass it through env:`);
  }
  return found;
}

function checkPackages() {
  const file = path.join(ROOT, "pnpm-workspace.yaml");
  const text = read(file);
  if (text == null) return [];
  const add = (why) => ({ file: relative(file), rule: "packages", line: 1, why });
  const found = [];
  if (!/^minimumReleaseAge:\s*[1-9]\d{3,}/m.test(text)) found.push(add("minimumReleaseAge of at least 1440 minutes is missing; hijacked versions are usually found within a day"));
  if (!/^trustPolicy:\s*no-downgrade/m.test(text)) found.push(add("trustPolicy: no-downgrade is missing"));
  if (/^dangerouslyAllowAllBuilds:\s*true/m.test(text)) found.push(add("every package may run its install script; allow single ones with allowBuilds"));
  return found;
}

export function checkSecurity(apps) {
  const functions = ["supabase/functions", "firebase/functions"].map((d) => path.join(ROOT, d)).filter((d) => fs.existsSync(d));
  return [...checkWorkflows(), ...checkPackages(), ...functions.flatMap(checkCode), ...apps.flatMap((app) => {
    const flutter = fs.existsSync(path.join(app, "pubspec.yaml"));
    const page = !flutter && ["index.html", "astro.config.mjs", "next.config.mjs", "next.config.ts"].some((f) => fs.existsSync(path.join(app, f)));
    return [...checkCode(app), ...(flutter ? checkMobile(app) : page ? checkHeaders(app) : [])];
  })];
}

if (isMain(import.meta)) {
  const apps = appsFrom(process.argv.slice(2));
  report(checkSecurity(apps), { name: "security", section: "20", exceptions: "security-exceptions.json", summary: `${apps.length} app(s), workflows and package settings` });
}
