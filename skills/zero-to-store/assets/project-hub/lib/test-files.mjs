// Looks into the test files a Test Matrix names (RULES.md Section 19.9): a file that exists but
// holds no test, or a skipped one, proves nothing.
import fs from "node:fs";
import path from "node:path";

const CALLS = {
  code: /(?<![\w.$])(?:test|testWidgets|it|blocTest|patrolTest|goldenTest|testGoldens|Deno\.test)(?:\.(?:each|concurrent|serial))?\s*(?:<[^>\n]*>)?\s*[(`]/g,
  sql: /\b(?:ok|is|isnt|matches|cmp_ok|throws_\w+|lives_ok|results_\w+|is_empty|isnt_empty|set_\w*eq|bag_\w*eq|row_eq|policies_are|has_\w+|hasnt_\w+|\w+_privs_are)\s*\(/gi,
};
const SKIPS = {
  code: /\bskip:\s*(?:true\b|r?['\"`]|!|Platform\b|k?[iI]s[A-Z])|@Skip\b|(?<![\w$])(?:test|it|describe|suite|Deno\.test)\.(?:skip|todo|fixme|only|ignore)\b|(?<![\w$.])x(?:it|test|describe)\s*\(/,
  sql: /\b(?:skip|todo|todo_start)\s*\(/i,
};
const kindOf = (file) => (/\.(dart|[cm]?[jt]sx?)$/.test(file) ? "code" : /\.sql$/.test(file) ? "sql" : null);
const squash = (s) => s.replace(/\s+/g, " ").toLowerCase();

/** The text of a test file, of all files of a folder, or null when it does not exist. */
export function readTestFile(abs) {
  const info = fs.statSync(abs, { throwIfNoEntry: false });
  if (!info) return null;
  if (!info.isDirectory()) return fs.readFileSync(abs, "utf8");
  return fs.readdirSync(abs, { recursive: true }).map((f) => path.join(abs, String(f))).filter(kindOf).map((f) => fs.readFileSync(f, "utf8")).join("\n");
}

/** How many tests a file holds. Kinds this tool cannot read count as "enough" when they are not empty. */
export function inspect(file, text) {
  const isFolder = !path.extname(file);
  const kind = kindOf(file) ?? (isFolder ? "code" : null);
  const code = text.replace(/^\s*(?:\/\/|--).*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
  if (!code.trim()) return { count: 0, skipped: false };
  if (!kind) return { count: Infinity, skipped: false };
  const count = (code.match(CALLS[kind]) ?? []).length + (isFolder ? (code.match(CALLS.sql) ?? []).length : 0);
  return { count, skipped: SKIPS[kind].test(code) };
}

/** cases: [{ id, file, name }], read: file -> text | null. Fills the lists of the matrix result. */
export function checkCases(cases, read) {
  const out = { missing: [], empty: [], skipped: [], unknownName: [], tooFew: [] };
  const byFile = Map.groupBy(cases, (c) => c.file);
  for (const [file, rows] of byFile) {
    const text = read(file);
    if (text == null) { out.missing.push(file); continue; }
    const { count, skipped } = inspect(file, text);
    if (!count) { out.empty.push(file); continue; }
    if (skipped) out.skipped.push(file);
    const named = rows.filter((r) => r.name);
    for (const r of named) if (!squash(text).includes(squash(r.name))) out.unknownName.push(`${r.id} "${r.name}"`);
    if (rows.length - named.length > count) out.tooFew.push(`${file} (${count} for ${rows.length - named.length} cases)`);
  }
  return out;
}
