// Shared by check-architecture, check-security and check-performance: reading source files and
// reporting findings { file, line, rule, why }. No dependencies, Node 24+.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SKIP_DIR = new Set(["node_modules", "build", "dist", "coverage", "gen", "generated", "Pods", "ephemeral"]);
export const GENERATED = /\.(g|freezed|gr|config|mocks)\.dart$|firebase_options\.dart$|\.d\.ts$|routeTree\.gen\.ts$/;

export const slash = (p) => p.split(path.sep).join("/");
export const relative = (file, root = ROOT) => slash(path.relative(root, file));
export const read = (f) => { try { return fs.readFileSync(f, "utf8"); } catch { return null; } };

/** Files under dir whose name passes the filter; one directory at a time, so nothing big is held in memory. */
export function* walk(dir, wanted, skip = []) {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) { if (!e.name.startsWith(".") && !SKIP_DIR.has(e.name) && !skip.includes(e.name)) yield* walk(full, wanted, skip); }
    else if (e.isFile() && wanted.test(e.name) && !GENERATED.test(e.name)) yield full;
  }
}

const blank = (s) => s.replace(/[^\n]/g, " ");
// Comments become spaces, so positions and line numbers stay right. Text in quotes is left alone.
export const stripComments = (s) => s.replace(/("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, (all, text) => text ?? blank(all));
export const stripSqlComments = (s) => s.replace(/('(?:''|[^'])*')|--[^\n]*|\/\*[\s\S]*?\*\//g, (all, text) => text ?? blank(all));
export const lineAt = (text, index) => text.slice(0, index).split("\n").length;

/** The text inside the bracket at `open`, quotes respected; "" when it is never closed. */
export function inside(text, open) {
  const pair = { "(": ")", "{": "}", "[": "]" }[text[open]];
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    const c = text[i];
    if (c === "'" || c === '"' || c === "`") { const q = c; for (i++; i < text.length && text[i] !== q; i++) if (text[i] === "\\") i++; }
    else if (c === text[open]) depth++;
    else if (c === pair && --depth === 0) return text.slice(open + 1, i);
  }
  return "";
}

/** The apps to look at: the ones named on the command line, or everything under apps/. */
export function appsFrom(args) {
  if (args.length) {
    const apps = args.map((a) => path.resolve(a));
    const missing = apps.find((a) => !fs.existsSync(a));
    if (missing) { console.error(`ERROR: ${missing} not found`); process.exit(1); }
    return apps;
  }
  const base = path.join(ROOT, "apps");
  return fs.existsSync(base) ? fs.readdirSync(base).map((n) => path.join(base, n)).filter((d) => fs.statSync(d).isDirectory()) : [];
}

/** Prints findings; an exception needs a reason and stays visible. Sets the exit code. */
export function report(found, { name, section, exceptions, summary }) {
  const list = JSON.parse(read(path.join(ROOT, "scripts", exceptions)) ?? "[]");
  const excuse = (f) => list.find((e) => e.file === f.file && e.rule === f.rule && e.reason?.trim());
  const open = found.filter((f) => !excuse(f));
  for (const f of open) console.log(`✗ ${f.file}:${f.line} [${f.rule}] ${f.why}`);
  for (const e of new Set(found.map(excuse).filter(Boolean))) console.log(`- exception: ${e.file} [${e.rule}] ${e.reason}`);
  console.log(open.length ? `${open.length} ${name} problem(s) (RULES.md Section ${section})` : `✓ ${name}: ${summary}`);
  process.exitCode = open.length ? 1 : 0;
}
export const isMain = (meta) => Boolean(process.argv[1]) && path.resolve(process.argv[1]) === fileURLToPath(meta.url);
