// release.sh of user projects, against a throwaway repo with a local "GitHub" and fake flutter,
// bundle (fastlane), pnpm and gh. The path has spaces and Turkish letters on purpose.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { tempDir, write, read, SKILL } from "./helpers.mjs";

const sh = (cwd, cmd, args, env) => new Promise((resolve) => execFile(cmd, args, { cwd, env: { ...process.env, ...env } }, (e, out, err) => resolve({ code: e ? e.code ?? 1 : 0, out: out + err })));
const CHANGELOG = "# Changelog\n\n## [Unreleased]\n### Added\n- Weekly plan\n### Fixed\n";

const ACCOUNTS = {
  play: { seen: [], chosen: { id: "1234567890123", name: "Own" }, serviceAccount: "r@own.iam", answer: "own", date: "2026-12-26" },
  apple: { seen: [], chosen: { id: "A1B2C3D4E5", name: "Own" }, issuerId: "issuer-1", answer: "own", date: "2026-12-26" },
};

async function repo(t) {
  const base = tempDir(t, "zts proje ığüş ");
  const root = path.join(base, "work");
  const origin = path.join(base, "github.com", "demo.git");
  fs.cpSync(path.join(SKILL, "assets/repo"), root, { recursive: true });
  for (const n of ["gitignore", "gitattributes"]) fs.renameSync(path.join(root, n), path.join(root, `.${n}`));
  write(path.join(root, "apps/mobile/pubspec.yaml"), "name: demo\nversion: 1.2.0+7\n");
  write(path.join(root, "apps/mobile/CHANGELOG.md"), `${CHANGELOG}\n## [1.2.0] - 2026-10-01\n### Added\n- First\n`);
  write(path.join(root, "apps/mobile/fastlane/Fastfile"), 'TEAM_ID          = "A1B2C3D4E5" # x\nASC_ISSUER_ID    = "issuer-1"\n');
  write(path.join(root, "docs/accounts.json"), JSON.stringify(ACCOUNTS));
  write(path.join(root, "apps/panel/package.json"), JSON.stringify({ name: "panel", version: "0.3.1", scripts: { lint: "x", test: "x", build: "x" } }));
  write(path.join(root, "apps/panel/CHANGELOG.md"), CHANGELOG);
  // Fakes: every call is logged; FAIL lists the calls that must fail, e.g. "flutter test"
  const bin = path.join(base, "bin");
  const log = write(path.join(base, "calls.log"), "");
  const fake = (name, body = "") => write(path.join(bin, name), `#!/bin/bash\necho "${name} $*" >> "${log}"\ncase ",$FAIL," in *",${name} $*,"*|*",${name} $1,"*|*",${name} $1 $2 $3,"*) echo "fake ${name} failed"; exit 1 ;; esac\n${body}\n`, { mode: 0o755 });
  fake("flutter");
  fake("gh");
  fake("pnpm");
  fake("bundle", 'case "$*" in *"android release"*) mkdir -p build/app/outputs/bundle/release && echo aab > build/app/outputs/bundle/release/app-release.aab ;; *"ios release"*) mkdir -p build/ios/ipa && echo ipa > build/ios/ipa/Runner.ipa ;; esac');
  const env = { PATH: `${bin}:${process.env.PATH}`, GIT_AUTHOR_NAME: "T", GIT_AUTHOR_EMAIL: "t@example.com", GIT_COMMITTER_NAME: "T", GIT_COMMITTER_EMAIL: "t@example.com" };
  const git = async (...a) => (await sh(root, "git", a, env)).out.trim();
  await sh(base, "git", ["init", "-q", "--bare", "-b", "main", origin], env);
  await git("init", "-q", "-b", "main");
  await git("add", "-A");
  await git("commit", "-q", "-m", "init");
  await git("remote", "add", "origin", origin);
  await git("push", "-q", "origin", "main");
  return {
    root, git,
    release: (args, extra) => sh(root, "./release.sh", args, { ...env, ...extra }),
    calls: () => read(log).split("\n").filter(Boolean),
    file: (f) => read(path.join(root, f)),
    edit: (f, text) => write(path.join(root, f), text),
    originTags: async () => (await sh(base, "git", ["--git-dir", origin, "tag"], env)).out.trim().split("\n").filter(Boolean),
  };
}
const untouched = async (r) => {
  assert.match(r.file("apps/mobile/pubspec.yaml"), /version: 1\.2\.0\+7/);
  assert.match(r.file("apps/mobile/CHANGELOG.md"), /\[Unreleased\]\n### Added\n- Weekly plan/);
  assert.equal(await r.git("status", "--porcelain"), "");
  assert.deepEqual(await r.originTags(), []);
  assert.ok(!r.calls().some((c) => /bundle .*(android|ios) release/.test(c)), "nothing may be uploaded");
};

describe("release.sh", { concurrency: 6 }, () => {
  it("negative: broken architecture stops a mobile and a panel release before anything changes", async (t) => {
    const r = await repo(t);
    r.edit("apps/mobile/lib/features/pay/domain/a.dart", "import 'package:flutter/material.dart';\n");
    r.edit("apps/panel/src/features/pay/domain/a.ts", 'import "react";\n');
    await r.git("add", "-A");
    await r.git("commit", "-q", "-m", "bad");
    await r.git("push", "-q", "origin", "main");
    for (const args of [["mobile", "all", "internal"], ["panel"]]) {
      const { code, out } = await r.release(args);
      assert.notEqual(code, 0);
      assert.match(out, /architecture rules are broken/);
    }
    await untouched(r);
  });

  it("happy: tests run first, then build, bump, tag and an atomic push", async (t) => {
    const r = await repo(t);
    const { code, out } = await r.release(["mobile", "all", "internal", "minor"]);
    assert.equal(code, 0, out);
    const calls = r.calls();
    const at = (s) => calls.findIndex((c) => c.includes(s));
    assert.ok(at("flutter analyze") >= 0 && at("flutter analyze") < at("flutter test") && at("flutter test") < at("android release"), calls.join("\n"));
    assert.match(r.file("apps/mobile/pubspec.yaml"), /version: 1\.3\.0\+8/);
    assert.deepEqual(await r.originTags(), ["mobile/v1.3.0"]);
    assert.match(await r.git("show", "mobile/v1.3.0"), /- Weekly plan/);
  });

  for (const broken of ["flutter analyze", "flutter test"]) {
    it(`negative: a failing "${broken}" stops the release and changes nothing`, async (t) => {
      const r = await repo(t);
      const { code, out } = await r.release(["mobile", "all", "production"], { FAIL: broken });
      assert.equal(code, 1);
      assert.match(out, /nothing was changed/);
      await untouched(r);
    });
  }

  it("negative: dirty tree, wrong branch, empty notes, wrong account, unknown words", async (t) => {
    const r = await repo(t);
    const expect = async (args, re, env) => { const x = await r.release(args, env); assert.notEqual(x.code, 0, x.out); assert.match(x.out, re); };
    r.edit("note.txt", "x");
    await expect(["mobile", "all", "internal"], /uncommitted changes/);
    fs.rmSync(path.join(r.root, "note.txt"));
    await r.git("checkout", "-q", "-b", "feat/x");
    await expect(["mobile", "all", "internal"], /only be cut from main/);
    await r.git("checkout", "-q", "main");
    await expect(["mobile", "all", "internal"], /fake bundle failed/, { FAIL: "bundle exec fastlane verify_accounts" });
    await expect(["mobile", "windows", "internal"], /android\|ios\|all/);
    await expect(["mobile", "all", "beta"], /internal\|promote\|production/);
    await expect(["mobile", "all", "promote"], /does not exist/);
    await untouched(r);
    r.edit("apps/mobile/CHANGELOG.md", "# Changelog\n\n## [Unreleased]\n### Added\n### Fixed\n\n## [1.2.0] - 2026-10-01\n- First\n");
    await r.git("commit", "-qam", "empty");
    await expect(["mobile", "all", "internal"], /Unreleased\] is empty/);
  });

  it("edge: one store fails, the other is kept; `none` retries the same version", async (t) => {
    const r = await repo(t);
    const first = await r.release(["mobile", "all", "internal"], { FAIL: "bundle exec fastlane ios release track:internal version:1.2.1" });
    assert.equal(first.code, 1);
    assert.match(first.out, /Retry: \.\/release\.sh mobile ios internal none/);
    assert.match(r.file("apps/mobile/pubspec.yaml"), /version: 1\.2\.1\+8/);
    const retry = await r.release(["mobile", "ios", "internal", "none"]);
    assert.equal(retry.code, 0, retry.out);
    assert.match(r.file("apps/mobile/pubspec.yaml"), /version: 1\.2\.1\+8/);
    assert.deepEqual(await r.originTags(), ["mobile/v1.2.1"]);
  });

  it("negative: both stores fail, version and notes go back", async (t) => {
    const r = await repo(t);
    const { code, out } = await r.release(["mobile", "all", "internal"], { FAIL: "bundle exec fastlane ios release track:internal version:1.2.1,bundle exec fastlane android release track:internal version:1.2.1" });
    assert.equal(code, 1);
    assert.match(out, /rolled back/);
    assert.match(r.file("apps/mobile/pubspec.yaml"), /version: 1\.2\.0\+7/);
    assert.equal(await r.git("status", "--porcelain"), "");
  });

  it("edge: promote ships the tested build without testing or building again", async (t) => {
    const r = await repo(t);
    await r.release(["mobile", "all", "internal"]);
    const before = r.calls().length;
    const { code, out } = await r.release(["mobile", "all", "promote"]);
    assert.equal(code, 0, out);
    const after = r.calls().slice(before);
    assert.ok(!after.some((c) => c.startsWith("flutter")), after.join("\n"));
    assert.ok(after.some((c) => c.includes("android promote")));
    assert.deepEqual(await r.originTags(), ["mobile/v1.2.1"]);
  });

  it("panel: lint, test, build, then the tag; any failure leaves no tag", async (t) => {
    const r = await repo(t);
    for (const step of ["lint", "test"]) {
      const x = await r.release(["panel"], { FAIL: `pnpm --filter ./apps/panel run --if-present ${step}` });
      assert.equal(x.code, 1, x.out);
      assert.match(x.out, new RegExp(`${step} failed`));
    }
    assert.match(r.file("apps/panel/package.json"), /"version":"0\.3\.1"/);
    assert.deepEqual(await r.originTags(), []);
    const ok = await r.release(["panel", "minor"]);
    assert.equal(ok.code, 0, ok.out);
    assert.deepEqual(await r.originTags(), ["panel/v0.4.0"]);
  });

  it("negative: an unconfirmed or different store account stops every mobile release, promote included", async (t) => {
    const r = await repo(t);
    const blocked = async (accounts, re) => {
      r.edit("docs/accounts.json", JSON.stringify(accounts));
      await r.git("commit", "-qam", "accounts");
      for (const track of ["internal", "production"]) {
        const { code, out } = await r.release(["mobile", "all", track]);
        assert.equal(code, 1);
        assert.match(out, re);
      }
    };
    await blocked({ ...ACCOUNTS, play: { seen: [{ id: "1234567890123", name: "Own" }, { id: "9999999999999", name: "Company" }] } }, /ASK THE USER NOW: 2 play accounts/);
    await blocked({ ...ACCOUNTS, apple: { ...ACCOUNTS.apple, chosen: { id: "ZZZZZZZZZZ", name: "Company" } } }, /TEAM_ID in the Fastfile is A1B2C3D4E5, but this project belongs to Company/);
    await untouched(r);
  });

  it("negative: a panel without a test script is not released", async (t) => {
    const r = await repo(t);
    r.edit("apps/panel/package.json", JSON.stringify({ name: "panel", version: "0.3.1", scripts: { build: "x" } }));
    await r.git("commit", "-qam", "no tests");
    const { code, out } = await r.release(["panel"]);
    assert.equal(code, 1);
    assert.match(out, /apps\/panel has no test script/);
    assert.deepEqual(await r.originTags(), []);
  });

  it("negative: code without tests stops the release, code with tests passes", async (t) => {
    const r = await repo(t);
    r.edit("apps/mobile/lib/features/pay/domain/a.dart", "int a() {\n  return 1;\n}\n");
    await r.git("add", "-A");
    await r.git("commit", "-q", "-m", "a");
    await r.git("push", "-q", "origin", "main");
    const { code, out } = await r.release(["mobile", "all", "internal"]);
    assert.equal(code, 1);
    assert.match(out, /too little is tested/);
    await untouched(r);
    r.edit("apps/mobile/coverage/lcov.info", "SF:lib/features/pay/domain/a.dart\nDA:2,1\nend_of_record\n");
    assert.equal((await r.release(["mobile", "all", "internal"])).code, 0);
  });
});
