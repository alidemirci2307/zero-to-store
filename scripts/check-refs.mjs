#!/usr/bin/env node
// Every "Section N.M" / "Bölüm N.M" in the skill must point to an existing item of the rules,
// and every assets/template file the texts name must exist.
//   node scripts/check-refs.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKILL = path.join(ROOT, "skills/zero-to-store");
const read = (f) => fs.readFileSync(f, "utf8");

function items(file) {
  const known = new Set();
  let section = "";
  for (const line of read(file).split("\n")) {
    const s = line.match(/^## (\d+)\. /);
    if (s) { section = s[1]; known.add(section); continue; }
    const i = line.match(/^(\d+(?:\.\d+)*)\. /);
    if (section && i) known.add(`${section}.${i[1]}`);
  }
  return known;
}

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const files = [...walk(SKILL), ...["README.md", "README.tr.md", "commands/kickoff.md"].map((f) => path.join(ROOT, f))]
  .filter((f) => /\.(md|json|sh|yml|mjs|js|template|css)$/.test(f));
const known = items(path.join(SKILL, "references/rules.md"));
const REF = /(?:Sections?|Bölüm)\s+(\d+(?:\.\d+)*(?:(?:\s*[–,]\s*|\s+(?:and|ve)\s+)\d+(?:\.\d+)*)*)/g;
let bad = 0;
for (const f of files) {
  const text = read(f).replace(/\n\s*(?:#|\/\/|>)?\s*/g, " ");
  const isRules = /rules(\.tr)?\.md$/.test(f);
  for (const [, list] of text.matchAll(REF)) {
    for (const ref of list.match(/\d+(?:\.\d+)*/g)) {
      if (!isRules && !ref.includes(".")) continue; // "Section 3" of the file itself
      if (!known.has(ref)) { bad++; console.log(`✗ ${path.relative(ROOT, f)}: Section ${ref} does not exist`); }
    }
  }
}
const names = new Set(walk(SKILL).map((f) => path.basename(f)));
for (const f of files.filter((x) => /(SKILL|rules|rules\.tr|README|README\.tr|kickoff|SECRETS)\.md$/.test(x))) {
  for (const [, name] of read(f).matchAll(/`(?:[\w/.-]*\/)?([\w-]+(?:\.[\w-]+)*\.template(?:\.md)?)`/g)) if (!names.has(name)) { bad++; console.log(`✗ ${path.relative(ROOT, f)}: ${name} does not exist`); }
}
console.log(bad ? `${bad} broken reference(s)` : `✓ all section and template references exist (${known.size} items)`);
process.exit(bad ? 1 : 0);
