// Which versions count as "current and stable" for user projects.
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { SKILL } from "./helpers.mjs";

const { newestLts, newestFlutter, nodeState } = await import(pathToFileURL(path.join(SKILL, "assets/repo/scripts/check-versions.mjs")));
const schedule = {
  v20: { lts: "2023-10-24", end: "2026-04-30" }, v24: { lts: "2025-10-28", end: "2028-04-30" },
  v25: { end: "2026-06-01" }, v26: { lts: "2026-10-28", end: "2029-04-30" },
};
const on = (day) => new Date(`${day}T12:00:00Z`);

test("happy: the newest LTS wins over a newer line without LTS and an alpha", () => {
  const index = [{ version: "v27.0.0-alpha.0", lts: false }, { version: "v26.9.1", lts: "Lithium" }, { version: "v26.15.1", lts: "Lithium" }, { version: "v25.9.0", lts: false }, { version: "v24.24.0", lts: "Krypton" }];
  assert.equal(newestLts(index), "26.15.1"); // numbers, not text: 15 > 9
});

test("edge: an older LTS is fine until its last day, then it is not", () => {
  assert.equal(nodeState("26", "26.15.1", schedule, on("2026-12-26")), "ok");
  assert.equal(nodeState("24", "26.15.1", schedule, on("2026-12-26")), "update");
  assert.equal(nodeState("24", "26.15.1", schedule, on("2028-04-29")), "update");
  assert.equal(nodeState("24", "26.15.1", schedule, on("2028-04-30")), "unsupported");
});

test("negative: ended, not yet LTS, never LTS and unknown lines are unsupported", () => {
  assert.equal(nodeState("20", "26.15.1", schedule, on("2026-12-26")), "unsupported");
  assert.equal(nodeState("26", "24.1.0", schedule, on("2026-10-01")), "unsupported");
  assert.equal(nodeState("25", "26.15.1", schedule, on("2026-05-01")), "unsupported");
  assert.equal(nodeState("lts/*", "26.15.1", schedule), "unsupported");
});

test("negative: the beta channel of Flutter is never taken, a missing stable is an error", () => {
  const beta = { hash: "b", channel: "beta", version: "3.99.0-1.pre" };
  assert.equal(newestFlutter({ current_release: { stable: "s", beta: "b" }, releases: [beta, { hash: "s", channel: "stable", version: "3.44.2" }] }), "3.44.2");
  assert.throws(() => newestFlutter({ current_release: { stable: "s" }, releases: [beta] }), /no stable/);
});

