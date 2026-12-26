// Who does it? Claude by default; the user only with a reason. Plus the submission rules.
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createNeeds, ONLY_USER } from "../skills/zero-to-store/assets/project-hub/lib/needs.mjs";
import { project, record, write } from "./helpers.mjs";

const secret = (key, extra) => ({ key, label: key, type: "secret", ...extra });
const confirm = { key: "ok", label: "ok", type: "confirm" };
const open = (p) => createNeeds({ hub: p.hub, root: p.root });
const statusOf = (p, id) => open(p).load().find((n) => n.id === id).status;

test("a pending record without a reason is Claude's own job", (t) => {
  const p = project(t, { records: [record("a"), record("b", { onlyUser: "sign-in", fields: [confirm] })] });
  assert.equal(statusOf(p, "a"), "claude");
  assert.equal(statusOf(p, "b"), "pending");
  const s = p.status();
  assert.match(s.out, /CLAUDE — do these yourself.*: 1\n {2}- a /);
  assert.match(s.out, /only the user can do these: 1\n {2}- b .*\(sign-in\)/);
});

test("edge: a value Claude fetched keeps the record in Claude's court, a user's submission is 'submitted'", (t) => {
  const p = project(t, { records: [record("a"), record("b", { onlyUser: "owner-info", fields: [{ key: "mail", label: "m", type: "text" }] })] });
  p.secret(["gen", "a", "api_key"]);
  open(p).submit("b", { values: { mail: "x@example.com" } });
  assert.equal(statusOf(p, "a"), "claude");
  assert.equal(statusOf(p, "b"), "submitted");
  assert.match(p.status().out, /a \[medium\] a {2}-> value is in the inbox/);
});

test("edge: a rejected record goes back to the user even without a reason (old projects)", (t) => {
  assert.equal(statusOf(project(t, { records: [record("a", { status: "rejected" })] }), "a"), "rejected");
});

test("negative: 'needs the user's approval' is not a reason", (t) => {
  const p = project(t, { records: [record("a", { onlyUser: "approval", fields: [confirm] })] });
  const s = p.status();
  assert.equal(s.code, 1);
  assert.match(s.out, /"approval" is not a reason.*ask once in the setup batch, then do it yourself/);
});

for (const reason of ONLY_USER) {
  test(`asking the user for a key with reason "${reason}" is ${reason === "no-access" ? "allowed" : "refused"}`, (t) => {
    const s = project(t, { records: [record("a", { onlyUser: reason })] }).status();
    assert.equal(s.code, reason === "no-access" ? 0 : 1);
    if (reason !== "no-access") assert.match(s.out, /asks the user for a key \(api_key\)/);
  });
}

test("a key file counts as a key, a logo does not, closed records are left alone", (t) => {
  const f = (accept) => ({ key: "f", label: "f", type: "file", accept });
  const code = (need) => project(t, { records: [record("a", need)] }).status().code;
  assert.equal(code({ onlyUser: "account", fields: [f(".p8")] }), 1);
  assert.equal(code({ onlyUser: "account", fields: [f(".png,.JSON")] }), 1);
  assert.equal(code({ onlyUser: "owner-info", fields: [f(".png,.svg")] }), 0);
  assert.equal(code({ onlyUser: "account", status: "processed" }), 0);
});

test("submit: valid, missing, wrong format, wrong option, unknown and closed", (t) => {
  const p = project(t, { records: [
    record("a", { fields: [{ key: "id", label: "ID", type: "text", pattern: "^[A-Z0-9]{10}$" }, { key: "dir", label: "Dir", type: "select", options: [{ value: "x", label: "X" }] }, { ...confirm, required: false }] }),
    record("closed", { status: "processed" }),
  ] });
  const n = open(p);
  const go = (values, id = "a") => n.submit(id, { values })[0];
  assert.equal(go({ id: "ABCDE12345", dir: "x" }), 200);
  assert.equal(go({ id: "ABCDE1234", dir: "x" }), 400); // one short
  assert.equal(go({ id: "ABCDE123456", dir: "x" }), 400); // one long
  assert.equal(go({ id: "ABCDE12345", dir: "y" }), 400);
  assert.equal(go({ dir: "x" }), 400);
  assert.equal(go({}, "nope"), 404);
  assert.equal(go({ api_key: "x" }, "closed"), 409);
});

test("negative: a form with the same value in two secret fields is refused and nothing is written", (t) => {
  const p = project(t, { records: [record("ai", { onlyUser: "no-access", fields: [secret("gemini"), secret("deepseek")] })] });
  const [code, msg] = open(p).submit("ai", { values: { gemini: "same-value-1", deepseek: "same-value-1" } });
  assert.equal(code, 400);
  assert.match(msg, /same value as "gemini"/);
  assert.ok(!msg.includes("same-value-1"));
  assert.ok(!p.hasSlot("ai"));
});

test("status warns about values left behind, stray values and a readable inbox", (t) => {
  const p = project(t, { records: [record("a")] });
  p.secret(["gen", "a", "api_key"]);
  p.secret(["gen", "stray", "k"]);
  p.update("a", { status: "processed" });
  let s = p.status().out;
  assert.match(s, /! a: closed, but hub\/inbox still holds its values/);
  assert.match(s, /! stray: value in hub\/inbox without a record/);
  assert.match(s, /does not block reading hub\/inbox/);
  p.secret(["clean", "a"]); p.secret(["clean", "stray"]);
  write(path.join(p.root, ".claude/settings.json"), JSON.stringify({ permissions: { deny: ["Read(**/hub/inbox/**)"] } }));
  s = p.status();
  assert.equal(s.code, 0);
  assert.doesNotMatch(s.out, /^!/m);
});

test("edge: an unreadable record is reported and does not hide the others", (t) => {
  const p = project(t, { records: [record("a")] });
  write(path.join(p.hub, "needs/bad.json"), "{ not json");
  const s = p.status();
  assert.equal(s.code, 1);
  assert.match(s.out, /INVALID RECORD: 1/);
  assert.match(s.out, /- a \[medium\]/);
});
