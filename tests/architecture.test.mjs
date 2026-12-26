// The architecture check of user projects and the starter app it is meant for.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { SKILL, read, tempDir, write } from "./helpers.mjs";

const INSTALL = path.join(SKILL, "assets/app/install.mjs");
const DEMO = "void main() => runApp(const MyApp());\nclass MyHomePage {}\n";
const node = (cwd, ...args) => { const r = spawnSync(process.execPath, args, { cwd, encoding: "utf8" }); return { code: r.status, out: r.stdout + r.stderr }; };

// files: path inside the app -> text. Returns the result of the check.
function check(t, files, { app = "mobile", exceptions, args = [] } = {}) {
  const root = tempDir(t, "zts mimari ığ ");
  fs.cpSync(path.join(SKILL, "assets/repo/scripts"), path.join(root, "scripts"), { recursive: true });
  if (app === "mobile") write(path.join(root, "apps/mobile/pubspec.yaml"), "name: demo\n");
  for (const [f, text] of Object.entries(files)) write(path.join(root, "apps", app, f), text);
  if (exceptions) write(path.join(root, "scripts/architecture-exceptions.json"), JSON.stringify(exceptions));
  return node(root, "scripts/check-architecture.mjs", ...args);
}
const finds = (t, files, pattern, opts) => { const r = check(t, files, opts); assert.equal(r.code, 1, r.out); assert.match(r.out, pattern); };
const clean = (t, files, opts) => { const r = check(t, files, opts); assert.equal(r.code, 0, r.out); return r; };

describe("architecture check", { concurrency: 4 }, () => {
  it("negative: every forbidden direction between the layers is found (Dart)", (t) => {
    const from = (file, imports) => ({ [`lib/${file}`]: `import '${imports}';\n` });
    finds(t, from("features/pay/domain/a.dart", "package:flutter/material.dart"), /domain layer uses flutter/);
    finds(t, from("features/pay/domain/a.dart", "dart:io"), /domain layer uses dart:io/);
    finds(t, from("features/pay/domain/a.dart", "../data/b.dart"), /domain layer depends on data/);
    finds(t, from("features/pay/data/a.dart", "../presentation/b.dart"), /data layer depends on presentation/);
    finds(t, from("features/pay/data/a.dart", "../../../core/ui/b.dart"), /data layer uses UI code/);
    finds(t, from("features/pay/presentation/a.dart", "package:demo/features/pay/data/b.dart"), /presentation layer uses data/);
    finds(t, from("features/pay/presentation/a.dart", "../../cart/presentation/b.dart"), /reaches into presentation\/ of the feature "cart"/);
    finds(t, from("core/a.dart", "../features/pay/pay_providers.dart"), /must not know features/);
    finds(t, from("features/pay/presentation/a.dart", "../../../app/router.dart"), /a feature depends on app/);
  });

  it("happy: the allowed directions pass", (t) => {
    clean(t, {
      "lib/features/pay/domain/a.dart": "import 'dart:async';\nimport 'package:meta/meta.dart';\nimport '../../../core/result/result.dart';\nimport '../../cart/domain/cart.dart';\n",
      "lib/features/pay/data/a.dart": "import 'package:supabase_flutter/supabase_flutter.dart';\nimport '../domain/a.dart';\n",
      "lib/features/pay/pay_providers.dart": "import 'data/a.dart';\nimport 'domain/a.dart';\n",
      "lib/features/pay/presentation/a.dart": "import '../pay_providers.dart';\nimport '../../cart/cart_providers.dart';\nimport '../../../l10n/gen/app_localizations.dart';\n",
      "lib/app/router.dart": "import '../features/pay/presentation/a.dart';\n",
    });
  });

  it("negative: the same borders hold in a React panel, with the @ alias and dynamic imports", (t) => {
    const o = { app: "panel" };
    finds(t, { "src/features/users/domain/a.ts": "import { useState } from \"react\";\n" }, /domain layer uses react/, o);
    finds(t, { "src/features/users/presentation/a.tsx": "import {\n  x,\n} from \"@/features/users/data/api\";\n" }, /a\.tsx:1 .*presentation layer uses data/, o);
    finds(t, { "src/features/users/presentation/a.tsx": "const x = () => import(\"../data/api\");\n" }, /presentation layer uses data/, o);
    finds(t, { "src/features/users/presentation/a.tsx": "export const A = () => <h1>All users</h1>;\n" }, /text in the code/, o);
    clean(t, { "src/features/users/presentation/a.tsx": "import { t } from \"i18next\";\nexport const A = () => <h1 title={t(\"users.title\")}>{t(\"users.title\")}</h1>;\n" }, o);
  });

  it("edge: 300 lines pass, 301 do not; generated files do not count", (t) => {
    clean(t, { "lib/a.dart": "x\n".repeat(300), "lib/b.g.dart": "x\n".repeat(900), "lib/l10n/gen/c.dart": "x\n".repeat(900) });
    finds(t, { "lib/a.dart": "x\n".repeat(301) }, /a\.dart:301 \[size\] 301 lines/);
    finds(t, { "test/a_test.dart": "x\n".repeat(301) }, /\[size\]/);
  });

  it("negative: texts and colors in the UI code are found, also with values inside", (t) => {
    const ui = (line) => ({ "lib/features/pay/presentation/a.dart": `final a = ${line};\n` });
    finds(t, ui("Text('Pay now')"), /text in the code: Text\('Pay now/);
    finds(t, ui("Text('$count öğe')"), /\[text\]/);
    finds(t, ui("AppField(hintText: \"Ödeme\")"), /\[text\]/);
    finds(t, ui("Icon(x, color: Colors.red)"), /own color Colors\.red/);
    finds(t, ui("Color(0xFF112233)"), /\[color\]/);
  });

  it("edge: translated texts, numbers, comments and the theme folder are no findings", (t) => {
    clean(t, {
      "lib/features/pay/presentation/a.dart": "// Text('Pay now') and Colors.red\nfinal a = [Text(l10n.pay), Text('$price'), Text('${a.b} / 5'), Text('•'), Colors.transparent];\n/* import '../data/b.dart'; */\n",
      "lib/core/ui/theme/tokens.dart": "const ink = Color(0xFF112233);\n",
    });
  });

  it("negative: an exception without a reason does not count; one with a reason is printed", (t) => {
    const files = { "lib/a.dart": "x\n".repeat(400) };
    const e = { file: "apps/mobile/lib/a.dart", rule: "size" };
    finds(t, files, /\[size\]/, { exceptions: [{ ...e, reason: " " }] });
    finds(t, files, /\[size\]/, { exceptions: [{ ...e, rule: "text", reason: "r" }] });
    assert.match(clean(t, files, { exceptions: [{ ...e, reason: "generated table" }] }).out, /exception: .*generated table/);
  });

  it("negative: a real screen in the starter's colors is found; before the first own screen it is fine", (t) => {
    const tokens = { "lib/core/ui/theme/tokens.dart": "// STARTER TOKENS\n", "lib/features/pay/data/a.dart": "// x\n", "lib/features/notes/presentation/a.dart": "// x\n" };
    clean(t, tokens);
    finds(t, { ...tokens, "lib/features/pay/presentation/a.dart": "// x\n" }, /\[design\] the app still wears the starter's colors/);
  });

  it("negative: an app that does not exist is an error, not a pass", (t) => {
    finds(t, {}, /not found/, { args: ["apps/nope"] });
  });
});

describe("starter app", { concurrency: 4 }, () => {
  const fresh = (t, main = DEMO) => {
    const root = tempDir(t);
    write(path.join(root, "apps/mobile/pubspec.yaml"), "name: my_app\nflutter:\n  uses-material-design: true\n");
    write(path.join(root, "apps/mobile/lib/main.dart"), main);
    write(path.join(root, "apps/mobile/test/widget_test.dart"), "counter");
    fs.cpSync(path.join(SKILL, "assets/repo/scripts"), path.join(root, "scripts"), { recursive: true });
    return root;
  };

  it("happy: it is installed with the app's package name and follows its own rules", (t) => {
    const root = fresh(t);
    const r = node(root, INSTALL, "apps/mobile", "--no-pub");
    assert.equal(r.code, 0, r.out);
    const app = path.join(root, "apps/mobile");
    assert.match(read(path.join(app, "test/support/fakes.dart")), /package:my_app\/core/);
    assert.equal(fs.existsSync(path.join(app, "test/widget_test.dart")), false);
    assert.equal(read(path.join(app, "pubspec.yaml")).match(/generate:/g).length, 1);
    const all = fs.readdirSync(app, { recursive: true }).filter((f) => /\.(dart|yaml|arb)$/.test(f));
    assert.deepEqual(all.filter((f) => read(path.join(app, f)).includes("{{")), []);
    const c = node(root, "scripts/check-architecture.mjs");
    assert.equal(c.code, 0, c.out);
  });

  it("negative: an app with code of its own is not touched", (t) => {
    const root = fresh(t, "void main() => runApp(const MyRealApp());\n");
    const r = node(root, INSTALL, "apps/mobile", "--no-pub");
    assert.equal(r.code, 1);
    assert.match(r.out, /already has code/);
    assert.equal(fs.existsSync(path.join(root, "apps/mobile/lib/core")), false);
  });

  it("negative: without flutter create first, it says what to run", (t) => {
    const r = node(tempDir(t), INSTALL, "apps/mobile", "--no-pub");
    assert.equal(r.code, 1);
    assert.match(r.out, /flutter create/);
  });

  it("edge: an iOS target below 15 is raised for Xcode 27, a higher one stays", (t) => {
    const root = fresh(t);
    const project = path.join(root, "apps/mobile/ios/Runner.xcodeproj/project.pbxproj");
    write(project, "IPHONEOS_DEPLOYMENT_TARGET = 13.0;\nIPHONEOS_DEPLOYMENT_TARGET = 17.5;\nMARKETING_VERSION = 13.0;\n");
    node(root, INSTALL, "apps/mobile", "--no-pub");
    assert.equal(read(project), "IPHONEOS_DEPLOYMENT_TARGET = 15.0;\nIPHONEOS_DEPLOYMENT_TARGET = 17.5;\nMARKETING_VERSION = 13.0;\n");
  });

  it("edge: an existing `generate:` line is not written twice", (t) => {
    const root = fresh(t);
    const pubspec = path.join(root, "apps/mobile/pubspec.yaml");
    write(pubspec, "name: my_app\nflutter:\n  generate: true # mine\n");
    node(root, INSTALL, "apps/mobile", "--no-pub");
    assert.equal(read(pubspec).match(/generate:/g).length, 1);
  });
});
