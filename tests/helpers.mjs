// Shared helpers: a throwaway project with a copy of the hub, and fake command-line tools.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const SKILL = path.join(REPO, "skills/zero-to-store");

export function tempDir(t, prefix = "zts-") {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

export const write = (file, text, opts) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text, opts); return file; };
export const read = (file) => fs.readFileSync(file, "utf8");
export const git = (cwd, ...args) => execFileSync("git", ["-c", "user.name=T", "-c", "user.email=t@example.com", ...args], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

// need: extra fields of the record; fields default to one secret called api_key
export function record(id, need = {}) {
  return {
    id, title: id, summary: "s", why: "w", status: "pending", phases: [], steps: [{ title: "x" }],
    fields: [{ key: "api_key", label: "API key", type: "secret" }], ...need,
  };
}

export function project(t, { records = [], gitignore = "hub/inbox/\n.env\n", repo = true } = {}) {
  const root = tempDir(t);
  const hub = path.join(root, "hub");
  fs.cpSync(path.join(SKILL, "assets/project-hub"), hub, { recursive: true, filter: (s) => !["examples", "inbox"].includes(path.basename(s)) });
  for (const r of records) write(path.join(hub, "needs", `${r.id}.json`), JSON.stringify(r));
  if (repo) { git(root, "init", "-q", "-b", "main"); write(path.join(root, ".gitignore"), gitignore); }
  const downloads = path.join(root, "..", `${path.basename(root)}-downloads`);
  fs.mkdirSync(downloads);
  t.after(() => fs.rmSync(downloads, { recursive: true, force: true }));
  // The fake clipboard is a file; every clipboard tool of every platform maps to it
  const bin = path.join(root, "fakebin");
  const board = path.join(bin, "board");
  write(board, "");
  const tool = (name, body) => write(path.join(bin, name), `#!/bin/sh\n${body}\n`, { mode: 0o755 });
  tool("pbpaste", `cat "${board}"`);
  tool("pbcopy", `cat > "${board}"`);
  tool("xclip", `case "$*" in *-o*) cat "${board}" ;; *) cat > "${board}" ;; esac`);
  const env = { ...process.env, PATH: `${bin}:${process.env.PATH}`, HUB_DOWNLOADS: downloads, WAYLAND_DISPLAY: "" };
  const secret = (args, opts = {}) => {
    const r = spawnSync(process.execPath, [path.join(hub, "secret.mjs"), ...args], { cwd: root, env, encoding: "utf8", input: "", ...opts });
    return { code: r.status, out: r.stdout + r.stderr, stdout: r.stdout, stderr: r.stderr };
  };
  const hubRun = (flag) => {
    const r = spawnSync(process.execPath, [path.join(hub, "server.mjs"), flag], { cwd: root, env, encoding: "utf8" });
    return { code: r.status, out: r.stdout + r.stderr };
  };
  const status = () => hubRun("--status");
  return {
    root, hub, downloads, bin, env, secret, status, hubRun,
    copy: (text) => fs.writeFileSync(board, text), // what a console's Copy button does
    clipboard: () => read(board),
    slot: (id) => JSON.parse(read(path.join(hub, "inbox", `${id}.json`))),
    hasSlot: (id) => fs.existsSync(path.join(hub, "inbox", `${id}.json`)),
    update: (id, change) => { const f = path.join(hub, "needs", `${id}.json`); fs.writeFileSync(f, JSON.stringify({ ...JSON.parse(read(f)), ...change })); },
  };
}
