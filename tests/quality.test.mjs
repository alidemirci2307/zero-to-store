// The security and performance checks of user projects (RULES.md Sections 4.5, 13.14, 20.13).
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { SKILL, read, tempDir, write } from "./helpers.mjs";

const REPO = path.join(SKILL, "assets/repo");
const HEADERS = read(path.join(SKILL, "assets/templates/htaccess-spa.template")).replaceAll("{{API_ORIGIN}}", "https://api.e.com");

function run(t, script, files) {
  const root = tempDir(t, "zts kalite ığ ");
  fs.cpSync(path.join(REPO, "scripts"), path.join(root, "scripts"), { recursive: true });
  for (const [f, text] of Object.entries(files)) write(path.join(root, f), text);
  const r = spawnSync(process.execPath, [`scripts/check-${script}.mjs`], { cwd: root, encoding: "utf8" });
  return { code: r.status, out: r.stdout + r.stderr };
}
const app = (code, file = "lib/a.dart") => ({ "apps/mobile/pubspec.yaml": "name: demo\n", [`apps/mobile/${file}`]: code });
const ts = (code, file = "src/a.ts") => ({ [`apps/api/${file}`]: code });
const tester = (script) => ({
  finds: (t, files, rule, line) => { const r = run(t, script, files); assert.equal(r.code, 1, JSON.stringify(files) + r.out); assert.match(r.out, new RegExp(`${line ? `:${line} ` : ""}\\[${rule.replace("+", "\\+")}\\]`)); },
  clean: (t, files) => { const r = run(t, script, files); assert.equal(r.code, 0, r.out); return r.out; },
});

describe("security check", { concurrency: 4 }, () => {
  const { finds, clean } = tester("security");

  it("happy: the repo skeleton itself passes, workflows and package settings included", (t) => {
    const files = { "pnpm-workspace.yaml": read(path.join(REPO, "pnpm-workspace.yaml")) };
    for (const f of fs.readdirSync(path.join(REPO, ".github/workflows"))) files[`.github/workflows/${f}`] = read(path.join(REPO, ".github/workflows", f));
    clean(t, files);
  });

  it("negative: server keys and database addresses in an app; the same address on a server is fine", (t) => {
    finds(t, app("const k = 'sb_secret_abc123';\n"), "secret", 1);
    finds(t, app(`const k = '''-----BEGIN PRIVATE KEY-----\n${"A".repeat(40)}''';\n`), "secret");
    finds(t, app("final c = connect('mysql://u:p@db.e.com/x');\n"), "database");
    finds(t, app('{"API_SECRET": "x"}', "env/prod.json"), "secret");
    clean(t, app("final ok = RegExp(r'-----BEGIN PRIVATE KEY-----').hasMatch(v); // sb_secret_ is refused\n"));
    clean(t, ts('const local = "postgres://postgres@localhost/x";\n'));
  });

  it("negative: open doors on the way to the server", (t) => {
    finds(t, app("client.badCertificateCallback = (a, b, c) => true;\n"), "tls");
    finds(t, app("final u = Uri.parse('http://api.e.com/v1');\n"), "http");
    clean(t, app("const a = 'http://localhost:54321', b = 'http://10.0.2.2:8080', ns = 'http://www.w3.org/2000/svg';\n"));
    finds(t, app('<manifest><application android:allowBackup="false" android:usesCleartextTraffic="true"/></manifest>', "android/app/src/main/AndroidManifest.xml"), "http");
    finds(t, app("<manifest><application/></manifest>", "android/app/src/main/AndroidManifest.xml"), "backup");
    finds(t, app("<dict><key>NSAllowsArbitraryLoads</key>\n<true/></dict>", "ios/Runner/Info.plist"), "http");
  });

  it("negative: tokens in plain storage and predictable codes", (t) => {
    finds(t, app("await prefs.setString('refresh_token', t);\n"), "storage");
    finds(t, app("final inviteCode = Random().nextInt(9999);\n"), "random");
    clean(t, app("await prefs.setString('theme', t);\nfinal inviteCode = Random.secure().nextInt(9999);\nfinal x = Random().nextInt(3);\n"));
  });

  it("negative: SQL glued from values; edge: parameters, constants and placeholder lists are fine", (t) => {
    finds(t, app("db.rawQuery('SELECT id FROM t WHERE name = \"$name\"');\n"), "injection", 1);
    finds(t, ts("await db.query(`select id from t where id = ${req.query.id}`);\n"), "injection");
    finds(t, ts("await db.query('select id from t where id = ' + id);\n"), "injection");
    clean(t, ts("await db.query('select id from t where id = $1', [id]);\nawait db.query(`select id from ${TABLE} where id in (${ids.map(() => '?').join(', ')})`, ids);\n"));
    clean(t, app("db.rawQuery('SELECT id FROM t WHERE name = ?', [name]);\n"));
  });

  it("negative: a page without headers, with foreign scripts or with the placeholder still in it", (t) => {
    const page = (htaccess) => ({ "apps/panel/index.html": "<html>", ...(htaccess && { "apps/panel/public/.htaccess": htaccess }) });
    clean(t, page(HEADERS));
    finds(t, page(null), "headers");
    finds(t, page(HEADERS.replaceAll("https://api.e.com", "{{API_ORIGIN}}")), "headers");
    for (const bad of ["'unsafe-inline'", "'unsafe-eval'", "*", "https:"]) finds(t, page(HEADERS.replace("script-src 'self'", `script-src 'self' ${bad}`)), "headers");
    finds(t, page(HEADERS.replace("frame-ancestors 'none'; ", "")), "headers");
    const firebase = JSON.stringify(JSON.parse(read(path.join(SKILL, "assets/templates/firebase-spa.json.template"))), null, 2);
    clean(t, { "apps/panel/index.html": "<html>", "apps/panel/firebase.json": firebase.replaceAll("{{API_ORIGIN}}", "https://api.e.com") });
    finds(t, { "apps/panel/index.html": "<html>", "apps/panel/firebase.json": firebase }, "headers");
  });

  it("negative: workflows with loose actions, too many rights, foreign code or pasted text", (t) => {
    const flow = (body, top = "permissions:\n  contents: read\n") => ({ ".github/workflows/a.yml": `on: push\n${top}jobs:\n  a:\n    steps:\n${body}` });
    const sha = "a".repeat(40);
    clean(t, flow(`      - uses: x/y@${sha} # v1\n      - env:\n          T: \${{ github.event.issue.title }}\n        run: echo "$T"\n`));
    finds(t, flow("      - uses: actions/checkout@v7\n"), "pin", 7);
    finds(t, flow(`      - uses: x/y@${sha}\n`, ""), "rights");
    finds(t, flow("      - run: |\n          set -e\n          echo ${{ github.event.issue.title }}\n"), "injection", 9);
    finds(t, { ".github/workflows/a.yml": "on:\n  pull_request_target:\npermissions: {}\n" }, "trigger", 2);
    finds(t, { "pnpm-workspace.yaml": "minimumReleaseAge: 0\n" }, "packages");
  });

  it("an exception counts only with a reason, and stays visible", (t) => {
    const files = app("client.badCertificateCallback = x;\n");
    const excuse = (reason) => ({ ...files, "scripts/security-exceptions.json": JSON.stringify([{ file: "apps/mobile/lib/a.dart", rule: "tls", reason }]) });
    assert.match(clean(t, excuse("test server in the office")), /exception: .*test server/);
    finds(t, excuse("  "), "tls");
  });
});

describe("performance check", { concurrency: 4 }, () => {
  const { finds, clean } = tester("performance");
  const state = (field, dispose = "") => `class _S extends State<X> {\n  final c = ${field}();\n  @override void dispose() { ${dispose} super.dispose(); }\n}\n`;

  it("negative: images in full size", (t) => {
    finds(t, app("final w = Image.network(url, fit: BoxFit.cover);\n"), "image", 1);
    finds(t, app("final w = CachedNetworkImage(\n  imageUrl: f(url),\n);\n"), "image");
    finds(t, app("final w = NetworkImage(url);\n"), "image");
    clean(t, app("final a = Image.network(url, cacheWidth: w), b = CachedNetworkImage(imageUrl: u, memCacheWidth: w), c = ResizeImage(NetworkImage(u), width: 9);\n"));
  });

  it("negative: lists built at once; edge: a few fixed rows and lists of an inner widget are fine", (t) => {
    finds(t, app("final w = ListView(children: items.map(f).toList());\n"), "list");
    finds(t, app("final w = ListView(\n  padding: p,\n  children: [for (final i in items) Row(i)],\n);\n"), "list");
    finds(t, app("final w = ListView.builder(shrinkWrap: true, physics: const NeverScrollableScrollPhysics());\n"), "list");
    clean(t, app("final w = ListView(children: [Header(), Row(children: [for (final i in three) Dot(i)])]);\nfinal v = ListView.builder(itemBuilder: b);\n"));
    clean(t, app("final w = ListView(prototypeItem: Row(children: [for (final i in three) Dot(i)]), children: [Header()]);\n"));
  });

  it("negative: what a screen never releases", (t) => {
    finds(t, app(state("ScrollController")), "leak", 2);
    finds(t, app("final t = Timer.periodic(d, f);\n"), "leak");
    finds(t, app("void f() {\n  stream.listen(g);\n}\n", "lib/features/x/presentation/a.dart"), "leak", 2);
    clean(t, app(state("ScrollController", "c.dispose();")));
    clean(t, app(state("FocusNode", "for (final x in [c]) { x.dispose(); }")));
    clean(t, app("void f() {\n  ref.listen(p, g);\n  final s = stream.listen(g);\n}\n", "lib/features/x/presentation/a.dart"));
  });

  it("negative: one request per row, for every kind of client; edge: paging and trying again are fine", (t) => {
    finds(t, ts("for (const o of orders) {\n  o.user = await db.user.findUnique({ where: { id: o.userId } });\n}\n"), "n+1", 1);
    finds(t, ts("await Promise.all(ids.map(async (id) => { await fetch(`/u/${id}`); }));\n"), "n+1");
    finds(t, app("for (final id in ids) {\n  await firestore.collection('u').doc(id).get();\n}\n"), "n+1");
    clean(t, ts("for (let from = 0; ; from += 500) {\n  await db.query(q, [from]);\n}\nwhile (more) { await fetch(next); }\nfor (const b of list) seen.add(b)\nawait fetch(url)\n"));
  });

  it("negative: all columns and skipped rows", (t) => {
    finds(t, ts('await s.from("notes").select("*").eq("id", id);\n'), "columns");
    finds(t, app("await s.from('notes').select().eq('id', id);\n"), "columns");
    finds(t, ts("db.user.findMany({ skip: page * 20, take: 20 });\n"), "offset");
    finds(t, ts("await db.query('select id from t order by id limit $1 offset $2', [a, b]);\n"), "offset");
    clean(t, ts('await s.from("notes").select("*", { count: "exact", head: true });\nawait s.from("notes").insert(n).select("id");\n'));
  });

  it("negative: foreign keys without an index (Postgres, SQLite); edge: InnoDB makes them itself", (t) => {
    const sql = (text, file = "supabase/migrations/1.sql") => ({ [file]: text });
    const table = "create table public.notes (\n  id bigint primary key,\n  price numeric(10, 2),\n  user_id uuid not null references auth.users (id) on delete cascade\n);\n";
    finds(t, sql(table), "index", 4);
    finds(t, sql("CREATE TABLE a (id INTEGER PRIMARY KEY, b_id INTEGER, FOREIGN KEY (b_id) REFERENCES b(id));\n", "server/db/migrations/1.sql"), "index");
    finds(t, sql(`${table}create index on notes (id, user_id);\n`), "index");
    finds(t, sql("alter table x add column y_id uuid references y (id);\n"), "index");
    clean(t, sql(`${table}create index notes_user on public.notes using btree (user_id, id desc);\n`));
    clean(t, { ...sql(table), "supabase/migrations/2.sql": 'create index if not exists i on "public"."notes" ("user_id");\n' });
    clean(t, sql("create table m (user_id uuid references u, team_id uuid references v, primary key (user_id, team_id));\ncreate index on m (team_id);\n"));
    clean(t, sql("CREATE TABLE `a` (`id` int AUTO_INCREMENT PRIMARY KEY, `b_id` int, FOREIGN KEY (`b_id`) REFERENCES `b`(`id`)) ENGINE=InnoDB;\n", "migrations/1.sql"));
    clean(t, { ...sql(table), "supabase/migrations/2.sql": "drop table public.notes;\n" });
  });

  it("negative: an access rule that runs once per row; edge: a later migration that repairs it counts", (t) => {
    const policy = (uid, verb = "create") => `${verb} policy "own notes" on public.notes for select using (${uid} = user_id);\n`;
    finds(t, { "supabase/migrations/1.sql": policy("auth.uid()") }, "policy", 1);
    clean(t, { "supabase/migrations/1.sql": policy("(select auth.uid())") });
    clean(t, { "supabase/migrations/1.sql": policy("auth.uid()"), "supabase/migrations/2.sql": `drop policy "own notes" on notes;\n${policy("(select auth.uid())")}` });
    finds(t, { "supabase/migrations/1.sql": policy("(select auth.uid())"), "supabase/migrations/2.sql": `drop policy if exists "own notes" on notes;\n${policy("auth.uid()")}` }, "policy");
  });

  it("negative: a heavy first page and heavy pictures", (t) => {
    const noise = randomBytes(230 * 1024).toString("latin1").replace(/[\r\n]/g, "x");
    const page = { "apps/panel/dist/index.html": '<script type="module" crossorigin src="/assets/a.js"></script>' };
    finds(t, { ...page, "apps/panel/dist/assets/a.js": noise }, "size");
    clean(t, { ...page, "apps/panel/dist/assets/a.js": "x".repeat(900_000), "apps/panel/dist/assets/later.js": noise });
    finds(t, app("x".repeat(501 * 1024), "assets/images/a.png"), "size");
    clean(t, app("x".repeat(500 * 1024), "assets/images/a.png"));
  });

  it("a named app that does not exist is an error, never a silent pass", (t) => {
    const root = tempDir(t);
    fs.cpSync(path.join(REPO, "scripts"), path.join(root, "scripts"), { recursive: true });
    for (const s of ["architecture", "security", "performance"]) assert.equal(spawnSync(process.execPath, [`scripts/check-${s}.mjs`, "apps/nope"], { cwd: root }).status, 1);
  });
});
