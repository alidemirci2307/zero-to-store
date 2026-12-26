// The files copied into a user's project: they must work on every supported Node version and carry no leftovers.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { SKILL, read } from "./helpers.mjs";

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const rel = (f) => path.relative(SKILL, f).split(path.sep).join("/");
const files = walk(path.join(SKILL, "assets")).filter((f) => !/\.(png|jpg|jpeg)$/.test(f));

test("the hub's folder declares its .js files as modules, so Node neither guesses nor warns", () => {
  assert.equal(JSON.parse(read(path.join(SKILL, "assets/project-hub/package.json"))).type, "module");
});

test("negative: no Turkish placeholder or word is left in the shared and English files", () => {
  const bad = files.filter((f) => !rel(f).includes("/tr/") && /\{\{(PROJE_|PAKET_|UYGULAMA_|DIL)/.test(read(f)));
  assert.deepEqual(bad.map(rel), []);
});

test("the release languages start with English only, like the screenshot settings", () => {
  const fastfile = read(path.join(SKILL, "assets/templates/Fastfile.template"));
  const table = fastfile.match(/^LOCALES = \{\n([\s\S]*?)^\}/m)[1];
  const langs = [...table.matchAll(/^\s*"(\w+)" =>/gm)].map((m) => m[1]);
  const shots = JSON.parse(read(path.join(SKILL, "assets/store-screenshots/screenshots.config.json")));
  assert.deepEqual(langs, Object.keys(shots.locales));
});
