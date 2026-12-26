// Shape checks and output masking for hub/secret.mjs. Error messages never contain the value.
import path from "node:path";

export class SecretError extends Error {}
const fail = (message) => { throw new SecretError(message); };

const MAX_VALUE = 64 * 1024;
const MASKED = /[•●∙]{2,}|\*{4,}|…|\.{3}/; // consoles sometimes copy the masked text, e.g. sk-...ab12
const PEM = /-----BEGIN [A-Z ]*PRIVATE KEY-----/;
const TOKEN = /-----BEGIN[\s\S]*?(?:-----END[^\n]*|$)|\b(?:sk[-_]|(?:pk|rk|re|gh[opsu]|github_pat|whsec|sb_secret)_|(?:glpat|xox[abp])-|AIza|AKIA|eyJ)[-_A-Za-z0-9.]{12,}/g;

// Returns the cleaned value or throws. others: [key, value] pairs already stored for the same need.
export function checkValue(field, raw, { others = [], spaces = false } = {}) {
  const value = String(raw ?? "").trim();
  const name = field.label ?? field.key;
  const no = (why) => fail(`${name}: ${why}. Nothing was saved`);
  if (!value) no("the value is empty");
  if (value.length > MAX_VALUE) no("the value is larger than 64 KB");
  if (value.includes("\0")) no("this is binary data; use the `file` command");
  if (field.type === "secret" && MASKED.test(value)) no("this is a masked preview (dots or stars), not the real value; use the console's Copy button for the full key");
  if (field.pattern && !new RegExp(field.pattern).test(value)) no(`it does not match the expected format${field.patternHint ? ` (${field.patternHint})` : ""}`);
  if (field.type === "select" && !field.options?.some((o) => (o.value ?? o) === value)) no("it is not one of the options");
  if (field.type === "secret" && !field.pattern && !spaces && /\s/.test(value) && !PEM.test(value)) no("it contains spaces or line breaks, which looks like a message, not a key (add --spaces if it is right)");
  const twin = field.type === "secret" && others.find(([, v]) => v === value);
  if (twin) no(`it is the same value as "${twin[0]}", so one of them was copied from the wrong place`);
  return value;
}

// What may be said about a key file without revealing it. Throws when it is not what its name says.
export function keyFacts(name, buf) {
  if (!buf.length) fail(`${name} is empty; the download may not have finished`);
  const ext = path.extname(name).toLowerCase();
  if (ext === ".json") {
    let j;
    try { j = JSON.parse(buf.toString("utf8")); } catch { fail(`${name} is not valid JSON (an error page instead of the key?)`); }
    if (j?.type === "service_account") {
      if (!PEM.test(j.private_key ?? "") || !j.client_email) fail(`${name} is a service account file without a private key`);
      return `service account ${j.client_email}, project ${j.project_id ?? "?"}`;
    }
    const client = j?.web ?? j?.installed;
    return client?.client_id ? `OAuth client ${client.client_id}` : "JSON";
  }
  if ([".p8", ".pem", ".key"].includes(ext)) {
    if (!PEM.test(buf.toString("utf8"))) fail(`${name} does not contain a private key`);
    return "private key";
  }
  if ([".jks", ".keystore", ".p12", ".pfx"].includes(ext)) {
    if (buf.readUInt8(0) !== 0x30 && buf.toString("hex", 0, 4) !== "feedfeed") fail(`${name} is not a keystore`);
    return "keystore";
  }
  return `${buf.length} bytes`;
}

// Hides every form in which a command could echo the secret: raw, per line, base64, URL- and JSON-escaped
export function createMasker(secrets) {
  const forms = new Set();
  for (const s of secrets) {
    if (!s) continue;
    const lines = s.includes("\n") ? s.split(/\r?\n/).filter((l) => l.length >= 8 && !l.startsWith("-----")) : [];
    for (const f of [s, s.trim(), ...lines]) {
      for (const g of [f, Buffer.from(f).toString("base64"), encodeURIComponent(f), JSON.stringify(f).slice(1, -1)]) if (g.length >= 4) forms.add(g);
    }
  }
  const list = [...forms].sort((a, b) => b.length - a.length);
  return (text) => list.reduce((out, f) => out.split(f).join("•••"), String(text));
}

// For plain answers and notes: hides anything that looks like a key someone pasted into the wrong field
export const maskLoose = (text) => String(text).replace(TOKEN, "•••(looks like a key, hidden)");

// NAME=value line: dotenv by default, Java .properties for key.properties
export function quoteEnv(value, ext) {
  if (ext === ".properties") return value.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n");
  if (/^[\w\-./+=:@%,~]*$/.test(value)) return value;
  return `"${value.replace(/[\\"$`]/g, "\\$&").replace(/\r?\n/g, "\\n")}"`;
}
