// Language: ?lang=xx → saved choice → the project's own language → browser language → English.
import { STRINGS } from "./strings.js";

// hub/strings.json holds the hub's texts in the project's own language: { "lang": "es", "strings": { … } }
const own = await fetch("strings.json").then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
if (own.lang && own.strings) STRINGS[own.lang] = own.strings;

function pick() {
  const fromUrl = new URLSearchParams(location.search).get("lang");
  let saved = null;
  try { saved = localStorage.getItem("hub-lang"); } catch { /* ignore */ }
  const browser = (navigator.languages?.[0] || navigator.language || "en").slice(0, 2);
  return [fromUrl, saved, own.lang, browser].find((l) => l && STRINGS[l]) || "en";
}

export const lang = pick();
document.documentElement.lang = lang;
document.documentElement.dir = /^(ar|he|iw|fa|ur|ps|ckb|sd|ug|yi|dv)\b/.test(lang) ? "rtl" : "ltr";

// The language the button switches to, or null when there is nothing useful to offer
export const otherLang = (() => {
  if (own.lang && STRINGS[own.lang]) return lang === own.lang ? "en" : own.lang;
  if (lang === "tr") return "en";
  return navigator.languages?.some((l) => l.startsWith("tr")) ? "tr" : null;
})();

// t("time.min", { n: 3 }) -> "3 min ago"
export function t(key, vars = {}) {
  const s = STRINGS[lang][key] ?? STRINGS.en[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? `{${k}}`));
}

export function setLang(next) {
  try { localStorage.setItem("hub-lang", next); } catch { /* ignore */ }
  location.reload();
}

// Static markup: data-i18n (text), data-i18n-html (trusted markup from this file), data-i18n-aria, data-i18n-title
export function applyStatic(root = document) {
  root.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll("[data-i18n-html]").forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  root.querySelectorAll("[data-i18n-aria]").forEach((el) => el.setAttribute("aria-label", t(el.dataset.i18nAria)));
  root.querySelectorAll("[data-i18n-title]").forEach((el) => el.setAttribute("title", t(el.dataset.i18nTitle)));
}
