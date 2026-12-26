// Moves keys and passwords from where they are created to where they are used WITHOUT
// showing them (RULES.md Section 16.8). Used only by hub/secret.mjs, which prints facts
// ("saved, format ok"), never values. Values rest in hub/inbox/ (gitignored, mode 0600).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync, spawn } from "node:child_process";
import { readJson, ensureInbox, ID_RE } from "./needs.mjs";
import { SecretError, checkValue, keyFacts, createMasker, maskLoose, quoteEnv } from "./secret-checks.mjs";

const FIELD_RE = /^[A-Za-z0-9_-]{1,64}$/;
const ENV_RE = /^[A-Za-z_][A-Za-z0-9_.]{0,127}$/;
const VALUE_TYPES = ["secret", "text", "textarea", "select"];
const ARM_TTL_MS = 10 * 60_000;
const FRESH_MS = 15 * 60_000;
const MAX_FILE = 20 * 1024 * 1024;
const PARTIAL = /\.(crdownload|part|partial|download|tmp)$/i;
const fail = (message) => { throw new SecretError(message); };
const has = (obj, key) => Object.hasOwn(obj, key);
const expandHome = (p) => (p === "~" || p.startsWith("~/") ? path.join(os.homedir(), p.slice(1)) : p);

export function createSecrets({ hub, root, clipboard, downloads = process.env.HUB_DOWNLOADS || path.join(os.homedir(), "Downloads") }) {
  const inbox = path.join(hub, "inbox");
  const armFile = path.join(inbox, ".armed");
  const slotFile = (id) => path.join(inbox, `${id}.json`);
  const filesDir = (id) => path.join(inbox, "files", id);

  function recordOf(id) {
    if (!ID_RE.test(id ?? "")) fail("the need id has lowercase letters, digits and hyphens (e.g. asc-api-key)");
    const file = path.join(hub, "needs", `${id}.json`);
    if (!fs.existsSync(file)) return null;
    return readJson(file) ?? fail(`hub/needs/${id}.json is not valid JSON`);
  }

  // The record's field definition; without a record only the generic checks apply
  function fieldOf(id, key, types) {
    const record = recordOf(id);
    if (!FIELD_RE.test(key ?? "")) fail("a field name is required (letters, digits, _ or -)");
    if (!record) return { key, type: types[0], label: key };
    if (["processed", "cancelled"].includes(record.status)) fail(`${id} is already closed; set its status back to "pending" to replace the value`);
    const field = (record.fields ?? []).find((f) => f.key === key);
    if (!field) fail(`hub/needs/${id}.json has no field "${key}" (it has: ${(record.fields ?? []).map((f) => f.key).join(", ") || "none"})`);
    if (!types.includes(field.type)) fail(`${id}.${key} is a "${field.type}" field; ${field.type === "file" ? "use the `file` command" : "it does not take this kind of value"}`);
    return field;
  }

  const slot = (id) => ({ id, submittedAt: null, values: {}, files: {}, note: "", ...readJson(slotFile(id), {}) });

  function writeSlot(id, data) {
    ensureInbox(inbox);
    const tmp = `${slotFile(id)}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify({ ...data, submittedAt: new Date().toISOString() }, null, 2), { mode: 0o600 });
    fs.renameSync(tmp, slotFile(id)); // never a half-written slot
  }

  const taken = (id, key, force) => {
    const s = slot(id);
    if (!force && (has(s.values, key) || has(s.files, key))) fail(`${id}.${key} already holds a value; add --force to replace it (or \`clean ${id}\` first)`);
    return s;
  };

  function putValue(id, key, raw, { force = false, spaces = false } = {}) {
    const field = fieldOf(id, key, VALUE_TYPES);
    const data = taken(id, key, force);
    const secretKeys = new Set((recordOf(id)?.fields ?? []).filter((f) => f.type === "secret").map((f) => f.key));
    const others = Object.entries(data.values).filter(([k]) => k !== key && (secretKeys.has(k) || !secretKeys.size));
    const value = checkValue(field, raw, { others, spaces });
    data.values[key] = value;
    writeSlot(id, data);
    return `${id}.${key} saved without showing it (${field.pattern ? "format ok" : `${value.length} characters, no format to check`})`;
  }

  function arm() {
    ensureInbox(inbox);
    clipboard.clear();
    if (clipboard.read().trim()) fail("the clipboard could not be emptied, so an old value could be saved by mistake; use `file` or `stdin` instead");
    fs.writeFileSync(armFile, String(Date.now()));
    return "clipboard emptied. Click the console's Copy button now, then run `clip` (within 10 minutes)";
  }

  function clip(id, key, opts) {
    fieldOf(id, key, VALUE_TYPES);
    const armedAt = fs.existsSync(armFile) ? Number(fs.readFileSync(armFile, "utf8")) : 0;
    if (Date.now() - armedAt > ARM_TTL_MS) fail("run `arm` first, then click the Copy button: otherwise an old clipboard value could be saved by mistake");
    const text = clipboard.read();
    if (!text.trim()) fail("the clipboard is still empty, so the Copy click did not land. Bring the tab to the front, click Copy again and repeat `clip`; do not reveal the value on the page");
    clipboard.clear();
    fs.rmSync(armFile, { force: true });
    return putValue(id, key, text, opts);
  }

  function gen(id, key, { bytes = 32, hex = false, force } = {}) {
    if (!Number.isInteger(bytes) || bytes < 16 || bytes > 128) fail("--bytes must be a whole number from 16 to 128");
    return putValue(id, key, crypto.randomBytes(bytes).toString(hex ? "hex" : "base64url"), { force });
  }

  // "AuthKey_*.p8" -> the one fresh match in ~/Downloads; a plain path -> that file
  function pickFile(arg) {
    if (!arg) fail("a file path or a pattern such as 'AuthKey_*.p8' is required");
    if (!arg.includes("*")) {
      const file = path.resolve(expandHome(arg));
      if (!fs.existsSync(file) || !fs.statSync(file).isFile()) fail(`file not found: ${arg}`);
      return { file, fresh: false };
    }
    const dir = path.dirname(arg) !== "." ? path.resolve(expandHome(path.dirname(arg))) : downloads;
    if (dir.includes("*") || !fs.existsSync(dir)) fail(`folder not found: ${dir}`);
    const re = new RegExp(`^${path.basename(arg).split("*").map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*")}$`, "i");
    const age = (n) => Date.now() - (fs.statSync(path.join(dir, n), { throwIfNoEntry: false })?.mtimeMs ?? 0);
    const names = fs.readdirSync(dir).filter((n) => age(n) < FRESH_MS);
    const matches = names.filter((n) => re.test(n) && !PARTIAL.test(n) && fs.statSync(path.join(dir, n)).isFile());
    if (matches.length > 1) fail(`several fresh files match ${arg}: ${matches.join(", ")}. Pass the full path of the right one`);
    if (!matches.length) fail(names.some((n) => PARTIAL.test(n)) ? "the download has not finished yet; try again in a moment" : `no file matching ${arg} arrived in ${dir} in the last 15 minutes`);
    return { file: path.join(dir, matches[0]), fresh: true };
  }

  // Fresh downloads are moved (no copy of a key is left behind); the user's own files are copied
  function putFile(id, key, arg, { move = false, force = false } = {}) {
    const field = fieldOf(id, key, ["file"]);
    const { file, fresh } = pickFile(arg);
    const accept = String(field.accept ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
    if (accept.length && !accept.includes(path.extname(file).toLowerCase())) fail(`${path.basename(file)} is not a ${accept.join(" / ")} file`);
    if (fs.statSync(file).size > MAX_FILE) fail("the file is larger than 20 MB");
    const buf = fs.readFileSync(file);
    const facts = keyFacts(path.basename(file), buf);
    const data = taken(id, key, force);
    const name = path.basename(file).replace(/[^\w.-]/g, "_");
    const dest = path.join(filesDir(id), `${key}__${name}`);
    fs.mkdirSync(filesDir(id), { recursive: true });
    if (data.files[key]) fs.rmSync(path.resolve(root, data.files[key].path), { force: true });
    fs.writeFileSync(dest, buf, { mode: 0o600 });
    data.files[key] = { name, size: buf.length, path: path.relative(root, dest) };
    writeSlot(id, data);
    if (fresh || move) fs.rmSync(file); // the project may be on another disk, so copy + delete instead of rename
    return `${id}.${key} saved: ${name} (${facts})${fresh || move ? ", removed from its old place" : "; the original file stays where it is"}`;
  }

  function take(id, key) {
    recordOf(id);
    const s = slot(id);
    if (has(s.values, key ?? "")) return { text: String(s.values[key]) };
    if (has(s.files, key ?? "")) {
      const file = path.resolve(root, s.files[key].path);
      return { file, buf: fs.existsSync(file) ? fs.readFileSync(file) : fail(`the stored file of ${id}.${key} is gone; fetch it again`) };
    }
    return fail(`nothing is stored for ${id}.${key ?? "?"}; get it first with arm + clip, file, stdin or gen`);
  }

  // Targets stay inside the project and out of git, unless the caller says otherwise on purpose
  function checkedTarget(rel, allowTracked) {
    if (!rel) fail("a target path is required");
    const abs = path.resolve(root, rel);
    let dir = path.dirname(abs);
    while (!fs.existsSync(dir)) dir = path.dirname(dir);
    const inside = path.relative(fs.realpathSync(root), path.join(fs.realpathSync(dir), path.relative(dir, abs)));
    if (!inside || inside.startsWith("..") || path.isAbsolute(inside)) fail(`${rel} is outside the project`);
    const git = (...a) => { try { execFileSync("git", ["-C", root, ...a], { stdio: "ignore" }); return true; } catch { return false; } };
    const visible = git("rev-parse", "--is-inside-work-tree") && (git("ls-files", "--error-unmatch", "--", abs) || !git("check-ignore", "-q", "--", abs));
    if (visible && !allowTracked) fail(`${rel} is not gitignored, so the secret would be committed. Ignore it first, or add --allow-tracked if it really is meant to be public`);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    return { abs, visible };
  }

  const writePrivate = (abs, data) => { fs.writeFileSync(abs, data, { mode: 0o600 }); fs.chmodSync(abs, 0o600); };

  // pairs: NAME=field (from the inbox) or NAME==text (plain, not secret)
  function toEnv(id, rel, pairs, { allowTracked = false } = {}) {
    if (!pairs.length) fail("give at least one NAME=field");
    const entries = pairs.map((p) => {
      const [, name, plain, rest] = p.match(/^([^=]+)=(=?)(.*)$/s) ?? fail(`"${p}" is not NAME=field`);
      if (!ENV_RE.test(name)) fail(`"${name}" is not a valid variable name`);
      const got = plain ? { text: rest } : take(id, rest);
      return [name, got.text ?? fail(`${id}.${rest} is a file; use \`place\` or \`pipe --base64\``)];
    });
    const { abs, visible } = checkedTarget(rel, allowTracked);
    const old = fs.existsSync(abs) ? fs.readFileSync(abs, "utf8") : "";
    const lines = old.trim() ? old.replace(/\r?\n$/, "").split(/\r?\n/) : [];
    for (const [name, value] of entries) {
      const line = `${name}=${quoteEnv(value, path.extname(abs))}`;
      const at = lines.findIndex((l) => l.startsWith(`${name}=`));
      if (at < 0) lines.push(line); else lines[at] = line;
    }
    writePrivate(abs, `${lines.join("\n")}\n`);
    return `${entries.map(([n]) => n).join(", ")} written to ${rel}${visible ? " (NOT gitignored: it will be committed)" : ""}`;
  }

  function place(id, key, rel, { force = false, allowTracked = false } = {}) {
    const got = take(id, key);
    const { abs, visible } = checkedTarget(rel, allowTracked);
    if (fs.existsSync(abs) && !force) fail(`${rel} already exists; add --force to replace it`);
    writePrivate(abs, got.buf ?? got.text);
    return `${id}.${key} placed at ${rel}${visible ? " (NOT gitignored: it will be committed)" : ""}`;
  }

  // Runs a command that needs the value: in its environment (run) or on its stdin (pipe). Output is masked.
  function child(id, { env = [], stdinKey = null, base64 = false, cmd }) {
    if (!cmd?.length) fail("put the command after `--`");
    const vars = {};
    const hidden = [];
    const use = (key) => { const got = take(id, key); hidden.push(got.buf ? got.buf.toString("utf8") : got.text); return got; };
    for (const pair of env) {
      const [, name, key] = pair.match(/^([^=]+)=(.+)$/) ?? fail(`"${pair}" is not NAME=field`);
      if (!ENV_RE.test(name)) fail(`"${name}" is not a valid variable name`);
      const got = use(key);
      vars[name] = got.file ?? got.text; // a file field gives its path
    }
    let input = null;
    if (stdinKey) {
      const got = use(stdinKey);
      input = got.buf ?? Buffer.from(got.text);
      if (!base64 && input.includes(0)) fail(`${id}.${stdinKey} is a binary file; add --base64`);
      if (base64) { input = Buffer.from(input.toString("base64")); hidden.push(input.toString()); }
    }
    const mask = createMasker(hidden);
    return new Promise((resolve, reject) => {
      const p = spawn(cmd[0], cmd.slice(1), { env: { ...process.env, ...vars }, stdio: [input ? "pipe" : "inherit", "pipe", "pipe"] });
      p.on("error", (e) => reject(new SecretError(e.code === "ENOENT" ? `command not found: ${cmd[0]}` : mask(e.message))));
      for (const [from, to] of [[p.stdout, process.stdout], [p.stderr, process.stderr]]) {
        let rest = "";
        from.setEncoding("utf8");
        from.on("data", (d) => { rest += d; const end = rest.lastIndexOf("\n") + 1; if (end) { to.write(mask(rest.slice(0, end))); rest = rest.slice(end); } });
        from.on("end", () => { if (rest) to.write(mask(rest)); });
      }
      if (input) { p.stdin.on("error", () => {}); p.stdin.end(input); }
      p.on("close", (code, signal) => resolve(signal ? 1 : code));
    });
  }

  // Plain answers in full, secrets as facts, so a submission can be processed without reading the inbox
  function show(id) {
    const record = recordOf(id);
    if (!fs.existsSync(slotFile(id))) return [`nothing is stored for ${id}`];
    const s = slot(id);
    const types = Object.fromEntries((record?.fields ?? []).map((f) => [f.key, f.type]));
    const lines = Object.entries(s.values).map(([k, v]) => (record && types[k] !== "secret" ? `${k}: ${maskLoose(String(v))}` : `${k}: set, hidden (${String(v).length} characters)`));
    for (const [k, f] of Object.entries(s.files)) lines.push(`${k}: file ${f.name} (${f.size} bytes)`);
    if (s.note) lines.push(`note: ${maskLoose(s.note)}`);
    return lines;
  }

  function clean(id) {
    recordOf(id);
    fs.rmSync(slotFile(id), { force: true });
    fs.rmSync(filesDir(id), { recursive: true, force: true });
    return `inbox values of ${id} deleted`;
  }

  return { arm, clip, gen, putValue, putFile, toEnv, place, child, show, clean };
}
