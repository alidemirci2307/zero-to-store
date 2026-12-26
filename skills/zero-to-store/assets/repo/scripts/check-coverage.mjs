#!/usr/bin/env node
// Checks how much of each layer the tests run (RULES.md Section 19.11).
//   flutter test --coverage && node scripts/check-coverage.mjs apps/mobile
//   vitest run --coverage --coverage.reporter=lcov   -> node scripts/check-coverage.mjs apps/panel
// Reads <app>/coverage/lcov.info. A source file no test ever loads is not in there at all,
// so files with code that are missing from the report count as 0 %.
import fs from "node:fs";
import path from "node:path";

export const MINIMUM = { domain: 90, data: 80, presentation: 60 };
const slash = (p) => p.split(path.sep).join("/");
const layerOf = (rel) => rel.match(/(?:^|\/)features\/[^/]+\/(domain|data|presentation)\//)?.[1];
const GENERATED = /\.(g|freezed|gr|mocks)\.dart$|\.d\.ts$|\.(test|spec|stories)\./;
// Interfaces, enums and plain types have nothing to run
const hasCode = (text) => /=>|\)\s*(?:async\*?\s*|sync\*\s*)?\{|\)\s*:\s*[^;{]+\{/.test(text.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, ""));

export function readLcov(text, app) {
  const files = new Map();
  let lines;
  for (const l of text.split(/\r?\n/)) {
    if (l.startsWith("SF:")) {
      const f = l.slice(3).trim();
      lines = new Map();
      files.set(slash(path.isAbsolute(f) ? path.relative(app, f) : f), lines);
    } else if (l.startsWith("DA:") && lines) {
      const [n, hits] = l.slice(3).split(",").map(Number);
      lines.set(n, (lines.get(n) ?? 0) + hits);
    }
  }
  return files;
}

export function measure(app) {
  const src = ["lib", "src"].map((d) => path.join(app, d)).find((d) => fs.existsSync(path.join(d, "features")));
  if (!src) return null;
  const report = path.join(app, "coverage/lcov.info");
  if (!fs.existsSync(report)) throw new Error(`${report} not found: run the tests with coverage first`);
  const covered = readLcov(fs.readFileSync(report, "utf8"), app);
  const layers = Object.fromEntries(Object.keys(MINIMUM).map((k) => [k, { hit: 0, all: 0, never: [] }]));
  for (const name of fs.readdirSync(src, { recursive: true })) {
    const rel = slash(path.join(path.relative(app, src), String(name)));
    const layer = layers[layerOf(rel)];
    if (!layer || !/\.(dart|tsx?|jsx?)$/.test(rel) || GENERATED.test(rel)) continue;
    const text = fs.readFileSync(path.join(app, rel), "utf8");
    const lines = covered.get(rel);
    if (lines) { layer.all += lines.size; layer.hit += [...lines.values()].filter(Boolean).length; }
    else if (hasCode(text)) { layer.never.push(rel); layer.all += text.split("\n").filter((l) => /[;,{]\s*$/.test(l)).length; }
  }
  return layers;
}

function main() {
  const app = path.resolve(process.argv[2] ?? "apps/mobile");
  const layers = measure(app);
  if (!layers) { console.log(`coverage: ${path.basename(app)} has no features/ folder, nothing to measure`); return; }
  for (const [name, { hit, all, never }] of Object.entries(layers)) {
    const percent = all ? Math.floor((hit / all) * 1000) / 10 : 100;
    const ok = percent >= MINIMUM[name];
    if (!ok) process.exitCode = 1;
    console.log(`${ok ? "✓" : "✗"} ${name.padEnd(13)} ${String(percent).padStart(5)} %  (at least ${MINIMUM[name]} %, ${hit}/${all} lines)`);
    for (const f of never) console.log(`    never loaded by a test: ${f}`);
  }
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(new URL(import.meta.url))) {
  try { main(); } catch (e) { console.error(`ERROR: ${e.message}`); process.exitCode = 1; }
}
