// hub/secret.mjs — happy, edge and negative cases. The rule behind most of them: whatever goes
// wrong, the value never appears in the output and a wrong value is never stored.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { project, record, write, read, git } from "./helpers.mjs";

const KEY = "re_AbCd1234EfGh5678IjKl";
const PEM = `-----BEGIN PRIVATE KEY-----\n${"MIGTAgEAMBMGByqGSM49AgEGCCqGSM49AwEHBHkwdwIBAQQg".repeat(2)}\n-----END PRIVATE KEY-----\n`;
const SA = JSON.stringify({ type: "service_account", project_id: "demo-1", client_email: "rel@demo-1.iam.gserviceaccount.com", private_key: PEM });
const file = (key, accept) => ({ key, label: key, type: "file", accept });
const hidden = (r, ...values) => { for (const v of values) assert.ok(!r.out.includes(v), `output shows the secret: ${r.out}`); };
const fails = (r, re) => { assert.equal(r.code, 1, r.out); assert.match(r.out, re); };

test("happy: arm, Copy click, clip saves the value, hides it and empties the clipboard", (t) => {
  const p = project(t, { records: [record("resend")] });
  assert.equal(p.secret(["arm"]).code, 0);
  p.copy(`${KEY}\n`);
  const r = p.secret(["clip", "resend", "api_key"]);
  assert.equal(r.code, 0, r.out);
  hidden(r, KEY);
  assert.equal(p.slot("resend").values.api_key, KEY); // trailing newline trimmed
  assert.equal(p.clipboard(), "");
});

test("negative: clip without arm refuses and leaves the user's clipboard alone", (t) => {
  const p = project(t, { records: [record("resend")] });
  p.copy("a private note of the user");
  const r = p.secret(["clip", "resend", "api_key"]);
  fails(r, /run `arm` first/);
  hidden(r, "private note");
  assert.equal(p.clipboard(), "a private note of the user");
  assert.ok(!p.hasSlot("resend"));
});

test("edge: a clipboard tool that stays in the background (like xclip) does not hang arm", (t) => {
  const p = project(t);
  // Only a write stays; a read (-o) of an empty clipboard ends with an error
  for (const name of ["pbcopy", "xclip"]) write(path.join(p.bin, name), '#!/bin/sh\ncase "$*" in *-o*) exit 1 ;; esac\ncat > /dev/null\nsleep 20 &\n', { mode: 0o755 });
  const start = Date.now();
  assert.equal(p.secret(["arm"]).code, 0);
  assert.ok(Date.now() - start < 5000, "arm waited for the background process");
});

test("negative: a clipboard that cannot be emptied does not count as armed", (t) => {
  const p = project(t);
  p.copy("leftover-4711");
  for (const name of ["pbcopy", "xclip"]) write(path.join(p.bin, name), '#!/bin/sh\ncase "$*" in *-o*) echo "leftover-4711" ;; esac\n', { mode: 0o755 });
  const r = p.secret(["arm"]);
  fails(r, /could not be emptied/);
  hidden(r, "leftover-4711");
  assert.ok(!fs.existsSync(path.join(p.hub, "inbox/.armed")));
});

test("edge: an arm older than 10 minutes does not count", (t) => {
  const p = project(t, { records: [record("resend")] });
  p.secret(["arm"]);
  write(path.join(p.hub, "inbox/.armed"), String(Date.now() - 11 * 60_000));
  p.copy(KEY);
  fails(p.secret(["clip", "resend", "api_key"]), /run `arm` first/);
});

test("negative: the Copy click did not land; a second click still works", (t) => {
  const p = project(t, { records: [record("resend")] });
  p.secret(["arm"]);
  fails(p.secret(["clip", "resend", "api_key"]), /clipboard is still empty/);
  p.copy(KEY);
  assert.equal(p.secret(["clip", "resend", "api_key"]).code, 0);
});

for (const [name, value] of [["dots", "sk-ant-••••••••wXyZ"], ["stars", "****************"], ["ellipsis", "sk-proj-abc…9f2"], ["three dots", "re_12345...6789"]]) {
  test(`negative: a masked preview (${name}) is not stored`, (t) => {
    const p = project(t, { records: [record("k")] });
    p.secret(["arm"]); p.copy(value);
    const r = p.secret(["clip", "k", "api_key"]);
    fails(r, /masked preview/);
    hidden(r, value);
    assert.ok(!p.hasSlot("k"));
  });
}

test("negative: wrong format is refused with the hint, without echoing the value", (t) => {
  const p = project(t, { records: [record("k", { fields: [{ key: "api_key", label: "API key", type: "secret", pattern: "^re_", patternHint: "starts with re_" }] })] });
  const r = p.secret(["stdin", "k", "api_key"], { input: "sk_live_WRONGKEY123" });
  fails(r, /expected format \(starts with re_\)/);
  hidden(r, "WRONGKEY");
  assert.ok(!p.hasSlot("k"));
});

test("negative: a CLI error message on stdin is not stored as a key", (t) => {
  const p = project(t, { records: [record("k")] });
  fails(p.secret(["stdin", "k", "api_key"], { input: "Error: not logged in" }), /looks like a message/);
  fails(p.secret(["stdin", "k", "api_key"], { input: "\n" }), /value is empty/);
  assert.equal(p.secret(["stdin", "k", "api_key", "--spaces"], { input: "correct horse battery" }).code, 0);
});

test("negative: the same value in two secret fields is refused (happened in a real project)", (t) => {
  const p = project(t, { records: [record("ai", { fields: ["deepseek", "gemini"].map((key) => ({ key, label: key, type: "secret" })) })] });
  assert.equal(p.secret(["stdin", "ai", "deepseek"], { input: KEY }).code, 0);
  const r = p.secret(["stdin", "ai", "gemini"], { input: KEY });
  fails(r, /same value as "deepseek"/);
  hidden(r, KEY);
  assert.deepEqual(Object.keys(p.slot("ai").values), ["deepseek"]);
});

test("negative: an existing value is not overwritten without --force", (t) => {
  const p = project(t, { records: [record("db")] });
  p.secret(["gen", "db", "api_key"]);
  const first = p.slot("db").values.api_key;
  fails(p.secret(["gen", "db", "api_key"]), /already holds a value/);
  assert.equal(p.slot("db").values.api_key, first);
  p.secret(["gen", "db", "api_key", "--force"]);
  assert.notEqual(p.slot("db").values.api_key, first);
});

test("edge: gen length limits (15 no, 16 yes, 128 yes, 129 no, text no)", (t) => {
  const p = project(t);
  for (const [n, code] of [["15", 1], ["16", 0], ["128", 0], ["129", 1], ["abc", 1]]) assert.equal(p.secret(["gen", "x", "k", "--bytes", n, "--force"]).code, code, n);
  p.secret(["gen", "x", "k", "--hex", "--force"]);
  assert.match(p.slot("x").values.k, /^[0-9a-f]{64}$/);
});

test("happy: a fresh download is found by pattern, moved and described without the key", (t) => {
  const p = project(t, { records: [record("play", { fields: [file("json", ".json")] })] });
  const src = write(path.join(p.downloads, "demo-1-abc.json"), SA);
  const r = p.secret(["file", "play", "json", "demo-*.json"]);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /service account rel@demo-1/);
  hidden(r, "MIGTAgEA");
  assert.ok(!fs.existsSync(src));
  const stored = path.join(p.root, p.slot("play").files.json.path);
  assert.equal(fs.statSync(stored).mode & 0o777, 0o600);
});

test("negative: old, partial and ambiguous downloads are not picked", (t) => {
  const p = project(t, { records: [record("asc", { fields: [file("p8", ".p8")] })] });
  const old = write(path.join(p.downloads, "AuthKey_OLD.p8"), PEM);
  const past = new Date(Date.now() - 3600_000);
  fs.utimesSync(old, past, past);
  fails(p.secret(["file", "asc", "p8", "AuthKey_*.p8"]), /no file matching/);
  write(path.join(p.downloads, "AuthKey_NEW.p8.crdownload"), "part");
  fails(p.secret(["file", "asc", "p8", "AuthKey_*.p8"]), /not finished yet/);
  write(path.join(p.downloads, "AuthKey_A.p8"), PEM);
  write(path.join(p.downloads, "AuthKey_A (1).p8"), PEM);
  fails(p.secret(["file", "asc", "p8", "AuthKey_*.p8"]), /several fresh files match/);
});

test("edge: the user's own file is copied, not moved, unless --move is given", (t) => {
  const p = project(t, { records: [record("asc", { fields: [file("p8", ".p8")] })] });
  const own = write(path.join(p.root, "mine", "AuthKey_Q.p8"), PEM);
  assert.equal(p.secret(["file", "asc", "p8", own]).code, 0);
  assert.ok(fs.existsSync(own));
  assert.equal(p.secret(["file", "asc", "p8", own, "--force", "--move"]).code, 0);
  assert.ok(!fs.existsSync(own));
});

test("negative: files that are not what they claim to be", (t) => {
  const p = project(t, { records: [record("f", { fields: [file("json", ".json"), file("p8", ".p8"), file("any")] })] });
  const put = (key, name, text) => p.secret(["file", "f", key, write(path.join(p.root, "in", name), text)]);
  fails(put("json", "a.json", "<html>Sign in</html>"), /not valid JSON/);
  fails(put("json", "b.json", JSON.stringify({ type: "service_account", client_email: "x" })), /without a private key/);
  fails(put("p8", "c.p8", "hello"), /does not contain a private key/);
  fails(put("p8", "d.json", SA), /is not a \.p8 file/);
  fails(put("any", "e.jks", "text"), /not a keystore/);
  fails(put("any", "f.bin", ""), /empty/);
  fails(p.secret(["file", "f", "any", "nope.txt"]), /file not found/);
  assert.ok(!p.hasSlot("f"));
});

test("negative: wrong ids, fields, types, closed and broken records", (t) => {
  const p = project(t, { records: [record("k", { fields: [{ key: "api_key", label: "a", type: "secret" }, file("doc")] }), record("done", { status: "processed" })] });
  write(path.join(p.hub, "needs/broken.json"), "{");
  const put = (id, key) => p.secret(["stdin", id, key], { input: KEY });
  fails(put("../x", "api_key"), /lowercase letters/);
  fails(put("k", "nope"), /no field "nope" \(it has: api_key, doc\)/);
  fails(put("k", "doc"), /use the `file` command/);
  fails(put("done", "api_key"), /already closed/);
  fails(put("broken", "api_key"), /not valid JSON/);
  fails(p.secret(["stdin", "k", "api_key", KEY], { input: "" }), /never passed on the command line/);
  fails(p.secret(["env", "k", ".env", "A=constructor"]), /nothing is stored/); // not Object.prototype
});

test("happy + edge: env adds, replaces, quotes and keeps the other lines", (t) => {
  const p = project(t);
  write(path.join(p.root, ".env"), "KEEP=1\nTOKEN=old\n");
  p.secret(["stdin", "a", "k", "--spaces"], { input: 'p"a$s \\w' });
  const r = p.secret(["env", "a", ".env", "TOKEN=k", "MODE==dev"]);
  assert.equal(r.code, 0, r.out);
  hidden(r, 'p"a$s');
  assert.equal(read(path.join(p.root, ".env")), 'KEEP=1\nTOKEN="p\\"a\\$s \\\\w"\nMODE=dev\n');
  assert.equal(fs.statSync(path.join(p.root, ".env")).mode & 0o777, 0o600);
});

test("negative: env and place refuse files git would commit, and paths outside the project", (t) => {
  const p = project(t);
  p.secret(["gen", "a", "k"]);
  fails(p.secret(["env", "a", "config.env", "T=k"]), /not gitignored/);
  fails(p.secret(["place", "a", "k", "../out.txt"]), /outside the project/);
  fails(p.secret(["place", "a", "k", "/etc/zts-test"]), /outside the project/);
  write(path.join(p.root, ".env"), "X=1\n");
  git(p.root, "add", "-f", ".env"); // ignored but already tracked: still a leak
  fails(p.secret(["env", "a", ".env", "T=k"]), /not gitignored/);
  const r = p.secret(["place", "a", "k", "keys/k.txt", "--allow-tracked"]);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /will be committed/);
  fails(p.secret(["place", "a", "k", "keys/k.txt", "--allow-tracked"]), /already exists/);
});

test("edge: a symlink inside the project cannot lead a secret out of it", (t) => {
  const p = project(t, { gitignore: "hub/inbox/\nlink/\nlink\n" });
  p.secret(["gen", "a", "k"]);
  fs.symlinkSync(p.downloads, path.join(p.root, "link"));
  fails(p.secret(["place", "a", "k", "link/k.txt"]), /outside the project/);
});

test("happy: pipe hands the value to a command's stdin and masks every echo of it", (t) => {
  const p = project(t);
  p.secret(["stdin", "a", "k"], { input: KEY });
  const b64 = Buffer.from(KEY).toString("base64");
  const r = p.secret(["pipe", "a", "k", "--", "sh", "-c", `v=$(cat); echo "raw $v"; printf %s "$v" | base64; echo "err $v" >&2; printf %s "$v" > got.txt`]);
  assert.equal(r.code, 0, r.out);
  hidden(r, KEY, b64);
  assert.match(r.out, /raw •••/);
  assert.equal(read(path.join(p.root, "got.txt")), KEY);
});

test("edge: a key file is masked line by line, binary files need --base64", (t) => {
  const p = project(t, { records: [record("f", { fields: [file("p8"), file("jks")] })] });
  p.secret(["file", "f", "p8", write(path.join(p.root, "in/a.p8"), PEM)]);
  p.secret(["file", "f", "jks", write(path.join(p.root, "in/b.jks"), Buffer.from("feedfeed000000ff", "hex"))]);
  const r = p.secret(["run", "f", "KEY_FILE=p8", "--", "sh", "-c", 'cat "$KEY_FILE"']);
  assert.equal(r.code, 0);
  hidden(r, "MIGTAgEA");
  fails(p.secret(["pipe", "f", "jks", "--", "cat"]), /binary file; add --base64/);
  p.secret(["pipe", "f", "jks", "--base64", "--", "sh", "-c", "cat > b64.txt"]);
  assert.equal(read(path.join(p.root, "b64.txt")), "/u3+7QAAAP8=");
});

test("negative: run passes on the command's failure and explains a missing command", (t) => {
  const p = project(t);
  p.secret(["gen", "a", "k"]);
  assert.equal(p.secret(["run", "a", "K=k", "--", "sh", "-c", "exit 7"]).code, 7);
  fails(p.secret(["run", "a", "K=k", "--", "no-such-cmd"]), /command not found: no-such-cmd/);
  fails(p.secret(["run", "a", "K=k"]), /put the command after/);
  fails(p.secret(["run", "a", "K=missing", "--", "true"]), /nothing is stored/);
  fails(p.secret(["run", "a", "9K=k", "--", "true"]), /not a valid variable name/);
});

test("show: plain answers in full, secrets as facts, pasted keys in notes hidden", (t) => {
  const p = project(t, { records: [record("s", { fields: [{ key: "email", label: "e", type: "text" }, { key: "api_key", label: "a", type: "secret" }] })] });
  write(path.join(p.hub, "inbox/s.json"), JSON.stringify({ values: { email: "a@example.com", api_key: KEY }, files: {}, note: `requirements are fine, key ${KEY}` }));
  const r = p.secret(["show", "s"]);
  assert.match(r.out, /email: a@example.com/);
  assert.match(r.out, /requirements are fine/);
  hidden(r, KEY);
  assert.match(p.secret(["show", "nothing-here"]).out, /nothing is stored/);
});

test("clean deletes values and files; a second clean is harmless", (t) => {
  const p = project(t, { records: [record("f", { fields: [file("p8")] })] });
  p.secret(["file", "f", "p8", write(path.join(p.root, "in/a.p8"), PEM)]);
  assert.equal(p.secret(["clean", "f"]).code, 0);
  assert.ok(!p.hasSlot("f") && !fs.existsSync(path.join(p.hub, "inbox/files/f")));
  assert.equal(p.secret(["clean", "f"]).code, 0);
});

test("edge: the inbox ignores itself even without a root .gitignore", (t) => {
  const p = project(t, { gitignore: "" });
  p.secret(["gen", "a", "k"]);
  assert.ok(!git(p.root, "status", "--porcelain", "-uall").includes("hub/inbox"));
});

test("usage: no command prints help, an unknown one fails", (t) => {
  const p = project(t);
  assert.equal(p.secret([]).code, 0);
  fails(p.secret(["reveal", "a", "k"]), /unknown command: reveal/);
  fails(p.secret(["gen", "a", "k", "--print"]), /unknown flag --print/);
});
