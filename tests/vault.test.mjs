// Encrypted backup of the release files: secret.mjs backup / recovery / restore.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { project, write, read, git } from "./helpers.mjs";

const IGNORE = read(new URL("../skills/zero-to-store/assets/repo/gitignore", import.meta.url).pathname.replace(/%20/g, " "));
const KEYSTORE = Buffer.from("feedfeed00ff10", "hex");
const FILES = { "apps/mobile/fastlane/keys/AuthKey_A.p8": "PRIVATE-P8", "apps/mobile/android/key.properties": "storePassword=hunter2\n", "apps/mobile/fastlane/testers.txt": "jane@example.com\n" };
const box = "secrets/release-files.enc";

function setup(t) {
  const p = project(t, { gitignore: IGNORE });
  for (const [f, text] of Object.entries(FILES)) write(path.join(p.root, f), text);
  write(path.join(p.root, "apps/mobile/android/keys/upload-keystore.jks"), KEYSTORE);
  write(path.join(p.root, "apps/mobile/fastlane/keys/README.md"), "about the keys");
  return { ...p, at: (f) => path.join(p.root, f), json: () => JSON.parse(read(path.join(p.root, box))) };
}
const ok = (r) => { assert.equal(r.code, 0, r.out); return r.out; };
const fails = (r, re) => { assert.equal(r.code, 1, r.out); assert.match(r.out, re); };
// What the user does: the first command copies the key, the password manager keeps it
const saveKey = (p) => { ok(p.secret(["recovery"])); return p.clipboard(); };

describe("release file backup", () => {
  it("happy: encrypted copy can be committed, plain files cannot; a new computer gets them back", (t) => {
    const p = setup(t);
    assert.match(ok(p.secret(["backup"])), /4 release file\(s\) encrypted[\s\S]*NEW RECOVERY KEY/);
    const key = saveKey(p);
    p.copy(key);
    assert.match(ok(p.secret(["recovery", "--check"])), /saved recovery key is right/);
    assert.ok(!fs.existsSync(path.join(p.hub, "inbox/recovery-key")), "the local copy is gone");
    git(p.root, "add", "-A");
    const tracked = git(p.root, "ls-files");
    assert.match(tracked, /secrets\/release-files\.enc/);
    assert.match(tracked, /fastlane\/keys\/README\.md/);
    assert.doesNotMatch(tracked, /\.p8|key\.properties|\.jks|testers\.txt|recovery-key/);
    for (const text of ["PRIVATE-P8", "hunter2", "jane@"]) assert.ok(!read(p.at(box)).includes(text));
    fs.rmSync(p.at("apps"), { recursive: true });
    p.copy(`${key}\n`);
    assert.match(ok(p.secret(["restore"])), /4 release file\(s\) restored/);
    for (const [f, text] of Object.entries(FILES)) assert.equal(read(p.at(f)), text);
    assert.deepEqual(fs.readFileSync(p.at("apps/mobile/android/keys/upload-keystore.jks")), KEYSTORE);
    assert.equal(fs.statSync(p.at("apps/mobile/android/key.properties")).mode & 0o777, 0o600);
    assert.equal(p.clipboard(), "", "the recovery key does not stay in the clipboard");
  });

  it("edge: later backups work without the recovery key and the old key still opens them", (t) => {
    const p = setup(t);
    p.secret(["backup"]);
    const key = saveKey(p);
    p.copy(key); p.secret(["recovery", "--check"]);
    write(p.at("apps/mobile/fastlane/keys/new.json"), "NEW");
    assert.doesNotMatch(ok(p.secret(["backup"])), /RECOVERY KEY/);
    fs.rmSync(p.at("apps"), { recursive: true });
    p.copy(key);
    ok(p.secret(["restore"]));
    assert.equal(read(p.at("apps/mobile/fastlane/keys/new.json")), "NEW");
  });

  it("negative: wrong, foreign and half-copied keys open nothing and delete nothing", (t) => {
    const p = setup(t);
    p.secret(["backup"]);
    const key = saveKey(p);
    const other = setup(t);
    other.secret(["backup"]);
    const foreign = saveKey(other);
    for (const [text, re] of [["my shopping list", /not a recovery key/], [key.slice(0, -4), /not a recovery key/], ["", /not a recovery key/], [foreign, /does not belong to this project/]]) {
      for (const args of [["recovery", "--check"], ["restore"]]) {
        p.copy(text);
        const r = p.secret(args);
        fails(r, re);
        if (text) assert.ok(!r.out.includes(text.slice(0, 20)) || text.startsWith("zts-recovery-") && !r.out.includes(text), "nothing from the clipboard is shown");
      }
    }
    assert.ok(fs.existsSync(path.join(p.hub, "inbox/recovery-key")), "the key stays until the user has proven the copy");
  });

  it("negative: a changed backup is refused", (t) => {
    const p = setup(t);
    p.secret(["backup"]);
    const key = saveKey(p);
    const good = p.json();
    const flip = (s) => (s[0] === "A" ? "B" : "A") + s.slice(1);
    for (const field of ["data", "tag", "iv"]) {
      fs.writeFileSync(p.at(box), JSON.stringify({ ...good, [field]: flip(good[field]) }));
      p.copy(key);
      fails(p.secret(["restore", "--force"]), /damaged or was changed/);
    }
    fs.writeFileSync(p.at(box), "{");
    p.copy(key);
    fails(p.secret(["restore"]), /not found or damaged/);
  });

  it("negative: a backup made by an attacker cannot write outside the release paths", async (t) => {
    const p = setup(t);
    p.secret(["backup"]);
    const key = saveKey(p);
    // Whoever can push to the repo knows the public half: let the tool itself pack a foreign path …
    write(p.at("evil.sh"), "echo pwned");
    write(path.join(p.hub, "config.json"), JSON.stringify({ backup: ["evil.sh"] }));
    ok(p.secret(["backup"]));
    // … and restore on a computer whose settings do not list it
    fs.rmSync(path.join(p.hub, "config.json"));
    fs.rmSync(p.at("evil.sh"));
    p.copy(key);
    fails(p.secret(["restore", "--force"]), /files that do not belong in it \(evil\.sh\)/);
    assert.ok(!fs.existsSync(p.at("evil.sh")));
  });

  it("negative: a recovery key swapped in the repo file is refused, so the next backup cannot be read by a stranger", (t) => {
    const p = setup(t);
    ok(p.secret(["backup"]));
    const key = saveKey(p);
    const good = read(p.at(box));
    const stranger = crypto.generateKeyPairSync("x25519").publicKey.export({ format: "der", type: "spki" }).subarray(-32).toString("base64url");
    for (const text of [JSON.stringify({ ...JSON.parse(good), recipient: stranger }), "{"]) {
      write(p.at(box), text);
      fails(p.secret(["backup"]), /somebody else's key/);
      assert.equal(read(p.at(box)), text, "nothing was written");
    }
    write(p.at(box), JSON.stringify({ ...JSON.parse(good), recipient: stranger }));
    assert.match(p.status().out, /somebody else's key/);
    p.copy(key);
    fails(p.secret(["recovery", "--check"]), /does not belong to this project/);
    write(p.at(box), good);
    ok(p.secret(["backup"]));
  });

  it("edge: another computer makes backups only after the recovery key was proven there; --force starts again", (t) => {
    const p = setup(t);
    p.secret(["backup"]);
    const key = saveKey(p);
    const forget = () => fs.rmSync(p.at(".git/zero-to-store-recovery-id"));
    forget();
    fails(p.secret(["backup"]), /does not know the recovery key/);
    p.copy(key);
    ok(p.secret(["recovery", "--check"]));
    assert.doesNotMatch(ok(p.secret(["backup"])), /NEW RECOVERY KEY/);
    forget();
    p.copy(key);
    ok(p.secret(["restore"]));
    ok(p.secret(["backup"]));
    assert.match(ok(p.secret(["backup", "--force"])), /NEW RECOVERY KEY/);
    p.copy(key);
    fails(p.secret(["restore"]), /does not belong to this project/);
    p.copy(saveKey(p));
    ok(p.secret(["restore"]));
  });

  it("edge: works without git; the inbox is made when it is missing and is never committed", (t) => {
    const p = project(t, { repo: false });
    write(path.join(p.root, "apps/mobile/fastlane/keys/AuthKey_A.p8"), "PRIVATE-P8");
    assert.ok(!fs.existsSync(path.join(p.hub, "inbox")));
    ok(p.secret(["backup"]));
    assert.equal(read(path.join(p.hub, "inbox/.gitignore")).includes("*"), true);
    ok(p.secret(["backup"]));
  });

  it("edge: different local files are kept unless --force is given; equal ones are fine", (t) => {
    const p = setup(t);
    p.secret(["backup"]);
    const key = saveKey(p);
    p.copy(key);
    ok(p.secret(["restore"]));
    write(p.at("apps/mobile/fastlane/testers.txt"), "newer list\n");
    p.copy(key);
    fails(p.secret(["restore"]), /exist here and are different: apps\/mobile\/fastlane\/testers\.txt/);
    assert.equal(read(p.at("apps/mobile/fastlane/testers.txt")), "newer list\n");
    p.copy(key);
    ok(p.secret(["restore", "--force"]));
    assert.equal(read(p.at("apps/mobile/fastlane/testers.txt")), FILES["apps/mobile/fastlane/testers.txt"]);
  });

  it("status: no backup, unsaved key, stale backup and plain keys in git are reported; a clean project is quiet", (t) => {
    const p = setup(t);
    assert.match(p.status().out, /no encrypted backup/);
    p.secret(["backup"]);
    assert.match(p.status().out, /recovery key is still on this computer/);
    p.copy(saveKey(p)); p.secret(["recovery", "--check"]);
    assert.doesNotMatch(p.status().out, /backup|recovery key/);
    write(p.at("apps/mobile/fastlane/keys/AuthKey_A.p8"), "ROTATED");
    assert.match(p.status().out, /changed since the last backup: apps\/mobile\/fastlane\/keys\/AuthKey_A\.p8/);
    git(p.root, "add", "-f", "apps/mobile/android/key.properties");
    assert.match(p.status().out, /1 release file\(s\) are in git in plain form/);
    assert.doesNotMatch(project(t).status().out, /release file/);
  });

  it("negative: backup without files, recovery after it was deleted", (t) => {
    const p = project(t);
    fails(p.secret(["backup"]), /no release files yet/);
    fails(p.secret(["recovery"]), /not on this computer any more/);
    fails(p.secret(["recovery", "--check"]), /does not exist yet|not a recovery key/);
  });
});
