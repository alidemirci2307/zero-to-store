// The wrong-account guard of user projects (RULES.md Section 12.8).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { SKILL, read, tempDir, write } from "./helpers.mjs";

const OWN = "1234567890123";
const COMPANY = "9876543210987";

function setup(t) {
  const root = tempDir(t, "zts hesap ığ ");
  fs.mkdirSync(path.join(root, "scripts"));
  fs.copyFileSync(path.join(SKILL, "assets/repo/scripts/accounts.mjs"), path.join(root, "scripts/accounts.mjs"));
  const run = (...args) => { const r = spawnSync(process.execPath, [path.join(root, "scripts/accounts.mjs"), ...args], { encoding: "utf8" }); return { code: r.status, out: r.stdout + r.stderr }; };
  const ok = (...args) => { const r = run(...args); assert.equal(r.code, 0, r.out); return r.out; };
  const stops = (re, ...args) => { const r = run(...args); assert.equal(r.code, 1, r.out); assert.match(r.out, /^STOP: /); assert.match(r.out, re); };
  const record = () => JSON.parse(read(path.join(root, "docs/accounts.json")));
  return { root, ok, stops, record, put: (f, text) => write(path.join(root, f), text) };
}
function twoAccounts(t) {
  const a = setup(t);
  a.ok("seen", "play", OWN, "Ali Demo");
  assert.match(a.ok("seen", "play", COMPANY, "Şirket A.Ş."), /2 accounts → ASK THE USER which one: Ali Demo \(\d+\) · Şirket A\.Ş\./);
  return a;
}

test("negative: with two accounts nothing passes before the user has answered", (t) => {
  const a = twoAccounts(t);
  a.stops(/ASK THE USER NOW: 2 play accounts are possible.*Do not guess/, "check", "play", OWN);
  a.stops(/ASK THE USER NOW/, "release", "android");
  a.stops(/user's own words/, "choose", "play", COMPANY);
  a.stops(/user's own words/, "choose", "play", COMPANY, "--answer", "  ");
  assert.equal(a.record().play.chosen, undefined);
});

test("happy: after the answer only that account passes, by address or id", (t) => {
  const a = twoAccounts(t);
  a.ok("choose", "play", COMPANY, "--answer", "şirket hesabından yayınla");
  assert.equal(a.record().play.answer, "şirket hesabından yayınla");
  a.ok("check", "play", `https://play.google.com/console/u/1/developers/${COMPANY}/app-list`);
  a.ok("check", "play", COMPANY);
  a.stops(/WRONG ACCOUNT: 1234567890123 is open, this project belongs to Şirket/, "check", "play", `https://play.google.com/console/u/0/developers/${OWN}/create-new-app`);
});

test("negative: /u/0, a name or an empty text do not say which account is open", (t) => {
  const a = twoAccounts(t);
  a.ok("choose", "play", OWN, "--answer", "mine");
  for (const where of ["https://play.google.com/console/u/0/", "Ali Demo", "123", `https://e.com/developers/${OWN}x/`]) a.stops(/does not say which play account/, "check", "play", where);
  a.stops(/an id is required/, "check", "play", "");
  a.stops(/an id is required/, "check", "play");
});

test("negative: a single visible account also needs the user's yes; an unseen one cannot be chosen", (t) => {
  const a = setup(t);
  a.stops(/no play account is confirmed yet/, "check", "play", OWN);
  a.ok("seen", "play", OWN, "Ali Demo");
  a.stops(/no play account is confirmed yet/, "check", "play", OWN);
  a.stops(/was not seen/, "choose", "play", COMPANY, "--answer", "yes");
  a.stops(/Team ID/, "seen", "apple", "abc", "Team");
});

test("edge: an account that appears later does not change the choice; the same one twice is one", (t) => {
  const a = setup(t);
  a.ok("seen", "apple", "A1B2C3D4E5", "Old name");
  a.ok("seen", "apple", "A1B2C3D4E5", "New name");
  assert.deepEqual(a.record().apple.seen, [{ id: "A1B2C3D4E5", name: "New name" }]);
  a.ok("choose", "apple", "A1B2C3D4E5", "--answer", "yes");
  assert.match(a.ok("seen", "apple", "ZZZZZ99999", "Customer"), /stays with New name/);
  a.ok("check", "apple", "A1B2C3D4E5");
});

test("negative: keys of another account stop the release, also after the user changed the account", (t) => {
  const a = twoAccounts(t);
  a.put("apps/mobile/fastlane/Fastfile", 'TEAM_ID = "A1B2C3D4E5"\nASC_ISSUER_ID = "issuer-1"\n');
  a.put("apps/mobile/fastlane/keys/play-service-account.json", JSON.stringify({ client_email: "release@own.iam", private_key: "TOP-SECRET" }));
  a.ok("choose", "play", OWN, "--answer", "own");
  a.stops(/not recorded: run "set"/, "release", "android");
  a.ok("set", "play", "serviceAccount", "release@own.iam");
  const out = a.ok("release", "android");
  assert.match(out, /publishing as: Play Ali Demo/);
  assert.doesNotMatch(out, /TOP-SECRET/);
  assert.match(a.ok("choose", "play", COMPANY, "--answer", "no, the company"), /keys must be replaced too/);
  a.stops(/service account is release@own\.iam, but this project belongs to Şirket/, "release", "android");
});

test("negative: Apple team, issuer and Xcode team must all be the confirmed one", (t) => {
  const a = setup(t);
  const fastfile = (team, issuer) => a.put("apps/mobile/fastlane/Fastfile", `TEAM_ID          = "${team}"      # CHANGE\nASC_ISSUER_ID    = "${issuer}"\n`);
  a.ok("seen", "apple", "A1B2C3D4E5", "Own");
  a.ok("choose", "apple", "A1B2C3D4E5", "--answer", "yes");
  a.ok("set", "apple", "issuerId", "issuer-1");
  fastfile("XXXXXXXXXX", "issuer-1");
  a.stops(/TEAM_ID in the Fastfile is XXXXXXXXXX/, "release", "ios");
  fastfile("A1B2C3D4E5", "issuer-2");
  a.stops(/ASC_ISSUER_ID in the Fastfile is issuer-2/, "release", "ios");
  fastfile("A1B2C3D4E5", "issuer-1");
  a.ok("release", "ios");
  a.put("apps/mobile/ios/Runner.xcodeproj/project.pbxproj", "DEVELOPMENT_TEAM = A1B2C3D4E5;\nDEVELOPMENT_TEAM = ZZZZZ99999;\n");
  a.stops(/DEVELOPMENT_TEAM in Xcode is ZZZZZ99999/, "release", "ios");
});

test("other services work the same way; a damaged record or an unknown command stops", (t) => {
  const a = setup(t);
  a.ok("seen", "github", "me", "Personal");
  a.ok("seen", "github", "my-org", "Company");
  a.stops(/2 github accounts/, "check", "github", "me");
  a.ok("choose", "github", "my-org", "--answer", "org");
  a.stops(/WRONG ACCOUNT/, "check", "github", "me");
  a.stops(/usage/, "constructor");
  a.put("docs/accounts.json", "{");
  a.stops(/damaged/, "check", "github", "my-org");
});
