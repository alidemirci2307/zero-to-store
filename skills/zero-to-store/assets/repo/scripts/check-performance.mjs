#!/usr/bin/env node
// Finds what makes an app slow or hungry for memory (RULES.md Sections 4.5 and 13.14), for every database.
//   node scripts/check-performance.mjs               all apps and all SQL migrations
//   node scripts/check-performance.mjs apps/mobile   one app (plus the migrations)
// CI and release.sh run it. Memory leaks are found by the widget tests (test/flutter_test_config.dart), slow
// query plans by the plan tests (Section 13.14). No dependencies, Node 24+.
// An exception needs a reason, in scripts/performance-exceptions.json: [{ "file", "rule", "reason" }]
import fs from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { ROOT, appsFrom, inside, isMain, lineAt, read, relative, report, stripComments, stripSqlComments, walk } from "./lib/scan.mjs";

export const LIMIT = { assetKb: 500, pageScriptKb: 200 };
const kb = (bytes) => Math.round(bytes / 1024);
// One request to a database or an API, in the client libraries projects use
const REQUEST = /\bawait\b[^;]*?(?:\.from\(|\.rpc\(|\.collection\(|\.doc\(|\.query\(|\.execute\(|\.find(?:One|Unique|First|Many|ById)\w*\(|\.rawQuery\(|\$queryRaw|(?<!\.)\bfetch\(|\bhttp\.(?:get|post)\(|\bdio\.\w+\()/;

function checkCode(file, add) {
  const code = stripComments(read(file));
  const at = (rule, index, why) => add(rule, lineAt(code, index), why);
  // Loops over a list. Paging, polling and trying again (while, i += n) are something else
  for (const m of code.matchAll(/\bfor\s*\(|\.(?:forEach|map)\s*\(\s*(?=async\b|[^()]*\([^()]*\)\s*async\b)/g)) {
    const open = code.indexOf("(", m.index);
    const head = inside(code, open);
    let body = head;
    if (m[0].startsWith("for")) {
      if (!/\s(?:of|in)\s|\.length\b/.test(head)) continue;
      const after = open + head.length + 2;
      body = /^\s*\{/.test(code.slice(after)) ? inside(code, code.indexOf("{", after)) : code.slice(after).match(/^[^;\n]*(?:\n\s*[.?][^;\n]*)*/)[0];
    }
    if (REQUEST.test(body)) at("n+1", m.index, "one request per item; ask for all of them at once (join, IN, batch or bulk insert)");
  }
  for (const m of code.matchAll(/\.select\(\s*(['"`])\s*\*\s*\1|\.from\([^()]*\)\s*\.select\(\s*\)|['"`]\s*select\s+\*\s+from\b/gi)) {
    if (!/^[^)]*\bhead:\s*true/.test(code.slice(m.index + m[0].length))) at("columns", m.index, "every column is loaded; name the ones the screen needs"); // head: true only counts
  }
  for (const m of code.matchAll(/\.offset\(|\bskip:\s*[^,}\n]+,\s*take:|\btake:\s*[^,}\n]+,\s*skip:|\b(?:limit|LIMIT)\s+\S+\s+(?:offset|OFFSET)\s+\S/g)) at("offset", m.index, "the database reads all skipped rows too; continue after the last row seen (keyset or cursor)");
}

// `children:` of this widget itself, not of one inside it
function ownChildren(args) {
  let depth = 0;
  for (let i = 0; i < args.length; i++) {
    if ("([{".includes(args[i])) depth++;
    else if (")]}".includes(args[i])) depth--;
    else if (!depth && args.startsWith("children:", i)) return args.slice(i);
  }
  return "";
}

function checkDart(file, add) {
  const code = stripComments(read(file));
  const at = (rule, index, why) => add(rule, lineAt(code, index), why);
  const args = (m) => inside(code, m.index + m[0].length - 1);
  for (const m of code.matchAll(/\b(?:Image\.(?:network|file|memory)|CachedNetworkImage)\(/g)) if (!/\b(?:mem)?[cC]ache(?:Width|Height)\s*:/.test(args(m))) at("image", m.index, "decoded in full size: a 12-megapixel photo takes about 48 MB of memory. Give cacheWidth or memCacheWidth (shown width × device pixel ratio)");
  for (const m of code.matchAll(/\b(?:CachedNetworkImageProvider|NetworkImage|FileImage|MemoryImage)\(/g)) if (!/ResizeImage(?:\.resizeIfNeeded)?\([^;]{0,80}$/.test(code.slice(Math.max(0, m.index - 120), m.index)) && !/\bmax(?:Width|Height)\s*:/.test(args(m))) at("image", m.index, "decoded in full size; wrap it in ResizeImage");
  for (const m of code.matchAll(/\b(?:ListView|GridView\.count|GridView)\(/g)) if (/^children:\s*(?:\w[\w.]*\s*\.map\(|(?:<\w+>)?\[\s*(?:for\s*\(|\.\.\.\w[\w.!?]*\s*\.map\())/.test(ownChildren(args(m)))) at("list", m.index, "builds every row at once; use the .builder constructor");
  for (const m of code.matchAll(/\bshrinkWrap:\s*true/g)) if (/\bNeverScrollableScrollPhysics\b/.test(code.slice(Math.max(0, m.index - 300), m.index + 300))) at("list", m.index, "a list inside a scrolling page builds every row at once; use slivers in one CustomScrollView");
  // What a State creates it must also release
  if (/extends (?:Consumer)?State</.test(code)) for (const m of code.matchAll(/\b(\w+)\s*=\s*(?:\w*Controller|FocusNode|ValueNotifier(?:<[^>]*>)?|OverlayEntry)(?:\.\w+)?\(/g)) if (!new RegExp(String.raw`\b${m[1]}\??\s*\.dispose\b|\bfor\s*\([^)]*\b${m[1]}\b[^)]*\)[^;]*\.dispose\b`).test(code)) at("leak", m.index, `${m[1]} is never disposed; its memory stays taken`);
  for (const m of code.matchAll(/\bTimer\.periodic\(/g)) if (!/\.cancel\b/.test(code)) at("leak", m.index, "this timer is never cancelled and keeps its screen in memory");
  if (/[\\/]presentation[\\/]/.test(file)) for (const m of code.matchAll(/^[ \t]*(?!(?:return|await|final|var|late)\b|ref\.)[\w?!]+(?:\.[\w?!]+)*(?:\([^()\n]*\))?\s*\.listen\(/gm)) at("leak", m.index, "the subscription is thrown away, so nobody can cancel it");
}

// --- SQL migrations: Postgres, MySQL/MariaDB and SQLite ---
const bare = (name) => name.replace(/["`[\]]/g, "").toLowerCase().split(".").pop();
const firstColumn = (list) => bare(list.split(",")[0].trim().split(/\s+/)[0]);

export function checkSql(files) {
  const found = [];
  const keys = []; // { table, column, file, line }
  const indexed = new Set(); // "table.column" that starts an index, a primary key or a unique rule
  const policies = new Map(); // only the last definition of a policy counts
  let mysql = false;
  for (const file of files) {
    const sql = stripSqlComments(read(file));
    const add = (rule, index, why) => found.push({ file: relative(file), rule, line: lineAt(sql, index), why });
    mysql ||= /\bengine\s*=\s*innodb|\bauto_increment\b/i.test(sql);
    const constraints = (table, text, offset) => {
      for (const m of text.matchAll(/\bforeign\s+key\s*(?:[\w"`]+\s*)?\(([^)]+)\)\s*references/gi)) keys.push({ table, column: firstColumn(m[1]), file, line: lineAt(sql, offset + m.index) });
      for (const m of text.matchAll(/\b(?:primary\s+key|unique(?:\s+key)?|(?:unique\s+)?index|key)\s*(?:[\w"`]+\s*)?\(([^)]+)\)/gi)) if (!/foreign\s+$/i.test(text.slice(0, m.index))) indexed.add(`${table}.${firstColumn(m[1])}`);
    };
    for (const m of sql.matchAll(/\bcreate\s+table\s+(?:if\s+not\s+exists\s+)?([\w."`]+)\s*\(/gi)) {
      const table = bare(m[1]);
      const open = m.index + m[0].length - 1;
      const body = inside(sql, open);
      let from = 0;
      let depth = 0;
      const columns = [];
      for (let i = 0; i <= body.length; i++) { const c = body[i]; if (c === "(") depth++; else if (c === ")") depth--; else if ((c === "," && !depth) || i === body.length) { columns.push([from, body.slice(from, i)]); from = i + 1; } }
      for (const [start, text] of columns) {
        const name = text.trim().match(/^(["`]?\w+["`]?)\s/)?.[1];
        if (!name || /^(?:constraint|primary|foreign|unique|check|exclude|index|key|like)$/i.test(name)) continue;
        if (/\breferences\b/i.test(text)) keys.push({ table, column: bare(name), file, line: lineAt(sql, open + 1 + start + text.search(/\S/)) });
        if (/\bprimary\s+key\b|\bunique\b/i.test(text)) indexed.add(`${table}.${bare(name)}`);
      }
      constraints(table, body, open + 1);
    }
    for (const m of sql.matchAll(/\balter\s+table\s+(?:if\s+exists\s+)?(?:only\s+)?([\w."`]+)([^;]*)/gi)) {
      constraints(bare(m[1]), m[2], m.index + m[0].length - m[2].length);
      for (const c of m[2].matchAll(/\badd\s+(?:column\s+)?(?:if\s+not\s+exists\s+)?(["`]?\w+["`]?)\s+[^,;]*\breferences\b/gi)) if (!/^constraint$/i.test(c[1])) keys.push({ table: bare(m[1]), column: bare(c[1]), file, line: lineAt(sql, m.index) });
    }
    for (const m of sql.matchAll(/\bcreate\s+(?:unique\s+)?index\s+(?:concurrently\s+)?(?:if\s+not\s+exists\s+)?(?:[\w"`.]+\s+)?on\s+(?:only\s+)?([\w."`]+)\s*(?:using\s+\w+\s*)?\(([^;]*?)\)/gi)) indexed.add(`${bare(m[1])}.${firstColumn(m[2])}`);
    for (const m of sql.matchAll(/\b(create|alter|drop)\s+policy\s+(?:if\s+exists\s+)?("[^"]+"|\w+)\s+on\s+([\w."]+)([^;]*)/gi)) {
      const id = `${bare(m[3])}.${m[2].replaceAll('"', "").toLowerCase()}`;
      const slow = [...m[4].matchAll(/\b(?:auth\.(?:uid|jwt|role)|current_setting)\s*\(/gi)].some((c) => !/\bselect\s+$/i.test(m[4].slice(0, c.index)));
      if (slow) policies.set(id, { file: relative(file), rule: "policy", line: lineAt(sql, m.index), why: "runs once per row; write (select auth.uid()) so it runs once per query" });
      else policies.delete(id);
    }
    for (const m of sql.matchAll(/\bdrop\s+table\s+(?:if\s+exists\s+)?([\w."`]+)/gi)) for (let i = keys.length; i--; ) if (keys[i].table === bare(m[1])) keys.splice(i, 1);
    for (const m of sql.matchAll(/\bselect\s+(?:\w+\.)?\*\s+from\b/gi)) add("columns", m.index, "name the columns; a column added later would slow this down or leak");
    for (const m of sql.matchAll(/\boffset\s+(?:\$?\w+)/gi)) add("offset", m.index, "the database reads all skipped rows too; continue after the last row seen (keyset)");
  }
  // InnoDB makes this index by itself; Postgres and SQLite do not
  if (!mysql) for (const k of keys) if (!indexed.has(`${k.table}.${k.column}`)) found.push({ file: relative(k.file), rule: "index", line: k.line, why: `${k.table}.${k.column} points to another table but has no index; joins and deletes read the whole table` });
  return [...found, ...policies.values()];
}

function checkFiles(app, add) {
  for (const file of walk(app, /\.(png|jpe?g|webp|gif|avif|json|riv)$/i, ["ios", "android", "fastlane", "test", "src", "lib"])) {
    const size = fs.statSync(file).size;
    if (/[\\/](?:assets|public)[\\/]/.test(file) && size > LIMIT.assetKb * 1024) add(file, "size", 1, `${kb(size)} KB (at most ${LIMIT.assetKb}); use WebP or AVIF in the size it is shown`);
  }
  const page = path.join(app, "dist/index.html"); // only after a build
  if (!fs.existsSync(page)) return;
  const scripts = [...read(page).matchAll(/<(?:script[^>]+src|link[^>]+rel="modulepreload"[^>]+href)="\/?([^"]+\.js)"/g)].map((m) => path.join(app, "dist", m[1])).filter(fs.existsSync);
  const total = scripts.reduce((sum, f) => sum + gzipSync(fs.readFileSync(f)).length, 0);
  if (total > LIMIT.pageScriptKb * 1024) add(page, "size", 1, `the first page loads ${kb(total)} KB of compressed JavaScript (at most ${LIMIT.pageScriptKb}); load routes and heavy libraries when they are needed`);
}

export function checkPerformance(apps) {
  const found = [];
  const addTo = (file) => (rule, line, why) => found.push({ file: relative(file), rule, line, why });
  const sources = [...apps.map((a) => (fs.existsSync(path.join(a, "pubspec.yaml")) ? path.join(a, "lib") : a)), path.join(ROOT, "supabase/functions"), path.join(ROOT, "firebase/functions")];
  for (const dir of sources) for (const file of walk(dir, /\.(dart|ts|tsx|js|jsx|mjs|astro)$/, ["ios", "android", "test", "tests", "e2e", "scripts", "public", "assets"])) {
    if (/\.(test|spec|stories)\.|\.config\./.test(file)) continue;
    checkCode(file, addTo(file));
    if (file.endsWith(".dart")) checkDart(file, addTo(file));
  }
  for (const app of apps) checkFiles(app, (file, ...rest) => addTo(file)(...rest));
  const migrations = [...walk(ROOT, /\.sql$/, ["tests", "test", "seeds"])].filter((f) => /[\\/](?:migrations?|drizzle|schemas?)[\\/]/.test(f)).sort();
  return [...found, ...checkSql(migrations)];
}

if (isMain(import.meta)) {
  const apps = appsFrom(process.argv.slice(2));
  report(checkPerformance(apps), { name: "performance", section: "4.5, 13.14", exceptions: "performance-exceptions.json", summary: `${apps.length} app(s) and the database migrations` });
}
