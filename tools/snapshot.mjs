// Style snapshot of every stand-in view, in every theme, with the same read-only macro the owner runs in real
// Foundry (tools/macros/kmui-snapshot-macro.js) → <out-dir>/<theme>--<view>.txt. Compare two builds with
// tools/snapshot-diff.mjs: every element's box and computed styles, old vs new.
// Usage: node tools/snapshot.mjs <module-dir> <out-dir>
import { chromium } from "/opt/npm-tools/node_modules/playwright/index.mjs";
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve, join, extname } from "node:path";

const dir = resolve(process.argv[2]), outDir = resolve(process.argv[3]);
mkdirSync(outDir, { recursive: true });
const id = JSON.parse(readFileSync(join(dir, "module.json"), "utf8")).id;
const macro = readFileSync(new URL("./macros/kmui-snapshot-macro.js", import.meta.url), "utf8");
const LOGO = "&logo=/tools/pages/test-logo.svg";
const BASE = [
  ["main", "view=main" + LOGO], ["no-logo", "view=main"], ["actors", "view=actors" + LOGO],
  ["scenes", "view=scenes" + LOGO], ["players", "view=players" + LOGO], ["tabs", "view=tabs" + LOGO],
  ["party-config", "view=party-config&winx=360" + LOGO], ["journal", "view=journal" + LOGO],
  ["journal-boxes", "view=journal-boxes" + LOGO], ["journal-frame", "view=journal-frame" + LOGO],
  ["full", "view=main&full=1&system=test-system-beta" + LOGO + "&party=" + encodeURIComponent(JSON.stringify({ badges: [{ path: "luck", label: "Luck" }] }))],
  ["combat", "view=combat&full=1" + LOGO], ["player-it", "view=actors&player=1&lang=it" + LOGO],
  ["compact", "view=main" + LOGO, { w: 1366, h: 768 }],
];
const VIEWS = [];
const { THEMES } = await import(new URL(`file://${join(dir, "scripts/themes/index.js")}`).href);
for (const t of THEMES.map(t => t.id)) for (const [n, q, o] of BASE) VIEWS.push([`${t}--${n}`, `${q}&theme=${t}`, o]);

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".webp": "image/webp" };
const server = createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p === "/game.html") p = "/tools/pages/game.html";
  p = p.startsWith(`/modules/${id}/`) ? p.slice(`/modules/${id}`.length) : p;
  const f = resolve(dir, "." + p);
  if (!f.startsWith(dir) || !existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPES[extname(f)] ?? "application/octet-stream" }); res.end(readFileSync(f));
}).listen(0);
const port = server.address().port;
const browser = await chromium.launch();
for (const [name, qs, o = {}] of VIEWS) {
  const page = await browser.newPage({ viewport: { width: o.w ?? 1600, height: o.h ?? 900 } });
  const errs = [];
  page.on("pageerror", e => errs.push(String(e)));
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await page.goto(`http://localhost:${port}/game.html?${qs}`);
  await page.waitForFunction(() => document.body.dataset.ready, null, { timeout: 20000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1800);
  await page.evaluate(() => {
    window.__snap = null;
    const save = (data) => { window.__snap = data; };
    if (globalThis.foundry?.utils) foundry.utils.saveDataToFile = save; else globalThis.saveDataToFile = save;
    globalThis.ui ??= {}; ui.notifications ??= { info() {}, error(m) { console.error(m); } };
  });
  await page.evaluate(macro);
  await page.waitForFunction(() => window.__snap, null, { timeout: 30000 }).catch(() => errs.push("no snapshot"));
  const data = await page.evaluate(() => window.__snap);
  writeFileSync(join(outDir, `${name}.txt`), data ?? "");
  console.log(name, data ? data.split("\n").length + " lines" : "FAILED", errs.length ? "errors: " + errs.join(" | ").slice(0, 300) : "");
  await page.close();
}
await browser.close(); server.close();
