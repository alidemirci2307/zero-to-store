// Reads the PLAN.md index + docs/plan/phase-XX files and turns them into a structured
// plan. The markdown files are the single source; no copy is kept here.
// Expected format: assets/templates/PLAN.template.md and PHASE.template.md.
import fs from "node:fs";
import path from "node:path";
import { checkCases, readTestFile } from "./test-files.mjs";

// The words are read in English and Turkish (templates exist in both). In any other language the
// texts are translated but these words stay English; a translated table is still read by its shape.
// Only words that mean "cancelled": a phase marked [blocked] or [done] must not vanish from the plan
const CANCELLED = /^\[(?:iptal|cancel|annul|anul|geannul|storn|abgebrochen|abgesagt|zruš|отмен|скасов|dibatal|hủy|huỷ|ยกเลิก|ملغ|ألغ|בוטל|रद्द|キャンセル|中止|취소|取消)[^\]]*\]/iu;
const STATUS = [[/^\[x\]/i, "done"], [/^\[~\]/, "active"], [CANCELLED, "cancelled"], [/^\[ \]/, "todo"]];
const UNITS = { h: 60, hr: 60, hrs: 60, hour: 60, hours: 60, m: 1, min: 1, mins: 1, minute: 1, minutes: 1, d: 1440, day: 1440, days: 1440, w: 10080, week: 10080, weeks: 10080 };
const UNITS_TR = { ...UNITS, saat: 60, sa: 60, s: 60, dakika: 1, dk: 1, d: 1, "gün": 1440, g: 1440, hafta: 10080 }; // 2s, 1s30d, 45d
const HEADINGS = {
  criteria: "(?:Done Criteria|Bitti Kriterleri)",
  stats: "(?:Statistics|İstatistik)",
  log: "(?:Phase Completion Log|Faz Tamamlanma Günlüğü)",
  tests: "(?:Test Matrix|Test Matrisi)",
};
const CASE_TYPES = [[/^(happy|normal)/i, "happy"], [/^(edge|sınır|uç)/i, "edge"], [/^(negative|negatif)/i, "negative"]];

// "2h", "1h30m", "1.5 h", "3 days" -> minutes. An unknown unit gives null: no number is better than a wrong one
export function parseDuration(text, turkish = false) {
  const units = turkish ? UNITS_TR : UNITS;
  const parts = [...String(text ?? "").toLowerCase().matchAll(/(\d+(?:[.,]\d+)?)\s*(\p{L}*)/gu)];
  if (!parts.length || parts.some(([, , unit]) => !Object.hasOwn(units, unit))) return null;
  return Math.round(parts.reduce((sum, [, num, unit]) => sum + parseFloat(num.replace(",", ".")) * units[unit], 0));
}

const splitRow = (line) => line.trim().replace(/^\|/, "").replace(/(?<!\\)\|$/, "").split(/(?<!\\)\|/).map((s) => s.trim().replace(/\\\|/g, "|"));

// Text under a "## Heading" (up to the next ## heading)
function sectionText(md, heading) {
  const m = md.match(new RegExp(`^##\\s+${heading}[^\\n]*\\n([\\s\\S]*?)(?=^##\\s|(?![\\s\\S]))`, "m"));
  return m ? m[1] : null;
}

// "## Test Matrix" of a phase file: | # | Type | Situation | Expected result | Test |
// (RULES.md Section 19). Test = `path/to/test` → name of the test, or "manual: why" / "elle: neden".
// Returns null when the phase has no such section (phases written before Section 19).
// A matrix under a translated heading is found by its shape: five columns, first "#", rows T1, T2, …
function matrixByShape(md) {
  const lines = md.replace(/<!--[\s\S]*?-->/g, "").split("\n");
  const at = lines.findIndex((l, i) => /^\|\s*#\s*\|/.test(l) && splitRow(l).length === 5 && /^\|\s*T\d+\s*\|/i.test(lines[i + 2] ?? ""));
  if (at < 0) return null;
  const end = lines.findIndex((l, i) => i > at && !l.trim().startsWith("|"));
  return lines.slice(at, end < 0 ? undefined : end).join("\n");
}

// readFile: path -> text of the test file, or null when it does not exist
export function readMatrix(md, readFile) {
  const text = (sectionText(md, HEADINGS.tests) ?? matrixByShape(md))?.replace(/<!--[\s\S]*?-->/g, "");
  if (text == null) return null;
  const result = { none: false, happy: 0, edge: 0, negative: 0, manual: 0, untested: [], badType: [] };
  const cases = [];
  const rows = text.split("\n").filter((l) => l.trim().startsWith("|")).slice(2).map(splitRow);
  for (const [id = "?", type = "", situation = "", , test = ""] of rows) {
    if (!situation || /^(\.{3}|…)$/.test(situation)) continue; // an unfilled template row proves nothing
    const kind = CASE_TYPES.find(([re]) => re.test(type))?.[1];
    if (kind) result[kind]++; else result.badType.push(id);
    // `file` → name, or `file → name`; several files in one row are possible
    const files = [...test.matchAll(/`([^`]+)`(?:\s*(?:→|->)\s*([^`]+))?/g)].map(([, code, after]) => {
      const [file, inside] = code.split(/\s*(?:→|->|::)\s*/);
      return { id, file: file.trim(), name: (inside ?? after ?? "").trim().replace(/^["'“”]|["'“”,;]+$/g, "") };
    });
    if (/^(manual|elle)\s*:\s*\S/i.test(test)) result.manual++;
    else if (!files.length) result.untested.push(id);
    else cases.push(...files);
  }
  result.none = !rows.length && /^\s*(?:[-*]\s*)?(none|yok)\s*[—–:-]\s*\S/im.test(text); // needs a reason
  return { ...result, ...checkCases(cases, readFile) };
}

export function createPlan({ root }) {
  const planDir = path.join(root, "docs", "plan") + path.sep;

  function readPhase(rel) {
    if (!rel) return { markdown: null, missing: true };
    const abs = path.resolve(root, rel);
    if (!abs.startsWith(planDir) || !fs.existsSync(abs)) return { markdown: null, missing: true };
    const md = fs.readFileSync(abs, "utf8");
    const crit = sectionText(md, HEADINGS.criteria) ?? md;
    return {
      markdown: md,
      tests: readMatrix(md, (f) => readTestFile(path.resolve(root, f))),
      criteria: {
        done: (crit.match(/^\s*[-*]\s+\[x\]/gim) ?? []).length,
        total: (crit.match(/^\s*[-*]\s+\[[ x]\]/gim) ?? []).length,
      },
      goal: md.match(/^\s*-\s*(?:In scope|Yapılacak):\s*(.+)$/m)?.[1]?.trim() ?? "",
    };
  }

  function parsePhases(lines) {
    let hi = lines.findIndex((l) => /^\|\s*#\s*\|\s*(?:Phase|Faz)\s*\|/i.test(l));
    const known = hi >= 0;
    if (!known) hi = lines.findIndex((l, i) => /^\|\s*#\s*\|/.test(l) && splitRow(l).length >= 10 && /^\|[\s:|-]+$/.test(lines[i + 1] ?? ""));
    if (hi < 0) return [];
    const turkish = /^\|\s*#\s*\|\s*Faz/i.test(lines[hi]);
    const header = splitRow(lines[hi]).map((h) => h.toLocaleLowerCase("tr"));
    const col = (...names) => header.findIndex((h) => names.some((n) => h.startsWith(n)));
    // Translated headers: the template's column order counts
    const C = !known ? { name: 1, status: 2, deps: 3, group: 4, est: 5, start: 6, end: 7, dur: 8, file: 9 } : {
      name: col("phase", "faz"), status: col("status", "durum"), deps: col("depends", "bağlı"),
      group: col("group", "grup"), est: col("estimate", "tahmin"), start: col("start", "başlangıç"),
      end: col("end", "bitiş"), dur: col("duration", "süre"), file: col("file", "dosya"),
    };
    const phases = [];
    for (let i = hi + 2; i < lines.length && lines[i].trim().startsWith("|"); i++) {
      const cells = splitRow(lines[i]);
      const get = (k) => (C[k] >= 0 ? cells[C[k]] ?? "" : "");
      const statusCell = get("status");
      const status = STATUS.find(([re]) => re.test(statusCell))?.[1];
      const file = get("file").match(/\]\(([^)]+)\)/)?.[1] ?? get("file");
      phases.push({
        no: cells[0],
        name: get("name"),
        status: status ?? "todo",
        badStatus: !status && statusCell.startsWith("[") ? statusCell.match(/^\[[^\]]*\]?/)[0] : null,
        statusNote: statusCell.replace(/^\[[^\]]*\]\s*/, "").replace(/^[—–-]\s*/, ""),
        deps: get("deps").split(/[,\s]+/).filter((d) => /^\d+$/.test(d)),
        group: get("group"),
        estimate: get("est"),
        estimateMin: parseDuration(get("est"), turkish),
        start: get("start"),
        end: get("end"),
        duration: get("dur"),
        durationMin: parseDuration(get("dur"), turkish),
        file,
        ...readPhase(file),
      });
    }
    return phases;
  }

  function load() {
    const file = path.join(root, "PLAN.md");
    if (!fs.existsSync(file)) return { exists: false, phases: [] };
    const text = fs.readFileSync(file, "utf8");
    const list = (heading) => (sectionText(text, heading) ?? "")
      .replace(/<!--[\s\S]*?-->/g, "")
      .split("\n").map((l) => l.trim()).filter((l) => /^[-*]\s/.test(l)).map((l) => l.replace(/^[-*]\s+/, ""));
    return {
      exists: true,
      title: text.match(/^#\s+(.+)$/m)?.[1] ?? "Plan",
      graph: text.match(/```[^\n]*\n([\s\S]*?)```/)?.[1] ?? "",
      phases: parsePhases(text.split("\n")),
      stats: list(HEADINGS.stats),
      log: list(HEADINGS.log),
      updatedAt: fs.statSync(file).mtime.toISOString(),
    };
  }

  return { load };
}
