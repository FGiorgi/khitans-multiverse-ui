#!/usr/bin/env node
// Smoke test: load a module's esmodules into the generic Foundry v14 stand-in, fire init → setup → ready,
// run the built-in checks (and an optional extra script), report problems.
// Usage: node smoke.mjs <module-dir> [--lang it] [--player] [--system <fake-system-id>] [--full] [--off] [--ready-script x.mjs]
//   --system: fake game system id (see lib/standin-dom.mjs FAKE_SYSTEMS); default test-system-alpha
//   --full:   stand-ins for the optional modules are present and active; without it = "bare" world
//   --ready-script: an ES module exporting `default async (ctx) => {}` run after the built-in checks
// Exit code 1 if anything threw, or the module logged a warning with its id prefix (its own caught errors).
import { createMock } from "./lib/foundry-mock.mjs";
import { OPTIONAL_MODULES } from "./lib/standin-dom.mjs";
import { readFileSync, existsSync } from "node:fs";
import { resolve, join, dirname } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const dir = resolve(args.find(a => !a.startsWith("--") && !/^(it|en|test-)/.test(a)) ?? ".");
const opt = k => { const i = args.indexOf(k); return i >= 0 ? (args[i + 1] ?? true) : null; };
const manifest = JSON.parse(readFileSync(join(dir, "module.json"), "utf8"));
const lang = opt("--lang") ?? "en";
const langFile = (manifest.languages ?? []).find(l => l.lang === lang)?.path;
const translations = langFile && existsSync(join(dir, langFile)) ? JSON.parse(readFileSync(join(dir, langFile), "utf8")) : {};
const full = args.includes("--full");
const systemId = opt("--system") ?? "test-system-alpha";

const problems = [];
const origWarn = console.warn, origError = console.error;
console.warn = (...a) => { if (String(a[0]).startsWith(`${manifest.id} |`)) problems.push(["module warning", a[1] ?? a[0]]); else origWarn(...a); };
console.error = (...a) => { problems.push(["console.error", a[0]]); };

// --off: the user has turned the theme off after using it (it must put the colour scheme back)
const settings = args.includes("--off") ? { [`${manifest.id}.enabled`]: false, [`${manifest.id}.saved`]: { colorScheme: { applications: "dark", interface: "dark" } }, "core.uiConfig": { colorScheme: { applications: "light", interface: "light" } } } : {};
// --theme <id>: the GM picked this theme (an unknown id must fall back to the default theme)
if (opt("--theme")) settings[`${manifest.id}.theme`] = opt("--theme");
const mock = createMock({ lang, isGM: !args.includes("--player"), systemId, translations, full, settings });
mock.modules.set(manifest.id, { id: manifest.id, active: true, version: manifest.version, title: manifest.title });
for (const r of manifest.relationships?.requires ?? []) mock.modules.set(r.id, { id: r.id, active: true, api: undefined });
if (full) for (const m of OPTIONAL_MODULES) mock.modules.set(m.id, { ...m, active: true, version: "1.0.0" });

process.on("unhandledRejection", e => problems.push(["unhandledRejection", e]));
for (const rel of manifest.esmodules ?? []) {
  try { await import(pathToFileURL(join(dir, rel)).href); } catch (e) { problems.push([`import ${rel}`, e]); }
}
for (const css of manifest.styles ?? []) if (!existsSync(join(dir, css))) problems.push([`style ${css}`, new Error("file missing")]);
for (const h of ["init", "i18nInit", "setup", "ready"]) { if (h === "ready") mock.game.ready = true; mock.Hooks.callAll(h); await new Promise(r => setTimeout(r, 30)); }

const here = dirname(fileURLToPath(import.meta.url));
const stats = { passed: null };
for (const script of [join(here, "smoke-checks.mjs"), opt("--ready-script")].filter(s => s && s !== true && existsSync(s))) {
  try { const m = await import(pathToFileURL(resolve(script)).href); await m.default({ ...mock, manifest, dir, full, problems, systemId, stats }); } catch (e) { problems.push([`checks ${script.split("/").pop()}`, e]); }
}
await new Promise(r => setTimeout(r, 200));
problems.push(...mock.hookErrors.map(h => [`hook ${h.hook}`, h.error]));
console.warn = origWarn; console.error = origError;

const api = mock.modules.get(manifest.id)?.api;
console.log(`== ${manifest.id} ${manifest.version} · ${full ? "FULL" : "BARE"}${args.includes("--off") ? " · THEME OFF" : ""}${opt("--theme") ? ` · theme setting "${opt("--theme")}"` : ""} · system ${systemId} · lang ${lang} · ${mock.game.user.isGM ? "GM" : "player"}`);
console.log(`settings registered: ${Object.keys(mock.registered).length}, menus: ${Object.keys(mock.menus).length}, api: ${api ? Object.keys(api).join(", ") : "none"}`);
if (stats.passed !== null) console.log(`built-in checks passed: ${stats.passed}`);
console.log(`notifications: ${mock.notes.length}, files saved: ${mock.files.map(f => f.name).join(", ") || "none"}`);
const un = [...mock.unmocked].filter(p => !/\.\w+\.\w+\.\w+\.\w+/.test(p)).sort();
if (un.length) console.log(`unmocked APIs touched (verify against v14 / extend the mock): ${un.length}\n  ` + un.slice(0, 40).join("\n  ") + (un.length > 40 ? `\n  … +${un.length - 40}` : ""));
if (problems.length) { console.log(`PROBLEMS: ${problems.length}`); for (const [w, e] of problems) console.log(`  [${w}] ${e?.stack?.split("\n").slice(0, 3).join(" | ") ?? e}`); process.exit(1); }
console.log("OK: no errors");
process.exit(0);
