// PLAN.md + phase files: the test matrix (RULES.md Section 19) and the older parsing rules.
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createPlan, parseDuration, readMatrix } from "../skills/zero-to-store/assets/project-hub/lib/plan.mjs";
import { inspect } from "../skills/zero-to-store/assets/project-hub/lib/test-files.mjs";
import { project, read, write, SKILL } from "./helpers.mjs";

const DART = "test('empty list', () {});\ntest('two', () {});\ntest('three', () {});\ntest('four', () {});\n";
const HEAD = { en: "## Test Matrix\n| # | Type | Situation | Expected result | Test |\n|---|---|---|---|---|\n", tr: "## Test Matrisi\n| # | Tür | Durum | Beklenen sonuç | Test |\n|---|---|---|---|---|\n" };
const matrix = (rows, { lang = "en", files = ["a_test.dart"] } = {}) => readMatrix(`# Phase\n${HEAD[lang]}${rows.map((r) => `| ${r.join(" | ")} |`).join("\n")}\n\n## Next\n| x | negative | not a case | - | |`, (f) => (files.includes(f) ? DART : null));
const FULL = [["T1", "happy", "a", "b", "`a_test.dart`"], ["T2", "edge", "a", "b", "`a_test.dart` → empty list"], ["T3", "negative", "a", "b", "manual: needs a real device"]];

test("matrix counts types, files and manual cases, and stops at the next heading", () => {
  assert.deepEqual(matrix(FULL), { none: false, happy: 1, edge: 1, negative: 1, manual: 1, untested: [], badType: [], missing: [], empty: [], skipped: [], unknownName: [], tooFew: [] });
});

test("Turkish matrix: normal, edge/sınır/uç, negatif and `elle:`", () => {
  const m = matrix([["T1", "normal", "a", "b", "`a_test.dart`"], ["T2", "sınır", "a", "b", "`a_test.dart`"], ["T3", "uç", "a", "b", "`a_test.dart`"], ["T4", "Negatif", "a", "b", "elle: gerçek cihaz ister"]], { lang: "tr" });
  assert.deepEqual([m.happy, m.edge, m.negative, m.manual], [1, 2, 1, 1]);
});

test("edge: template placeholders, empty and escaped cells do not count as cases", () => {
  const m = matrix([["T1", "happy", "...", "...", "..."], ["T2", "edge", "", "", ""], ["T3", "negative", "a \\| b", "c", "`a_test.dart`"]]);
  assert.deepEqual([m.happy, m.edge, m.negative], [0, 0, 1]);
  assert.deepEqual(m.untested, []);
});

test("negative: missing file, no test, unknown type and `manual:` without a reason are reported", () => {
  const m = matrix([["T1", "happy", "a", "b", "`gone_test.dart`"], ["T2", "edge", "a", "b", ""], ["T3", "maybe", "a", "b", "`a_test.dart`"], ["T4", "negative", "a", "b", "manual:"]]);
  assert.deepEqual(m.missing, ["gone_test.dart"]);
  assert.deepEqual(m.untested, ["T2", "T4"]);
  assert.deepEqual(m.badType, ["T3"]);
});

test("`none` needs a reason; no section gives null", () => {
  const none = (body) => readMatrix(`## Test Matrix\n${body}\n`, () => DART);
  assert.equal(none("none — store texts only, no code").none, true);
  assert.equal(none("- yok: yalnızca metin").none, true);
  assert.equal(none("none").none, false);
  assert.equal(readMatrix("# Phase\n", () => DART), null);
});

function withPhase(t, status, body, code = DART) {
  const p = project(t);
  write(path.join(p.root, "PLAN.md"), `# Plan\n\n| # | Phase | Status | Depends | Group | Estimate | Start | End | Duration | File |\n|---|---|---|---|---|---|---|---|---|---|\n| 01 | Auth | ${status} | — | G1 | 2h | | | | [phase-01](docs/plan/phase-01-auth.md) |\n`);
  write(path.join(p.root, "docs/plan/phase-01-auth.md"), `# Phase 01\n\n${body}\n`);
  write(path.join(p.root, "a_test.dart"), code);
  return p.status();
}
const table = (rows) => HEAD.en + rows.map((r) => `| ${r.join(" | ")} |`).join("\n");

test("a finished phase with a full matrix passes and is counted", (t) => {
  const s = withPhase(t, "[x] 2026-12-25", table(FULL));
  assert.equal(s.code, 0, s.out);
  assert.match(s.out, /TESTS: 3 cases \(1 happy · 1 edge · 1 negative\), 1 by hand/);
});

test("negative: a phase marked done with only happy tests fails the status check", (t) => {
  const s = withPhase(t, "[x] 2026-12-25", table([FULL[0]]));
  assert.equal(s.code, 1);
  assert.match(s.out, /01: marked done, but no edge case/);
  assert.match(s.out, /01: marked done, but no negative case/);
});

test("negative: done with an untested case or a missing test file fails", (t) => {
  const s = withPhase(t, "[x] 2026-12-25", table([...FULL, ["T4", "negative", "a", "b", ""], ["T5", "edge", "a", "b", "`nope_test.dart`"]]));
  assert.equal(s.code, 1);
  assert.match(s.out, /cases without a test: T4/);
  assert.match(s.out, /test file not found: nope_test.dart/);
});

test("negative: an empty, commented-out, skipped or wrongly named test does not count as done", (t) => {
  const run = (code, rows = FULL) => withPhase(t, "[x] 2026-12-26", table(rows), code);
  const fails = (s, re) => { assert.equal(s.code, 1, s.out); assert.match(s.out, re); };
  fails(run(""), /no test inside: a_test\.dart/);
  fails(run("void main() {}\n// test('empty list', () {});\n"), /no test inside/);
  fails(run("test('empty list', () {}, skip: 'later');\ntest('b', () {});"), /skipped or "only" tests in/);
  fails(run("test('something else', () {});\ntest('b', () {});"), /no test with this name in the file: T2 "empty list"/);
  const unnamed = FULL.map(([id, type]) => [id, type, "a", "b", "`a_test.dart`"]);
  fails(run("test('one', () {});", unnamed), /fewer tests than cases.*a_test\.dart \(1 for 3 cases\)/);
  assert.equal(run("test('one', () {});\ntestWidgets('two', (t) async {});\ntest('three', () {}, skip: false);", unnamed).code, 0);
});

test("negative: a phase with open done criteria is not done", (t) => {
  const s = withPhase(t, "[x] 2026-12-26", `${table(FULL)}\n\n## Done Criteria\n- [x] a\n- [ ] b\n`);
  assert.equal(s.code, 1);
  assert.match(s.out, /01: marked done, but 1 of 2 done criteria are not ticked/);
  assert.equal(withPhase(t, "[~]", `${table(FULL)}\n\n## Done Criteria\n- [ ] b\n`).code, 0);
});

test("tests are recognized in JavaScript, Deno and pgTAP files; `only` hides the others", () => {
  assert.deepEqual(inspect("a.test.ts", "it.each([1])('a', () => {});\nit(`b`, () => {});"), { count: 2, skipped: false });
  assert.deepEqual(inspect("a.test.tsx", "describe('x', () => { it.only('a', () => {}); it('b', () => {}); });").skipped, true);
  assert.equal(inspect("fn_test.ts", 'Deno.test("401 without a token", async () => {});').count, 1);
  assert.deepEqual(inspect("rls.sql", "select plan(2);\n-- select ok(true);\nselect is_empty($$ select 1 $$, 'other user');\nselect throws_ok('x');\nselect * from finish();"), { count: 2, skipped: false });
  assert.equal(inspect("a_test.dart", "test('page 2', () => repo.list(skip: 20, only: x));").skipped, false); // paging, not a skipped test
  assert.equal(inspect("a_test.dart", "test('a', () {}, skip: kIsWeb);").skipped, true);
  assert.equal(inspect("flow.yaml", "- tapOn: Save").count, Infinity);
  assert.equal(inspect("flow.yaml", " \n").count, 0);
  assert.equal(inspect("a.test.ts", "/regex/.test('x'); obj.it('y'); submit('z');").count, 0);
});

test("edge: an open phase only gets a reminder; an old finished phase without a matrix is left alone", (t) => {
  const todo = withPhase(t, "[ ]", "text");
  assert.equal(todo.code, 0);
  assert.match(todo.out, /01: no Test Matrix yet/);
  const old = withPhase(t, "[x] 2026-10-01", "text");
  assert.equal(old.code, 0);
  assert.match(old.out, /! 01: finished without a Test Matrix \(right only for phases finished before/);
  assert.doesNotMatch(old.out, /marked done/);
  assert.doesNotMatch(withPhase(t, "[cancelled] why", table([FULL[0]])).out, /edge case|TESTS/);
});

test("the shipped phase templates have a matrix that counts as unfilled (EN + TR)", () => {
  for (const f of ["PHASE.template.md", "tr/PHASE.template.md"]) {
    const m = readMatrix(read(path.join(SKILL, "assets/templates", f)), () => DART);
    assert.ok(m, `${f} has no matrix`);
    assert.deepEqual([m.happy + m.edge + m.negative, m.none, m.badType], [0, false, []], f);
  }
});

test("durations: hours, days and weeks; Turkish units only in a Turkish plan; never a wrong number", () => {
  const en = [["2h", 120], ["1h30m", 90], ["45m", 45], ["1.5h", 90], ["1,5 h", 90], ["2d", 2880], ["3 days", 4320], ["1 week", 10080], ["90 Min", 90]];
  for (const [text, min] of en) assert.equal(parseDuration(text), min, text);
  for (const [text, min] of [["2s", 120], ["1s30d", 90], ["1,5 saat", 90], ["45 dk", 45], ["2 gün", 2880], ["2h", 120]]) assert.equal(parseDuration(text, true), min, text);
  // "2 días" used to be 2 minutes and "1 semana" one hour
  for (const text of ["2 días", "1 semana", "2 Std", "2時間", "2s", "2", "—", "", undefined, "soon"]) assert.equal(parseDuration(text), null, String(text));
});

const SPANISH = "| # | Fase | Estado | Depende | Grupo | Estimación | Inicio | Fin | Duración | Archivo |\n|---|---|---|---|---|---|---|---|---|---|\n| 01 | Base | [x] 2026-12-25 | — | G1 | 2h | | | 1h30m | [f](docs/plan/phase-01.md) |\n| 02 | Pagos | [~] tarjeta | 01 | G2 | 2 días | | | | [f](docs/plan/phase-02.md) |\n| 03 | Panel | [cancelado] no hace falta | 01 | G2 | 1h | | | | |\n";
const CASES = "| # | Tipo | Situación | Resultado | Prueba |\n|---|---|---|---|---|\n| T1 | happy | a | b | `a_test.dart` |\n| T2 | edge | a | b | `a_test.dart` |\n| T3 | negative | a | b | `a_test.dart` |\n";

function translated(t, cases) {
  const p = project(t);
  write(path.join(p.root, "PLAN.md"), `# Plan\n\n${SPANISH}`);
  write(path.join(p.root, "docs/plan/phase-01.md"), `# Fase 01\n\n## Matriz de pruebas\n${cases}\n## Criterios\n- [x] a\n- [ ] b\n`);
  write(path.join(p.root, "docs/plan/phase-02.md"), "# Fase 02\n");
  write(path.join(p.root, "a_test.dart"), DART);
  return p;
}

test("a plan with translated headers is read by its shape", (t) => {
  const { phases } = createPlan({ root: translated(t, CASES).root }).load();
  assert.deepEqual(phases.map((f) => [f.no, f.name, f.status, f.group]), [["01", "Base", "done", "G1"], ["02", "Pagos", "active", "G2"], ["03", "Panel", "cancelled", "G2"]]);
  assert.deepEqual([phases[0].estimateMin, phases[0].durationMin, phases[1].estimateMin], [120, 90, null]);
  assert.deepEqual([phases[0].criteria.done, phases[0].criteria.total, phases[0].tests.negative], [1, 2, 1]);
});

test("negative: a translated test matrix cannot slip through the gate", (t) => {
  const s = translated(t, CASES.replace("| negative |", "| negativo |").replace("| edge |", "| límite |")).status();
  assert.equal(s.code, 1);
  assert.match(s.out, /01: marked done, but type must be happy, edge or negative: T2, T3/);
});

test("negative: a PLAN.md without a readable table fails instead of showing 0 phases", (t) => {
  const p = project(t);
  write(path.join(p.root, "PLAN.md"), "# Plan\n\n- Fase 1: base\n- Fase 2: pagos\n");
  const s = p.status();
  assert.equal(s.code, 1);
  assert.match(s.out, /no phase table found/);
});

test("the hub's texts in another language: complete, incomplete and damaged", (t) => {
  const p = project(t);
  const base = JSON.parse(p.hubRun("--strings").out);
  assert.equal(base.lang, "xx");
  assert.ok(Object.keys(base.strings).length > 100);
  const file = path.join(p.hub, "strings.json");
  const report = (json) => { write(file, JSON.stringify(json)); return p.status().out; };
  assert.doesNotMatch(report({ lang: "es", strings: base.strings }), /strings\.json/);
  assert.match(report(base), /"lang" must be a language code/);
  const { "nav.plan": _, ...less } = base.strings;
  assert.match(report({ lang: "es", strings: less }), /1 texts missing, shown in English \(nav\.plan\)/);
  assert.match(report({ lang: "es", strings: { ...base.strings, "stat.phasesDone": "{hecho} de {total}" } }), /placeholders.*stat\.phasesDone/);
});

test("negative: an unknown status word never makes a phase disappear", (t) => {
  for (const word of ["[done]", "[blocked]", "[wip]", "[hecho]", "[]"]) {
    const s = withPhase(t, word, "text");
    assert.equal(s.code, 1, word);
    assert.match(s.out, /PLAN: 0\/1 phases done/, word);
    assert.ok(s.out.includes(`01: unknown status ${word}`), s.out);
  }
});

test("edge: cancelled in other languages; an empty status is just not started", (t) => {
  for (const word of ["[iptal]", "[canceled]", "[Cancelado]", "[annulé]", "[abgebrochen]", "[отменено]", "[取消]"]) {
    const s = withPhase(t, word, "text");
    assert.equal(s.code, 0, s.out);
    assert.match(s.out, /PLAN: 0\/0 phases done/, word);
  }
  assert.doesNotMatch(withPhase(t, "", "text").out, /unknown status/);
});

test("negative: a phase file outside docs/plan is not read", (t) => {
  const p = project(t);
  write(path.join(p.root, "secret.md"), "## Done Criteria\n- [x] a");
  write(path.join(p.root, "PLAN.md"), "| # | Phase | Status | Depends | Group | Estimate | Start | End | Duration | File |\n|---|---|---|---|---|---|---|---|---|---|\n| 01 | A | [ ] | — | G1 | 1h | | | | [x](docs/plan/../../secret.md) |\n");
  const [phase] = createPlan({ root: p.root }).load().phases;
  assert.equal(phase.missing, true);
  assert.equal(phase.markdown, null);
});
