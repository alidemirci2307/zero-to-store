// What can start now, and what decides the end date (RULES.md Section 17.4.1). Works from the
// "Depends" and "Estimate" columns of PLAN.md. The longest chain of dependent phases decides how
// long a project takes, not the number of subagents.
const DEFAULT_MIN = 60; // a phase without a readable estimate
export const MAX_PHASE_MIN = 120; // a longer phase on the longest chain should be split

const sum = (list, f) => list.reduce((n, x) => n + f(x), 0);

export function schedule(phases) {
  const by = new Map(phases.map((p) => [p.no, p]));
  const over = (p) => p.status === "done" || p.status === "cancelled";
  const open = phases.filter((p) => !over(p));
  const est = (p) => p.estimateMin ?? DEFAULT_MIN;
  const needs = (p) => p.deps.map((d) => by.get(d)).filter((d) => d && !over(d));
  const unknown = open.flatMap((p) => p.deps.filter((d) => !by.has(d)).map((d) => `${p.no} → ${d}`));

  // Longest way to the end of each phase; a phase met again on its own way is a circle
  const end = new Map();
  let circle = null;
  const visit = (p, way) => {
    if (end.has(p.no)) return end.get(p.no);
    if (way.includes(p.no)) { circle ??= [...way.slice(way.indexOf(p.no)), p.no]; return 0; }
    const start = Math.max(0, ...needs(p).map((d) => visit(d, [...way, p.no])));
    end.set(p.no, start + est(p));
    return start + est(p);
  };
  open.forEach((p) => visit(p, []));
  if (circle) return { open, unknown, circle, ready: [], chain: [], big: [], chainMin: 0, workMin: 0, width: 0, pace: null };

  const last = (list) => list.reduce((a, b) => (!a || end.get(b.no) > end.get(a.no) ? b : a), null);
  const chain = [];
  for (let p = last(open); p; p = last(needs(p))) chain.unshift(p);
  const starts = open.map((p) => end.get(p.no) - est(p));
  const width = Math.max(0, ...starts.map((s) => open.filter((p) => end.get(p.no) - est(p) <= s && s < end.get(p.no)).length));
  // How fast this project really is, compared with its estimates
  const timed = phases.filter((p) => p.status === "done" && p.estimateMin && p.durationMin);
  const pace = timed.length >= 3 ? sum(timed, (p) => p.durationMin) / sum(timed, (p) => p.estimateMin) : null;
  return {
    open, unknown, circle, chain, width, pace,
    ready: open.filter((p) => p.status === "todo" && !needs(p).length),
    big: chain.filter((p) => est(p) > MAX_PHASE_MIN),
    chainMin: chain.length ? end.get(chain.at(-1).no) : 0,
    workMin: sum(open, est),
  };
}

export const hours = (min) => { const m = Math.round(min); return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, "0") : ""}`; };

/** Lines for --status, and how many of them are errors. */
export function scheduleReport(phases) {
  const s = schedule(phases);
  const lines = [];
  if (!s.open.length) return { lines, errors: 0 };
  if (s.circle) return { lines: [`  ! phases wait for each other: ${s.circle.join(" → ")}`], errors: 1 };
  const nos = (list) => list.map((p) => p.no).join(", ");
  if (s.ready.length) lines.push(`START NOW${s.ready.length > 1 ? ", all at the same time" : ""}: ${nos(s.ready)}`);
  const real = s.pace ? `, about ${hours(s.chainMin * s.pace)} at this project's pace` : "";
  lines.push(`LONGEST CHAIN: ${s.chain.map((p) => p.no).join(" → ")} = ${hours(s.chainMin)} of ${hours(s.workMin)} estimated work${real}; up to ${s.width} at once`);
  for (const p of s.big) lines.push(`  ! ${p.no}: ${hours(p.estimateMin)} on the longest chain, everything waits for it: split it (at most ${hours(MAX_PHASE_MIN)}, RULES Section 17.4.1)`);
  for (const u of s.unknown) lines.push(`  ! ${u}: this phase does not exist`);
  return { lines, errors: s.unknown.length };
}
