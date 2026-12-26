#!/usr/bin/env node
// Turns a fresh `flutter create` project into the clean-architecture base of RULES.md Section 2.
//   node <skill>/assets/app/install.mjs apps/mobile
// It copies lib/, test/ and the settings, adds the packages and stops when the app already has code.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const app = path.resolve(args.find((a) => !a.startsWith("--")) ?? "apps/mobile");
const die = (text) => { console.error(`ERROR: ${text}`); process.exit(1); };
const read = (f) => fs.readFileSync(f, "utf8");

const pubspec = path.join(app, "pubspec.yaml");
if (!fs.existsSync(pubspec)) die(`${pubspec} not found. First run: flutter create --org <org> --project-name <name> --platforms ios,android ${path.relative(process.cwd(), app)}`);
const name = read(pubspec).match(/^name:\s*([a-z_][a-z0-9_]*)\s*$/m)?.[1] ?? die("pubspec.yaml has no valid name");

// Only the counter demo of `flutter create` may be replaced
const lib = path.join(app, "lib");
const own = fs.existsSync(lib) ? fs.readdirSync(lib, { recursive: true }).filter((f) => String(f).endsWith(".dart")) : [];
const demo = own.length === 0 || (own.length === 1 && String(own[0]) === "main.dart" && read(path.join(lib, "main.dart")).includes("MyHomePage"));
if (!demo) die("this app already has code; nothing was changed. Take over single files by hand (SKILL.md, \"Adopting an existing project\")");

const copied = [];
for (const entry of ["lib", "test", "analysis_options.yaml", "l10n.yaml"]) {
  const walk = (rel) => {
    const from = path.join(HERE, rel);
    if (fs.statSync(from).isDirectory()) return fs.readdirSync(from).forEach((n) => walk(path.join(rel, n)));
    const to = path.join(app, rel);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, read(from).replaceAll("{{PACKAGE_NAME}}", name));
    copied.push(rel);
  };
  walk(entry);
}
fs.rmSync(path.join(app, "test/widget_test.dart"), { force: true }); // the test of the counter demo
const yaml = read(pubspec);
if (!/^  generate:/m.test(yaml)) fs.writeFileSync(pubspec, yaml.replace(/^flutter:[ \t]*$/m, "flutter:\n  generate: true # lib/l10n/*.arb -> lib/l10n/gen"));

// Xcode 27 builds only for iOS 15 and newer; `flutter create` still writes 13.0. A higher value stays.
const MIN_IOS = 15;
for (const f of ["ios/Runner.xcodeproj/project.pbxproj", "ios/Podfile"].map((x) => path.join(app, x)).filter(fs.existsSync)) {
  const raise = (all, before, version, after) => (Number.parseFloat(version) < MIN_IOS ? `${before}${MIN_IOS}.0${after}` : all);
  fs.writeFileSync(f, read(f).replace(/(IPHONEOS_DEPLOYMENT_TARGET = )([\d.]+)(;)/g, raise).replace(/^(?:# *)?(platform :ios, ')([\d.]+)(')/gm, raise));
}
// Google Drive backups keep the user's data but never the sign-in: on a new phone its key is gone anyway, and
// the app would fail to read it (RULES.md Section 20.2). The two names belong to flutter_secure_storage.
const manifest = path.join(app, "android/app/src/main/AndroidManifest.xml");
if (fs.existsSync(manifest) && !/dataExtractionRules|allowBackup/.test(read(manifest))) {
  const without = (indent) => ["FlutterSecureStorage", "FlutterSecureKeyStorage"].map((n) => `${indent}<exclude domain="sharedpref" path="${n}.xml" />`).join("\n");
  const xml = path.join(app, "android/app/src/main/res/xml");
  const head = '<?xml version="1.0" encoding="utf-8"?>\n';
  fs.mkdirSync(xml, { recursive: true });
  fs.writeFileSync(path.join(xml, "data_extraction_rules.xml"), `${head}<data-extraction-rules>\n  <cloud-backup>\n${without("    ")}\n  </cloud-backup>\n  <device-transfer>\n${without("    ")}\n  </device-transfer>\n</data-extraction-rules>\n`);
  fs.writeFileSync(path.join(xml, "backup_rules.xml"), `${head}<full-backup-content>\n${without("  ")}\n</full-backup-content>\n`); // Android 11 and older
  fs.writeFileSync(manifest, read(manifest).replace(/<application\b/, '<application\n        android:dataExtractionRules="@xml/data_extraction_rules"\n        android:fullBackupContent="@xml/backup_rules"'));
}
console.log(`${copied.length} files copied into ${path.relative(process.cwd(), app) || "."} (package ${name})`);

if (!args.includes("--no-pub")) {
  const flutter = (...a) => execFileSync("flutter", a, { cwd: app, stdio: ["ignore", "ignore", "inherit"], shell: process.platform === "win32" });
  flutter("pub", "add", "flutter_riverpod", "go_router", "shared_preferences", "intl:any", "dev:leak_tracker_flutter_testing:any", 'flutter_localizations:{"sdk":"flutter"}');
  flutter("gen-l10n");
  // The right order of the imports depends on the package name
  const dart = (...a) => execFileSync("dart", a, { cwd: app, stdio: ["ignore", "ignore", "inherit"], shell: process.platform === "win32" });
  dart("fix", "--apply", "--code=directives_ordering");
  dart("format", "lib", "test");
  console.log("packages added, texts generated. Next: flutter analyze && flutter test");
}
