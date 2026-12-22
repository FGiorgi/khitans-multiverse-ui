#!/usr/bin/env node
// Theme audit: the shared layout carries no looks, and every theme is complete.
//   1. styles/core.css: no colours, gradients, pictures, fonts, borders or shadows (those belong to a theme)
//   2. every theme listed in scripts/themes/index.js has its script fields, its stylesheet, and a name in every language
//   3. every theme stylesheet sets the same custom properties (so no theme forgets one the layout or another file uses)
// Usage: node tools/theme-audit.mjs [module-dir]      Exit 1 on any problem.
import { readFileSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";

const dir = resolve(process.argv[2] ?? ".");
const problems = [];
const LOOK_PROP = /^(color|background.*|border(?!-collapse|-spacing).*|outline.*|box-shadow|text-shadow|filter|backdrop-filter|-webkit-backdrop-filter|font.*|line-height|letter-spacing|text-transform|fill|stroke.*|caret-color|accent-color|scrollbar-color|text-decoration.*|mix-blend-mode|mask.*|-webkit-mask.*|-webkit-text-stroke.*|-webkit-text-fill-color|color-scheme)$/;
const LOOK_VALUE = /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|gradient|url\(|color-mix/i;

/* crude but enough for our own files: strip comments, then read "prop: value" pairs */
const decls = css => [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(?:^|[{;\s])(-{0,2}[a-z][\w-]*)\s*:\s*([^;{}]+)(?=[;}])/gi)].map(m => [m[1].toLowerCase(), m[2].trim()]);

const core = readFileSync(join(dir, "styles/core.css"), "utf8");
if (/@font-face/.test(core)) problems.push("core.css: @font-face belongs to a theme");
for (const [p, v] of decls(core)) {
  if (p.startsWith("--")) { if (LOOK_VALUE.test(v)) problems.push(`core.css: custom property ${p} holds a look (${v.slice(0, 50)})`); continue; }
  if (LOOK_PROP.test(p)) problems.push(`core.css: "${p}: ${v.slice(0, 50)}" is a look; move it to the theme files`);
}

/* themes: load the registry the way the module does (no Foundry needed: the theme files are plain data) */
const { THEMES, DEFAULT_THEME } = await import(pathToFileURL(join(dir, "scripts/themes/index.js")).href);
const langs = JSON.parse(readFileSync(join(dir, "module.json"), "utf8")).languages ?? [];
const getKey = (obj, key) => key.split(".").reduce((o, k) => o?.[k], obj);
if (!THEMES.some(t => t.id === DEFAULT_THEME)) problems.push(`default theme "${DEFAULT_THEME}" is not in the list`);
const varSets = [];
for (const t of THEMES) {
  for (const f of ["id", "name", "css", "scheme", "ink", "light", "paper", "folder", "folderText", "frame"]) if (t[f] === undefined) problems.push(`theme ${t.id}: missing "${f}"`);
  if (!["light", "dark"].includes(t.scheme)) problems.push(`theme ${t.id}: scheme must be light or dark`);
  if (!/id="kmui-fx"/.test(t.frame?.defs ?? "")) problems.push(`theme ${t.id}: frame.defs must define the filter #kmui-fx`);
  if (t.css !== `styles/themes/${t.id}.css`) problems.push(`theme ${t.id}: stylesheet must be styles/themes/${t.id}.css`);
  const cssPath = join(dir, t.css ?? "");
  if (!existsSync(cssPath)) { problems.push(`theme ${t.id}: ${t.css} missing`); continue; }
  const css = readFileSync(cssPath, "utf8");
  for (const m of css.matchAll(/url\((?!["']?(?:data:|%23|#))["']?([^"')]+)/g)) if (!existsSync(resolve(dir, "styles/themes", m[1]))) problems.push(`theme ${t.id}: ${m[1]} not found`);
  /* project rule: every theme restyles links in journals and chat, outside the cascade layers (unindented rules) */
  for (const [where, re] of [["journals", /^body\.kmui[^\n{]*\.journal-entry-page :is\(a\.content-link, a\.inline-roll, a\[href\]/m], ["chat", /^body\.kmui \.chat-message \.message-content :is\(a\.content-link, a\.inline-roll, a\[href\]/m]])
    if (!re.test(css)) problems.push(`theme ${t.id}: no unlayered link rule for ${where} (every theme styles its links)`);
  varSets.push([t.id, new Set(decls(css).filter(([p]) => p.startsWith("--kmui-")).map(([p]) => p))]);
  for (const l of langs) {
    const tr = JSON.parse(readFileSync(join(dir, l.path), "utf8"));
    if (!getKey(tr, t.name)) problems.push(`theme ${t.id}: name ${t.name} missing in ${l.path}`);
  }
}
for (const [id, set] of varSets) for (const [other, oset] of varSets) for (const v of oset) if (!set.has(v)) problems.push(`theme ${id}: does not set ${v} (theme ${other} does)`);

console.log(`themes: ${THEMES.map(t => t.id).join(", ")} (default ${DEFAULT_THEME}) · core.css checked: ${decls(core).length} declarations`);
if (problems.length) { console.log(`PROBLEMS: ${problems.length}`); problems.forEach(p => console.log("  " + p)); process.exit(1); }
console.log("OK: layout has no looks, every theme complete");
