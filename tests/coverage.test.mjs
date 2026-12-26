// The coverage gate of user projects (RULES.md Section 19.11).
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { SKILL, tempDir, write } from "./helpers.mjs";

const SCRIPT = path.join(SKILL, "assets/repo/scripts/check-coverage.mjs");
const CODE = "int a() {\n  return 1;\n}\n";
const lcov = (file, hit, all) => `SF:${file}\n${Array.from({ length: all }, (_, i) => `DA:${i + 1},${i < hit ? 3 : 0}`).join("\n")}\nend_of_record\n`;

function run(t, files, report) {
  const app = path.join(tempDir(t, "zts kapsam "), "mobile");
  write(path.join(app, "pubspec.yaml"), "name: a\n");
  for (const [f, text] of Object.entries(files)) write(path.join(app, f), text);
  if (report != null) write(path.join(app, "coverage/lcov.info"), report.replaceAll("{app}", app));
  const r = spawnSync(process.execPath, [SCRIPT, app], { encoding: "utf8" });
  return { code: r.status, out: r.stdout + r.stderr };
}
const domain = "lib/features/pay/domain/a.dart";

test("edge: exactly the minimum passes, one line less does not", (t) => {
  assert.equal(run(t, { [domain]: CODE }, lcov(domain, 9, 10)).code, 0);
  const low = run(t, { [domain]: CODE }, lcov(domain, 899, 1000));
  assert.equal(low.code, 1);
  assert.match(low.out, /✗ domain\s+89\.9 %/);
});

test("negative: a file no test loads counts as 0 and is named", (t) => {
  const r = run(t, { [domain]: CODE, "lib/features/pay/domain/b.dart": CODE.repeat(9) }, lcov(domain, 10, 10));
  assert.equal(r.code, 1);
  assert.match(r.out, /never loaded by a test: lib\/features\/pay\/domain\/b\.dart/);
});

test("negative: no report is an error, not a pass", (t) => {
  const r = run(t, { [domain]: CODE });
  assert.equal(r.code, 1);
  assert.match(r.out, /run the tests with coverage first/);
});

test("edge: interfaces and generated files need no test; absolute paths and TypeScript work", (t) => {
  const r = run(t, {
    "lib/features/pay/domain/repo.dart": "abstract interface class R {\n  Future<int> all();\n}\n",
    "lib/features/pay/domain/a.g.dart": CODE,
    [domain]: CODE,
  }, lcov(`{app}/${domain}`, 10, 10));
  assert.equal(r.code, 0, r.out);
  assert.equal(run(t, { "src/features/pay/data/a.ts": CODE }, lcov("src/features/pay/data/a.ts", 7, 10)).code, 1);
});

test("an app without a features folder (legal pages) has nothing to measure", (t) => {
  const r = run(t, { "src/pages/index.astro": "x" });
  assert.equal(r.code, 0);
  assert.match(r.out, /nothing to measure/);
});
