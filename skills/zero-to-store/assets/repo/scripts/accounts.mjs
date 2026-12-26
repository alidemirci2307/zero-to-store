#!/usr/bin/env node
// Which account does this project belong to? (RULES.md Section 12.8). One person often has rights in
// several store accounts, and an app created in the wrong one cannot be moved back by a click.
//   node scripts/accounts.mjs seen   play <id> "<name>"       once for EVERY account the console shows
//   node scripts/accounts.mjs choose play <id> --answer "<the user's own words>"
//   node scripts/accounts.mjs set    apple issuerId <id>      play: serviceAccount <e-mail>
//   node scripts/accounts.mjs check  play <address of the open page | id>    before EVERY console action
//   node scripts/accounts.mjs release <android|ios|all>       release.sh runs this
//   node scripts/accounts.mjs list
// Services: play, apple, and any other with several accounts (firebase, github, supabase, admob, …).
// The record is docs/accounts.json: IDs and names, no secrets; it is committed. Node 24+, no dependencies.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FILE = path.join(ROOT, "docs/accounts.json");
const MOBILE = path.join(ROOT, "apps/mobile");
const ID = {
  play: [/^\d{10,25}$/, "the number after /developers/ in the address of Play Console"],
  apple: [/^[A-Z0-9]{10}$/, "the Team ID: 10 capital letters and digits"],
};
const EXTRA = { play: ["serviceAccount"], apple: ["issuerId"] };
class Stop extends Error {}
const stop = (text) => { throw new Stop(text); };
const read = (f) => { try { return fs.readFileSync(f, "utf8"); } catch { return null; } };

function load() {
  const text = read(FILE);
  if (text == null) return {};
  try { return JSON.parse(text); } catch { return stop("docs/accounts.json is damaged; restore it from git"); }
}
const save = (all) => { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, `${JSON.stringify(all, null, 2)}\n`); };
const label = (a) => `${a.name} (${a.id})`;

/** The id in a console address or the id itself. "/u/0" only says which sign-in, not which account. */
function idOf(service, text) {
  const value = String(text ?? "").trim();
  const id = service === "play" ? value.match(/\/developers\/(\d+)(?:[/?#]|$)/)?.[1] ?? value : value;
  if (!id) stop("an id is required");
  if (ID[service] && !ID[service][0].test(id)) stop(`"${value}" does not say which ${service} account this is. Needed: ${ID[service][1]}`);
  return id;
}

function chosen(all, service) {
  const s = all[service];
  if (s?.chosen) return s.chosen;
  const seen = s?.seen ?? [];
  if (seen.length > 1) stop(`ASK THE USER NOW: ${seen.length} ${service} accounts are possible: ${seen.map(label).join(" · ")}. Which one? Do not guess, do nothing in the console before the answer`);
  return stop(`no ${service} account is confirmed yet. Record every account the console shows (seen), ask the user, then "choose"`);
}

const commands = {
  seen([service, rawId, ...name]) {
    if (!service || !name.join(" ").trim()) stop('usage: seen <service> <id> "<name>"');
    const all = load();
    const id = idOf(service, rawId);
    const s = (all[service] ??= { seen: [] });
    s.seen = [...(s.seen ?? []).filter((a) => a.id !== id), { id, name: name.join(" ").trim() }];
    save(all);
    if (s.chosen) return `${service}: noted. This project stays with ${label(s.chosen)}`;
    return s.seen.length > 1 ? `${service}: ${s.seen.length} accounts → ASK THE USER which one: ${s.seen.map(label).join(" · ")}` : `${service}: ${label(s.seen[0])} noted. More than one visible? Record all of them, then ask`;
  },
  choose([service, rawId], { answer }) {
    const all = load();
    const id = idOf(service, rawId);
    const account = all[service]?.seen?.find((a) => a.id === id) ?? stop(`${id} was not seen in the ${service} console; record it with "seen" first`);
    if (!answer?.trim()) stop(`--answer "<the user's own words>" is required: this choice is the user's, never yours`);
    const old = all[service].chosen;
    if (old && old.id !== id) for (const k of EXTRA[service] ?? []) delete all[service][k]; // they belong to the old account
    Object.assign(all[service], { chosen: account, answer: answer.trim(), date: new Date().toISOString().slice(0, 10) });
    save(all);
    return `${service}: this project belongs to ${label(account)}${old && old.id !== id ? `, no longer to ${label(old)}. Its keys must be replaced too` : ""}`;
  },
  set([service, key, value]) {
    const all = load();
    chosen(all, service);
    if (!EXTRA[service]?.includes(key) || !value?.trim()) stop(`usage: set ${Object.entries(EXTRA).flatMap(([s, ks]) => ks.map((k) => `${s} ${k} <value>`)).join("  |  set ")}`);
    all[service][key] = value.trim();
    save(all);
    return `${service}: ${key} noted`;
  },
  check([service, where]) {
    if (!service) stop("usage: check <service> <address of the open page | id>");
    const right = chosen(load(), service);
    const id = idOf(service, where);
    if (id !== right.id) stop(`WRONG ACCOUNT: ${id} is open, this project belongs to ${label(right)}. Do nothing here. The user switches the account, not you`);
    return `✓ ${service}: ${label(right)}`;
  },
  release([platform = "all"]) {
    const all = load();
    const done = [];
    // The account first: without the user's answer nothing else matters
    if (platform !== "ios") chosen(all, "play");
    if (platform !== "android") chosen(all, "apple");
    const fastfile = read(path.join(MOBILE, "fastlane/Fastfile")) ?? stop("apps/mobile/fastlane/Fastfile not found");
    const constant = (name) => fastfile.match(new RegExp(`^${name}\\s*=\\s*"([^"]*)"`, "m"))?.[1];
    const same = (what, value, right, account) => { if (value !== right) stop(`${what} is ${value ?? "missing"}, but this project belongs to ${label(account)} (${right ?? `not recorded: run "set"`}). Release stopped`); };
    if (platform !== "ios") {
      const account = chosen(all, "play");
      const key = read(path.join(MOBILE, "fastlane/keys/play-service-account.json"));
      if (key != null) {
        let email;
        try { email = JSON.parse(key).client_email; } catch { stop("play-service-account.json is not a valid key file"); }
        same("The Play key's service account", email, all.play.serviceAccount, account);
      }
      done.push(`Play ${label(account)}`);
    }
    if (platform !== "android") {
      const account = chosen(all, "apple");
      same("TEAM_ID in the Fastfile", constant("TEAM_ID"), account.id, account);
      same("ASC_ISSUER_ID in the Fastfile", constant("ASC_ISSUER_ID"), all.apple.issuerId, account);
      const project = read(path.join(MOBILE, "ios/Runner.xcodeproj/project.pbxproj")) ?? "";
      for (const [, team] of project.matchAll(/DEVELOPMENT_TEAM = "?([A-Z0-9]+)"?;/g)) same("DEVELOPMENT_TEAM in Xcode", team, account.id, account);
      done.push(`Apple ${label(account)}`);
    }
    return `✓ publishing as: ${done.join(" · ")}`;
  },
  list() {
    const rows = Object.entries(load()).map(([service, s]) => `${service.padEnd(10)} ${s.chosen ? `${label(s.chosen)} — confirmed ${s.date}: "${s.answer}"` : `not confirmed; seen: ${(s.seen ?? []).map(label).join(" · ")}`}`);
    return rows.join("\n") || "no accounts recorded yet";
  },
};

const [command, ...rest] = process.argv.slice(2);
const at = rest.indexOf("--answer");
const args = at < 0 ? rest : rest.slice(0, at);
try {
  if (!Object.hasOwn(commands, command ?? "")) stop(`usage: node scripts/accounts.mjs <${Object.keys(commands).join("|")}> … (see the top of the file)`);
  console.log(commands[command](args, { answer: at < 0 ? null : rest.slice(at + 1).join(" ") }));
} catch (e) {
  if (!(e instanceof Stop)) throw e;
  console.error(`STOP: ${e.message}`);
  process.exitCode = 1;
}
