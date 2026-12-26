#!/usr/bin/env node
// Compares the tools this project uses with the current STABLE versions of the official sources
// (RULES.md Section 1, "Versions"). Betas, release candidates and Node lines without LTS never count.
//   node scripts/check-versions.mjs            show the table; exit 1 when a line is out of support
//   node scripts/check-versions.mjs --write    also write them to .nvmrc, package.json and .fvmrc
// Then: flutter pub outdated, pnpm outdated, and every test again.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OS = { darwin: "macos", win32: "windows" }[process.platform] ?? "linux";
const SOURCES = {
  node: "https://nodejs.org/dist/index.json",
  schedule: "https://raw.githubusercontent.com/nodejs/Release/main/schedule.json",
  flutter: `https://storage.googleapis.com/flutter_infra_release/releases/releases_${OS}.json`,
  pnpm: "https://registry.npmjs.org/pnpm/latest",
};
const major = (v) => Number(String(v ?? "").match(/\d+/)?.[0] ?? NaN);

/** The newest version of the newest LTS line. */
export const newestLts = (index) => index.filter((r) => r.lts).map((r) => r.version.slice(1)).sort((a, b) => b.localeCompare(a, "en", { numeric: true }))[0];

export function newestFlutter(data) {
  const stable = data.releases.find((r) => r.hash === data.current_release.stable && r.channel === "stable");
  if (!stable) throw new Error("no stable Flutter release in the answer");
  return stable.version;
}

/** "ok" | "update" | "unsupported" for the Node line of the project. */
export function nodeState(current, newest, schedule, today = new Date()) {
  const line = schedule[`v${major(current)}`];
  if (!line?.lts || today < new Date(line.lts) || today >= new Date(line.end)) return "unsupported";
  return major(current) === major(newest) ? "ok" : "update";
}

const read = (f) => { try { return fs.readFileSync(path.join(ROOT, f), "utf8"); } catch { return null; } };
const json = (f) => JSON.parse(read(f) ?? "{}");

async function main() {
  const get = async (url) => {
    const r = await fetch(url, { signal: AbortSignal.timeout(20_000) });
    if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
    return r.json();
  };
  const [index, schedule, flutterData, pnpmData] = await Promise.all(Object.values(SOURCES).map(get));
  const newest = { node: newestLts(index), flutter: newestFlutter(flutterData), pnpm: pnpmData.version };
  const pkg = json("package.json");
  const mobile = fs.existsSync(path.join(ROOT, "apps/mobile"));
  const now = {
    node: read(".nvmrc")?.trim(),
    pnpm: pkg.packageManager?.match(/^pnpm@([\d.]+)/)?.[1],
    ...(mobile && { flutter: json("apps/mobile/.fvmrc").flutter }),
  };
  let bad = false;
  for (const [tool, current] of Object.entries(now)) {
    const state = !current ? "not set" : tool === "node" ? nodeState(current, newest.node, schedule) : current === newest[tool] ? "ok" : "update";
    if (state === "unsupported" || state === "not set") bad = true;
    console.log(`${tool.padEnd(8)} project ${String(current ?? "-").padEnd(10)} stable ${newest[tool].padEnd(10)} ${state}`);
  }
  if (!process.argv.includes("--write")) { process.exitCode = bad ? 1 : 0; return; }
  fs.writeFileSync(path.join(ROOT, ".nvmrc"), `${major(newest.node)}\n`);
  pkg.packageManager = `pnpm@${newest.pnpm}`;
  fs.writeFileSync(path.join(ROOT, "package.json"), `${JSON.stringify(pkg, null, 2)}\n`);
  if (mobile) fs.writeFileSync(path.join(ROOT, "apps/mobile/.fvmrc"), `${JSON.stringify({ flutter: newest.flutter })}\n`);
  console.log("written. Install the same versions here, then run every test before you commit.");
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(`ERROR: the current versions could not be read: ${e.message}`); process.exitCode = 2; });
}
