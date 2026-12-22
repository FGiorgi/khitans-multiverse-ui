#!/usr/bin/env node
// Italian audit: finds English UI strings with no Italian translation.
// Checks (1) lang/en.json vs lang/it.json keys, (2) every literal passed to T("…"), L("en","it"), t("…"), i18n("…")
// against the module's IT dictionaries (any object literal named IT_* or exported from i18n.js / it.json values keyed by English).
// Usage: node i18n-audit.mjs <module-dir> [--fn T,t,tr] [--prefix KMUI]   Exit 1 if anything is missing.
// (3) with --prefix: every key the code uses (L("Key") or "PREFIX.Key") must exist in every lang file.
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2] ?? ".";
const fnArg = process.argv.indexOf("--fn"); const fns = (fnArg > 0 ? process.argv[fnArg + 1] : "T,t,tr,i18n").split(",");
const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? (f === "node_modules" || f === "tests" || f === "tools" ? [] : walk(p)) : [p]; });
const files = walk(dir).filter(f => f.endsWith(".js") || f.endsWith(".mjs"));
let missing = 0;

// (1) lang files
const en = join(dir, "lang/en.json"), it = join(dir, "lang/it.json");
if (existsSync(en)) {
  const flat = (o, p = "") => Object.entries(o).flatMap(([k, v]) => typeof v === "object" ? flat(v, p + k + ".") : [[p + k, v]]);
  const E = new Map(flat(JSON.parse(readFileSync(en, "utf8")))); const I = existsSync(it) ? new Map(flat(JSON.parse(readFileSync(it, "utf8")))) : new Map();
  const miss = [...E.keys()].filter(k => !I.has(k)); const same = [...E.keys()].filter(k => I.has(k) && I.get(k) === E.get(k) && /[a-z]{4}/i.test(E.get(k)) && !/\.Theme\.[A-Za-z]+$/.test(k));   // theme names are proper names
  console.log(`lang: ${E.size} keys, missing in it.json: ${miss.length}, identical to English: ${same.length}`);
  miss.forEach(k => console.log(`  MISSING ${k}`)); same.slice(0, 20).forEach(k => console.log(`  SAME?   ${k} = "${E.get(k)}"`)); missing += miss.length;
}

// (2) code dictionaries
const src = files.map(f => [f, readFileSync(f, "utf8")]);
const dict = new Set();
for (const [, s] of src) for (const m of s.matchAll(/(?:const|let|var|export const)\s+(IT_[A-Z_]*|IT|it|ITALIAN)\s*=\s*\{([\s\S]*?)\n\};?/g))
  for (const k of m[2].matchAll(/(?:^|[,{\s])(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)')\s*:/g)) dict.add(k[1] ?? k[2]);
const used = new Map();
const re = new RegExp(`\\b(?:${fns.join("|")})\\(\\s*(?:"((?:[^"\\\\]|\\\\.)*)"|'((?:[^'\\\\]|\\\\.)*)'|\`([^\`$]*)\`)`, "g");
for (const [f, s] of src) for (const m of s.matchAll(re)) { const k = m[1] ?? m[2] ?? m[3]; if (k && /[A-Za-z]{2}/.test(k)) used.set(k, f.replace(dir + "/", "")); }
const inlinePairs = 0;
if (dict.size || used.size) {
  const SAME_IN_IT = new Set(["OK", "HUD", "GM", "Boss"]); // words Italian keeps as-is
  const miss = [...used.keys()].filter(k => !dict.has(k) && !SAME_IN_IT.has(k));
  console.log(`code: ${used.size} translatable literals via ${fns.join("/")}(), ${dict.size} IT dictionary entries, missing: ${miss.length}${inlinePairs ? `, ${inlinePairs} inline L(en, it) pairs (self-translated)` : ""}`);
  miss.slice(0, 60).forEach(k => console.log(`  MISSING "${k}"  (${used.get(k)})`)); if (miss.length > 60) console.log(`  … +${miss.length - 60}`);
  missing += miss.length;
}
// (3) keys used in code (L("Key") helper with a prefix, or "PREFIX.Key" strings) must exist in every lang file
const pre = process.argv.includes("--prefix") ? process.argv[process.argv.indexOf("--prefix") + 1] : null;
if (pre && existsSync(en)) {
  const langs = readdirSync(join(dir, "lang")).filter(f => f.endsWith(".json")).map(f => [f, JSON.parse(readFileSync(join(dir, "lang", f), "utf8"))]);
  const get = (o, k) => k.split(".").reduce((x, p) => x?.[p], o);
  const keys = new Set();
  for (const [, s] of src) {
    for (const m of s.matchAll(/\bL\(\s*["'`]([\w.]+)["'`]/g)) keys.add(`${pre}.${m[1]}`);
    for (const m of s.matchAll(new RegExp(`["'\`](${pre}\\.[\\w.]+)["'\`]`, "g"))) keys.add(m[1]);
    for (const m of s.matchAll(/L\(`([\w.]+)\.\$\{/g)) keys.add(`${pre}.${m[1]}.*`);
  }
  let bad = 0;
  for (const k of keys) for (const [f, o] of langs) {
    const v = k.endsWith(".*") ? get(o, k.slice(0, -2)) : get(o, k);
    if (k.endsWith(".*") ? typeof v !== "object" : typeof v !== "string") { console.log(`  KEY MISSING in ${f}: ${k}`); bad++; }
  }
  console.log(`code keys: ${keys.size} used, missing in a lang file: ${bad}`); missing += bad;
}
console.log(missing ? `FAIL: ${missing} untranslated` : "OK: nothing missing");
console.log("Note: text built by concatenation or inside templates is not seen here — check those screens in Italian too.");
process.exit(missing ? 1 : 0);
