// Encrypted copy of the release files (keystore, store keys, tester list): secrets/release-files.enc.
// It may be committed; the plain files stay out of git (RULES.md Section 12.5).
// It is sealed for a recovery key that only the user keeps (X25519, HKDF-SHA256, AES-256-GCM). Later
// backups need just the public half, so the recovery key never has to come back to this computer.
// The public half is remembered on this computer, never taken from the file in the repo: whoever can
// push could put their own key there and read the next backup.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { readJson, ensureInbox } from "./needs.mjs";
import { SecretError } from "./secret-checks.mjs";

const M = "apps/mobile/";
const RELEASE_FILES = [`${M}fastlane/keys`, `${M}android/keys`, `${M}android/key.properties`, `${M}fastlane/testers.txt`, `${M}fastlane/beta_review_info.json`];
const PRIVATE_DER = Buffer.from("302e020100300506032b656e04220420", "hex"); // PKCS#8 and SPKI headers of raw X25519 keys
const PUBLIC_DER = Buffer.from("302a300506032b656e032100", "hex");
const PREFIX = "zts-recovery-";
const INFO = "zero-to-store release files v1";
const FOREIGN = "secrets/release-files.enc is damaged or locked with somebody else's key: do not commit or use it. Find out who changed it (git log -- secrets/release-files.enc) and get the last good version back from git";
const fail = (message) => { throw new SecretError(message); };
const b64 = (buf) => buf.toString("base64url");
const raw = (text) => Buffer.from(String(text ?? ""), "base64url");
const publicOf = (bytes) => crypto.createPublicKey({ key: Buffer.concat([PUBLIC_DER, bytes]), format: "der", type: "spki" });
const bytesOf = (key) => (key.type === "public" ? key : crypto.createPublicKey(key)).export({ format: "der", type: "spki" }).subarray(-32);
const digest = (salt, buf) => crypto.createHash("sha256").update(salt).update(buf).digest("base64url");

function privateOf(recovery) {
  const text = String(recovery ?? "").trim();
  const bytes = raw(text.slice(PREFIX.length));
  if (!text.startsWith(PREFIX) || bytes.length !== 32) fail(`that is not a recovery key; it starts with "${PREFIX}". Copy it from the password manager and try again`);
  return crypto.createPrivateKey({ key: Buffer.concat([PRIVATE_DER, bytes]), format: "der", type: "pkcs8" });
}

const cipherKey = (mine, theirs, from, to) => Buffer.from(crypto.hkdfSync("sha256", crypto.diffieHellman({ privateKey: mine, publicKey: theirs }), Buffer.concat([from, to]), INFO, 32));

export function createVault({ hub, root }) {
  const box = path.join(root, "secrets", "release-files.enc");
  const recoveryFile = path.join(hub, "inbox", "recovery-key"); // only until the user has saved it
  // Inside .git, because a pull can overwrite ignored files but never anything in there
  const pinFile = () => {
    try { return path.join(path.resolve(root, execFileSync("git", ["-C", root, "rev-parse", "--git-common-dir"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim()), "zero-to-store-recovery-id"); } catch { return path.join(hub, "inbox", "recovery-id"); }
  };
  const pinned = () => { const f = pinFile(); return fs.existsSync(f) ? fs.readFileSync(f, "utf8").trim() : null; };
  const pin = (recipient) => { ensureInbox(path.join(hub, "inbox")); fs.writeFileSync(pinFile(), `${recipient}\n`, { mode: 0o600 }); };
  const wanted = () => [...RELEASE_FILES, ...(readJson(path.join(hub, "config.json"), {}).backup ?? [])];
  const allowed = (rel) => !path.isAbsolute(rel) && !rel.split(/[\\/]/).includes("..") && wanted().some((w) => rel === w || rel.startsWith(`${w}/`));

  // The release files that exist on this computer, as project paths with /
  function present() {
    const walk = (rel) => {
      const abs = path.join(root, rel);
      if (!fs.existsSync(abs)) return [];
      if (fs.statSync(abs).isFile()) return [rel];
      return fs.readdirSync(abs).filter((n) => !n.startsWith(".") && n !== "README.md").flatMap((n) => walk(`${rel}/${n}`));
    };
    return wanted().flatMap(walk);
  }

  // force: the recovery key is lost, so start again with a new one
  function backup({ force = false } = {}) {
    const files = present();
    if (!files.length) fail("there are no release files yet");
    let recipient = force ? null : pinned();
    if (!recipient && !force && fs.existsSync(box)) fail("this computer does not know the recovery key of secrets/release-files.enc yet. The user copies it from the password manager, then: node hub/secret.mjs recovery --check. If it is lost: backup --force makes a new one");
    if (recipient && fs.existsSync(box) && readJson(box)?.recipient !== recipient) fail(FOREIGN);
    const first = !recipient;
    if (first) {
      const { privateKey } = crypto.generateKeyPairSync("x25519");
      recipient = b64(bytesOf(privateKey));
      ensureInbox(path.dirname(recoveryFile));
      fs.writeFileSync(recoveryFile, PREFIX + b64(privateKey.export({ format: "der", type: "pkcs8" }).subarray(-32)), { mode: 0o600 });
    }
    const to = raw(recipient);
    const eph = crypto.generateKeyPairSync("x25519");
    const from = bytesOf(eph.publicKey);
    const iv = crypto.randomBytes(12);
    const salt = b64(crypto.randomBytes(16));
    const contents = files.map((f) => [f, fs.readFileSync(path.join(root, f))]);
    const cipher = crypto.createCipheriv("aes-256-gcm", cipherKey(eph.privateKey, publicOf(to), from, to), iv);
    const data = Buffer.concat([cipher.update(JSON.stringify(contents.map(([f, buf]) => [f, buf.toString("base64")]))), cipher.final()]);
    const out = { v: 1, created: new Date().toISOString(), recipient, salt, files: Object.fromEntries(contents.map(([f, buf]) => [f, digest(salt, buf)])), from: b64(from), iv: b64(iv), tag: b64(cipher.getAuthTag()), data: b64(data) };
    fs.mkdirSync(path.dirname(box), { recursive: true });
    fs.writeFileSync(box, `${JSON.stringify(out, null, 1)}\n`);
    pin(recipient);
    return `${files.length} release file(s) encrypted into secrets/release-files.enc; commit it.${first ? "\nNEW RECOVERY KEY: the user must save it now (record keystore-backup): node hub/secret.mjs recovery" : ""}`;
  }

  // For the user: recovery key -> clipboard -> password manager
  function recoveryToClipboard(clipboard) {
    if (!fs.existsSync(recoveryFile)) fail("the recovery key is not on this computer any more; it is in your password manager");
    clipboard.write(fs.readFileSync(recoveryFile, "utf8"));
    return "Recovery key copied. Save it in your password manager now. Then type this command, copy the key from the password manager and only then press Enter: node hub/secret.mjs recovery --check";
  }

  // Proves that the saved copy is the right one; only then the local copy is deleted
  function checkRecovery(text) {
    const saved = readJson(box) ?? fail("secrets/release-files.enc does not exist yet; run `backup` first");
    if (b64(bytesOf(privateOf(text))) !== saved.recipient) fail("this recovery key does not belong to this project's backup; nothing was deleted");
    pin(saved.recipient);
    fs.rmSync(recoveryFile, { force: true });
    return "the saved recovery key is right; the copy on this computer was deleted";
  }

  function restore(text, { force = false } = {}) {
    const saved = readJson(box) ?? fail("secrets/release-files.enc not found or damaged");
    const mine = privateOf(text);
    const to = bytesOf(mine);
    if (b64(to) !== saved.recipient) fail("this recovery key does not belong to this project's backup");
    let files;
    try {
      const d = crypto.createDecipheriv("aes-256-gcm", cipherKey(mine, publicOf(raw(saved.from)), raw(saved.from), to), raw(saved.iv));
      d.setAuthTag(raw(saved.tag));
      files = JSON.parse(Buffer.concat([d.update(raw(saved.data)), d.final()]).toString("utf8"));
    } catch { fail("the backup is damaged or was changed; get an older version of secrets/release-files.enc from git"); }
    // Anyone who can write to the repo can create a backup, so only the known release paths are written
    const odd = files.map(([f]) => f).filter((f) => !allowed(f));
    if (odd.length) fail(`the backup contains files that do not belong in it (${odd.join(", ")}); nothing was restored`);
    const differs = files.filter(([f, data]) => { const p = path.join(root, f); return fs.existsSync(p) && !fs.readFileSync(p).equals(Buffer.from(data, "base64")); }).map(([f]) => f);
    if (differs.length && !force) fail(`these files exist here and are different: ${differs.join(", ")}. Add --force to replace them`);
    for (const [f, data] of files) {
      const p = path.join(root, f);
      fs.mkdirSync(path.dirname(p), { recursive: true });
      fs.writeFileSync(p, Buffer.from(data, "base64"), { mode: 0o600 });
    }
    pin(saved.recipient);
    return `${files.length} release file(s) restored`;
  }

  // For --status: what is wrong with the release files, in plain words
  function problems() {
    const files = present();
    const out = [];
    if (fs.existsSync(recoveryFile)) out.push("the recovery key is still on this computer: the user has not saved and checked it yet (record keystore-backup)");
    if (!files.length) return out;
    let tracked = [];
    try { tracked = execFileSync("git", ["-C", root, "ls-files", "--", ...files], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).split("\n").filter(Boolean); } catch { /* not a git repository */ }
    if (tracked.length) out.push(`${tracked.length} release file(s) are in git in plain form (${tracked[0]}${tracked.length > 1 ? ", …" : ""}): whoever can read the repo can publish the app (RULES.md Section 12.5)`);
    const saved = readJson(box);
    if (!saved) out.push("the release files have no encrypted backup -> node hub/secret.mjs backup");
    else if (pinned() && saved.recipient !== pinned()) out.push(FOREIGN);
    else {
      const old = files.filter((f) => saved.files?.[f] !== digest(saved.salt, fs.readFileSync(path.join(root, f))));
      if (old.length) out.push(`changed since the last backup: ${old.join(", ")} -> node hub/secret.mjs backup`);
    }
    return out;
  }

  return { backup, recoveryToClipboard, checkRecovery, restore, problems };
}
