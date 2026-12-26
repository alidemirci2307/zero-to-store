#!/usr/bin/env node
// hub/secret.mjs — gets a key and puts it where it belongs WITHOUT showing it (RULES.md
// Section 16.8). No dependencies, Node 24+. Recipes per credential: hub/SECRETS.md
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createSecrets } from "./lib/secrets.mjs";
import { SecretError } from "./lib/secret-checks.mjs";
import { clipboard } from "./lib/clipboard.mjs";
import { createVault } from "./lib/vault.mjs";

const USAGE = `node hub/secret.mjs <command>   (<need> = id of hub/needs/<need>.json, <field> = one of its fields)

Get a value into hub/inbox/ — it is never printed:
  arm                                  empty the clipboard, right before the console's Copy button
  clip  <need> <field>                 clipboard -> inbox, then the clipboard is emptied again
  file  <need> <field> <path|pattern>  key file -> inbox; 'AuthKey_*.p8' = the fresh one in ~/Downloads (moved)
  stdin <need> <field>                 output of a CLI:  some-cli … | node hub/secret.mjs stdin <need> <field>
  gen   <need> <field> [--bytes 32] [--hex]   new random value made on this machine

Put it where it is used:
  env   <need> <file> NAME=field …     into a gitignored env/properties file (NAME==text writes plain text)
  place <need> <field> <path>          into its target file
  pipe  <need> <field> [--base64] -- <command>   on the command's stdin, e.g. -- gh secret set RESEND_API_KEY
  run   <need> NAME=field … -- <command>         in the command's environment (a file field gives its path)

Look and tidy up:
  show  <need>                         plain answers in full, secrets only as facts
  clean <need>                         delete the values once they are in place

Release files (keystore, store keys, tester list) stay out of git; an encrypted copy goes in:
  backup                               encrypt them into secrets/release-files.enc (commit it);
                                       --force: the recovery key is lost, make a new one
  recovery [--check]                   for the user: copy the recovery key / prove that it was saved
  restore                              on a new computer: recovery key in the clipboard -> files in place

Flags: --force (replace), --move (file: delete the original), --spaces (value may contain spaces),
       --allow-tracked (env/place: the target is committed on purpose)`;

const HUB = path.dirname(fileURLToPath(import.meta.url));
const fail = (message) => { throw new SecretError(message); };

function parse(argv) {
  const cut = argv.indexOf("--");
  const own = cut < 0 ? argv : argv.slice(0, cut);
  const flags = {};
  const words = [];
  for (let i = 0; i < own.length; i++) {
    const a = own[i];
    if (a === "--bytes") flags.bytes = Number(own[++i]);
    else if (["--force", "--move", "--hex", "--base64", "--spaces", "--allow-tracked", "--check"].includes(a)) flags[a.slice(2).replace("-t", "T")] = true;
    else if (a.startsWith("--")) fail(`unknown flag ${a}`);
    else words.push(a);
  }
  return { command: words[0], args: words.slice(1), flags, cmd: cut < 0 ? [] : argv.slice(cut + 1) };
}

async function readStdin() {
  if (process.stdin.isTTY) fail("pipe a command into this: some-cli … | node hub/secret.mjs stdin <need> <field>");
  const chunks = [];
  for await (const c of process.stdin) chunks.push(c);
  return Buffer.concat(chunks).toString("utf8");
}

async function main() {
  const { command, args, flags, cmd } = parse(process.argv.slice(2));
  const s = createSecrets({ hub: HUB, root: path.dirname(HUB), clipboard });
  const vault = createVault({ hub: HUB, root: path.dirname(HUB) });
  const takeClipboard = () => { const text = clipboard.read(); clipboard.clear(); return text; };
  // A value on the command line would end up in the shell history and in the process list
  const only = (n) => (args.length > n ? fail(`too many arguments; a value is never passed on the command line`) : args);
  switch (command) {
    case "arm": only(0); return s.arm();
    case "clip": only(2); return s.clip(...args, flags);
    case "stdin": { only(2); return s.putValue(args[0], args[1], await readStdin(), flags); }
    case "gen": only(2); return s.gen(...args, flags);
    case "file": only(3); return s.putFile(args[0], args[1], args[2], flags);
    case "env": return s.toEnv(args[0], args[1], args.slice(2), flags);
    case "place": only(3); return s.place(args[0], args[1], args[2], flags);
    case "pipe": only(2); process.exitCode = await s.child(args[0], { stdinKey: args[1] ?? fail("a field is required"), base64: flags.base64, cmd }); return null;
    case "run": process.exitCode = await s.child(args[0], { env: args.slice(1), cmd }); return null;
    case "show": only(1); return s.show(args[0]).join("\n");
    case "clean": only(1); return s.clean(args[0]);
    case "backup": only(0); return vault.backup(flags);
    case "recovery": only(0); return flags.check ? vault.checkRecovery(takeClipboard()) : vault.recoveryToClipboard(clipboard);
    case "restore": only(0); return vault.restore(takeClipboard(), flags);
    default: console.log(USAGE); if (command) fail(`unknown command: ${command}`); return null;
  }
}

// Unknown errors are reported by code only: their text could contain a value
function explain(e) {
  if (e instanceof SecretError || e.message?.startsWith("clipboard tool")) return e.message;
  if (["EPERM", "EACCES"].includes(e.code)) return `no permission for ${e.path ?? "a file"} (macOS: System Settings → Privacy & Security → Files and Folders)`;
  return `unexpected problem (${e.code ?? e.name})`;
}

main().then((line) => { if (line) console.log(line); }).catch((e) => {
  console.error(`ERROR: ${explain(e)}`);
  process.exitCode = 1;
});
