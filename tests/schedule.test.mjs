// What can start now and what decides the end date (RULES.md Section 17.4.1).
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { hours, schedule, scheduleReport } from "../skills/zero-to-store/assets/project-hub/lib/schedule.mjs";
import { SKILL, project, read, write } from "./helpers.mjs";

const ph = (no, deps = "", estimateMin = 60, status = "todo", durationMin = null) => ({ no, deps: deps.split(" ").filter(Boolean), estimateMin, status, durationMin });
const nos = (list) => list.map((p) => p.no);

test("happy: everything whose dependencies are done can start, whatever its group", () => {
  const s = schedule([ph("01", "", 60, "done"), ph("02", "01", 60, "active"), ph("03", "01"), ph("04", "01"), ph("05", "02")]);
  assert.deepEqual(nos(s.ready), ["03", "04"]);
  assert.equal(s.width, 3);
});

test("the longest chain counts time, not the number of phases", () => {
  const s = schedule([ph("01"), ph("02", "01", 30), ph("03", "02", 30), ph("04", "01", 200)]);
  assert.deepEqual(nos(s.chain), ["01", "04"]);
  assert.deepEqual([s.chainMin, s.workMin], [260, 320]);
  assert.deepEqual(nos(s.big), ["04"]);
});

test("edge: exactly 2 hours is fine, one minute more is to be split; beside the chain it does not matter", () => {
  assert.deepEqual(nos(schedule([ph("01", "", 120)]).big), []);
  assert.deepEqual(nos(schedule([ph("01", "", 121)]).big), ["01"]);
  assert.deepEqual(nos(schedule([ph("01", "", 130), ph("02", "", 90), ph("03", "02", 90)]).big), []);
});

test("edge: cancelled dependencies do not block, an unreadable estimate counts as an hour", () => {
  const s = schedule([ph("01", "", 60, "cancelled"), ph("02", "01", null)]);
  assert.deepEqual([nos(s.ready), s.chainMin], [["02"], 60]);
});

test("edge: the project's own pace needs three finished phases", () => {
  const done = (no) => ph(no, "", 120, "done", 40);
  assert.equal(schedule([done("01"), done("02"), ph("03")]).pace, null);
  assert.match(scheduleReport([done("01"), done("02"), done("03"), ph("04", "", 90)]).lines.join(), /about 30m at this project's pace/);
});

test("negative: phases that wait for each other are an error, not an endless loop", () => {
  for (const plan of [[ph("01", "02"), ph("02", "01")], [ph("01", "01")], [ph("01"), ph("02", "01 04"), ph("03", "02"), ph("04", "03")]]) {
    const r = scheduleReport(plan);
    assert.equal(r.errors, 1);
    assert.match(r.lines[0], /wait for each other: 0\d → /);
  }
});

test("negative: a dependency that does not exist is an error; a finished plan prints nothing", () => {
  const r = scheduleReport([ph("01", "09")]);
  assert.equal(r.errors, 1);
  assert.match(r.lines.join(), /01 → 09: this phase does not exist/);
  assert.deepEqual(scheduleReport([ph("01", "", 60, "done")]), { lines: [], errors: 0 });
});

test("--status shows it, and a circle in PLAN.md fails", (t) => {
  const p = project(t);
  const plan = (d1, d2) => write(path.join(p.root, "PLAN.md"), `# Plan\n\n| # | Phase | Status | Depends | Group | Estimate | Start | End | Duration | File |\n|---|---|---|---|---|---|---|---|---|---|\n| 01 | A | [ ] | ${d1} | G1 | 14h | | | | |\n| 02 | B | [ ] | ${d2} | G1 | 1h | | | | |\n`);
  plan("—", "—");
  const ok = p.status();
  assert.equal(ok.code, 0, ok.out);
  assert.match(ok.out, /START NOW, all at the same time: 01, 02/);
  assert.match(ok.out, /LONGEST CHAIN: 01 = 14h of 15h estimated work; up to 2 at once/);
  assert.match(ok.out, /01: 14h on the longest chain.*split it/);
  plan("02", "01");
  assert.equal(p.status().code, 1);
});

test("the subagent model of new projects is a family name, so it is always the newest version", () => {
  const settings = JSON.parse(read(path.join(SKILL, "assets/repo/claude-settings.json")));
  assert.match(settings.env.CLAUDE_CODE_SUBAGENT_MODEL, /^(sonnet|opus|haiku|fable)$/);
});

test("hours are readable", () => assert.deepEqual([0, 59, 60, 65, 840].map(hours), ["0m", "59m", "1h", "1h05", "14h"]));
