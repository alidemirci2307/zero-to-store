// `node hub/server.mjs --status`: the summary Claude reads at session start and at every phase
// transition. Returns the exit code: 1 when a record or a finished phase breaks the rules.
import fs from "node:fs";
import path from "node:path";
import { readJson } from "./needs.mjs";
import { scheduleReport } from "./schedule.mjs";
import { STRINGS } from "../public/strings.js";

const list = (ids) => [...new Set(ids)].join(", ");

// Problems of one phase's test matrix (RULES.md Section 19); [text, isError]
export function matrixProblems(phase) {
  const t = phase.tests;
  const done = phase.status === "done";
  if (phase.status === "cancelled" || !phase.markdown) return [];
  if (!t) return done ? [] : [["no Test Matrix yet: write the happy, edge and negative cases before coding", false]]; // done: see printStatus
  if (t.none) return [];
  const out = [];
  const total = t.happy + t.edge + t.negative;
  if (!total && !done) return [["the Test Matrix is empty: write the cases before coding", false]];
  if (!t.edge) out.push("no edge case");
  if (!t.negative) out.push("no negative case");
  if (t.badType.length) out.push(`type must be happy, edge or negative: ${list(t.badType)}`);
  if (done && t.untested.length) out.push(`cases without a test: ${list(t.untested)}`);
  if (done) {
    if (t.missing.length) out.push(`test file not found: ${list(t.missing)}`);
    if (t.empty.length) out.push(`no test inside: ${list(t.empty)}`);
    if (t.skipped.length) out.push(`skipped or "only" tests in: ${list(t.skipped)}`);
    if (t.unknownName.length) out.push(`no test with this name in the file: ${list(t.unknownName)}`);
    if (t.tooFew.length) out.push(`fewer tests than cases, write "\`file\` → test name" in the matrix: ${list(t.tooFew)}`);
  }
  return out.map((text) => [text, done]);
}

// Claude must not be able to read the values it moves (RULES.md Section 16.8)
function inboxIsDenied(root) {
  const deny = readJson(path.join(root, ".claude", "settings.json"))?.permissions?.deny;
  return Array.isArray(deny) && deny.some((r) => /^Read\(.*hub\/inbox/.test(r));
}

// hub/strings.json: the page's texts in another language. Missing texts are shown in English.
function stringsProblems(own, base) {
  if (!own) return [];
  const slots = (s) => (String(s).match(/\{\w+\}/g) ?? []).sort().join();
  const out = [];
  const missing = Object.keys(base).filter((k) => !own.strings?.[k]);
  const broken = Object.keys(base).filter((k) => own.strings?.[k] && slots(own.strings[k]) !== slots(base[k]));
  if (!own.lang || own.lang === "xx") out.push('"lang" must be a language code such as "es"');
  if (missing.length) out.push(`${missing.length} texts missing, shown in English (${missing.slice(0, 5).join(", ")}${missing.length > 5 ? ", …" : ""})`);
  if (broken.length) out.push(`placeholders in {braces} must stay as they are: ${broken.join(", ")}`);
  return out;
}

export function printStatus({ project, live, plan, needs, ops, vault, root }) {
  let bad = 0;
  console.log(`Project Hub — ${project}`);
  console.log(live ? `Server: http://127.0.0.1:${live.port} (running)` : "Server: stopped (node hub/server.mjs --open)");

  const p = plan.load();
  if (p.exists) {
    const by = (s) => p.phases.filter((f) => f.status === s);
    console.log(`\nPLAN: ${by("done").length}/${p.phases.filter((f) => f.status !== "cancelled").length} phases done`);
    for (const f of by("active")) console.log(`  ~ ${f.no} ${f.name}${f.statusNote ? ` (${f.statusNote})` : ""}`);
    for (const f of p.phases.filter((x) => x.missing)) console.log(`  ! ${f.no}: phase file not found (${f.file || "File column is empty"})`);
    const sum = (k) => p.phases.reduce((n, f) => n + (f.status === "cancelled" ? 0 : f.tests?.[k] ?? 0), 0);
    const total = sum("happy") + sum("edge") + sum("negative");
    if (total) console.log(`TESTS: ${total} cases (${sum("happy")} happy · ${sum("edge")} edge · ${sum("negative")} negative), ${sum("manual")} by hand`);
    if (!p.phases.length) { bad++; console.log("  ! no phase table found: in every language keep the template's table and its words (# | Phase | Status | Depends | …)"); }
    for (const f of p.phases.filter((x) => x.badStatus)) { bad++; console.log(`  ! ${f.no}: unknown status ${f.badStatus}, counted as not started: use [ ], [~], [x] or [cancelled]`); }
    const old = p.phases.filter((f) => f.status === "done" && f.markdown && !f.tests).map((f) => f.no);
    if (old.length) console.log(`  ! ${old.join(", ")}: finished without a Test Matrix (right only for phases finished before RULES Section 19 existed)`);
    for (const f of p.phases.filter((x) => x.status === "done" && x.criteria?.done < x.criteria?.total)) { bad++; console.log(`  ! ${f.no}: marked done, but ${f.criteria.total - f.criteria.done} of ${f.criteria.total} done criteria are not ticked`); }
    for (const f of p.phases) for (const [text, isError] of matrixProblems(f)) { if (isError) bad++; console.log(`  ! ${f.no}: ${isError ? "marked done, but " : ""}${text}`); }
    const next = scheduleReport(p.phases);
    bad += next.errors;
    for (const line of next.lines) console.log(line);
  } else {
    console.log("\nPLAN: PLAN.md not found");
  }

  const items = needs.load();
  const groups = {
    claude: "CLAUDE — do these yourself, without asking for the value (hub/SECRETS.md)",
    submitted: "SUBMITTED — process", rejected: "REJECTED — user will fix", pending: "PENDING — only the user can do these", invalid: "INVALID RECORD",
  };
  for (const [status, label] of Object.entries(groups)) {
    const found = items.filter((i) => i.status === status);
    if (!found.length) continue;
    console.log(`\n${label}: ${found.length}`);
    for (const i of found) {
      const next = status === "submitted" ? "  -> node hub/secret.mjs show " + i.id : status === "claude" && i.inInbox ? "  -> value is in the inbox: put it in place" : "";
      const why = i.onlyUser && status !== "submitted" ? ` (${i.onlyUser})` : "";
      const ph = i.phases?.length ? ` {phase ${i.phases.join(",")}}` : "";
      console.log(`  - ${i.id} [${i.priority ?? "medium"}] ${i.title}${why}${ph}${next}`);
    }
  }
  console.log(`\nNEEDS: ${items.filter((i) => i.status === "processed").length} / ${items.length} done`);

  const o = ops.load();
  if (o.enabled || o.metrics.length) {
    const last = o.metrics.at(-1);
    console.log(`OPS: autonomy ${o.autonomy ?? "?"} · ${o.metrics.length} days of metrics (last ${last?.date ?? "—"}) · ${o.reports.length} reports${o.locked ? " · LOCKED (ops/.lock)" : ""}${o.skippedLines ? ` · ${o.skippedLines} unreadable metrics lines` : ""}`);
  }

  const phaseNos = new Set(p.phases.map((f) => String(parseInt(f.no, 10))));
  for (const i of items) {
    const errs = i.status === "invalid" ? ["unreadable"] : needs.validate(i);
    for (const ph of i.phases ?? []) if (p.exists && !phaseNos.has(String(parseInt(ph, 10)))) errs.push(`unknown phase: ${ph}`);
    if (errs.length) { bad++; console.log(`! ${i.id}: ${errs.join("; ")}`); }
  }

  // Values must not stay behind: closed records, and inbox entries no record knows about
  const closed = items.filter((i) => i.inInbox && ["processed", "cancelled"].includes(i.status)).map((i) => i.id);
  const known = new Set(items.map((i) => i.id));
  const stray = fs.existsSync(needs.inbox)
    ? fs.readdirSync(needs.inbox).filter((f) => f.endsWith(".json") && !f.startsWith(".") && !known.has(f.slice(0, -5))).map((f) => f.slice(0, -5)) : [];
  for (const id of closed) console.log(`! ${id}: closed, but hub/inbox still holds its values -> node hub/secret.mjs clean ${id}`);
  for (const id of stray) console.log(`! ${id}: value in hub/inbox without a record -> write hub/needs/${id}.json or clean it`);
  for (const text of vault.problems()) console.log(`! ${text}`);
  for (const text of stringsProblems(readJson(path.join(root, "hub", "strings.json")), STRINGS.en)) console.log(`! hub/strings.json: ${text}`);
  if (!inboxIsDenied(root)) console.log("! .claude/settings.json does not block reading hub/inbox: add the deny rules from the skeleton (hub/SECRETS.md)");
  return bad ? 1 : 0;
}
