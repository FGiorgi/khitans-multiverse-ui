#!/usr/bin/env node
// Visual checks in a real browser (Playwright + Chromium) on the stand-in pages (tools/pages/game.html):
//   1. screenshot of every view → tools/shots/<view>.png
//   2. contrast: every visible text ≥ 4.5:1 (3:1 for large text), measured against the REAL pixels behind it
//      (the page is shot a second time with all text made transparent, so wood, glass and the map count)
//   3. build-to-build compare with tools/baseline/<view>.png: any changed view is listed (intended? then --update)
// Usage: node tools/visual.mjs [module-dir] [--update] [--only view1,view2]     Exit 1 on contrast failures or console errors.
import { chromium } from "/opt/npm-tools/node_modules/playwright/index.mjs";
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync, writeFileSync, copyFileSync } from "node:fs";
import { resolve, join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const dir = resolve(args.find(a => !a.startsWith("--") && !args[args.indexOf(a) - 1]?.startsWith("--only")) ?? join(here, ".."));
const id = JSON.parse(readFileSync(join(dir, "module.json"), "utf8")).id;
const only = args.includes("--only") ? args[args.indexOf("--only") + 1].split(",") : null;
const update = args.includes("--update");
const LOGO = "&logo=/tools/pages/test-logo.svg";
const VIEWS = [
  ["main", "view=main" + LOGO],
  ["no-logo", "view=main"],
  ["actors-folders", "view=actors" + LOGO],
  ["scene-dropdown", "view=scenes" + LOGO],
  ["players-dropdown", "view=players" + LOGO],
  ["choose-tabs", "view=tabs" + LOGO],
  ["party-config", "view=party-config&winx=360" + LOGO],
  ["journal", "view=journal" + LOGO],
  ["journal-boxes", "view=journal-boxes" + LOGO],
  ["journal-frame-only", "view=journal-frame" + LOGO],
  ["full-modules", "view=main&full=1&system=test-system-beta" + LOGO + "&party=" + encodeURIComponent(JSON.stringify({ badges: [{ path: "luck", label: "Luck" }] }))],
  ["calendar-drawer", "view=main&full=1" + LOGO, { hover: "#simple-timekeeping" }],
  ["carousel-combat", "view=combat&full=1" + LOGO],
  ["player-italian", "view=actors&player=1&lang=it" + LOGO],
  ["compact", "view=main" + LOGO, { w: 1366, h: 768 }],
].filter(v => !only || only.includes(v[0]));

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

mkdirSync(join(here, "shots"), { recursive: true }); mkdirSync(join(here, "baseline"), { recursive: true });
const browser = await chromium.launch();
let fails = 0; const changed = [];
for (const [name, qs, o = {}] of VIEWS) {
  const page = await browser.newPage({ viewport: { width: o.w ?? 1600, height: o.h ?? 900 } });
  const errors = [];
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(m.text()); if (m.type() === "warning" && m.text().startsWith(id)) errors.push(m.text()); });
  page.on("pageerror", e => errors.push(String(e)));
  await page.goto(`http://localhost:${port}/game.html?${qs}`);
  await page.waitForFunction(() => document.body.dataset.ready, null, { timeout: 15000 });
  if (o.hover) { await page.hover(o.hover); }
  await page.waitForTimeout(1700);   // the module's late frame rebuild (1.5 s) and fonts
  const shot = join(here, "shots", `${name}.png`);
  await page.screenshot({ path: shot });
  // texts: tight rects of each text node (+ input values), colour, size; skip covered or off-screen ones
  const texts = await page.evaluate(() => {
    const out = [];
    const add = (el, rects, text) => {
      const s = getComputedStyle(el);
      if (s.visibility === "hidden" || +s.opacity === 0) return;
      for (const r of rects) {
        if (r.width < 2 || r.height < 4 || r.right < 0 || r.bottom < 0 || r.left > innerWidth || r.top > innerHeight) continue;
        // covered (by a window, a drawer…) anywhere along the text = not checked here
        const pts = [[.5, .5], [.1, .5], [.9, .5], [.5, .15], [.5, .85]].map(([fx, fy]) => document.elementFromPoint(Math.min(innerWidth - 1, r.left + r.width * fx), Math.min(innerHeight - 1, r.top + r.height * fy)));
        if (pts.some(hit => !hit || !(hit === el || el.contains(hit) || hit.contains(el)))) continue;
        out.push({ x: r.left, y: r.top, w: r.width, h: r.height, color: s.color, px: parseFloat(s.fontSize), bold: +s.fontWeight >= 700, text: text.slice(0, 40), sel: el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + (typeof el.className === "string" && el.className ? "." + el.className.trim().split(/\s+/).slice(0, 3).join(".") : "") });
        break;
      }
    };
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) { const t = w.currentNode, el = t.parentElement; if (!el || !t.textContent.trim() || el.closest("script,style")) continue;
      const rg = document.createRange(); rg.selectNodeContents(t); add(el, [...rg.getClientRects()], t.textContent.trim()); }
    for (const el of document.querySelectorAll("input[type=text], input[type=search], input:not([type]), textarea")) if (el.value) add(el, [el.getBoundingClientRect()], el.value);
    return out;
  });
  await page.addStyleTag({ content: "*, *::placeholder { color: transparent !important; text-shadow: none !important; caret-color: transparent !important; -webkit-text-fill-color: transparent !important; }" });
  await page.waitForTimeout(80);
  const bg = (await page.screenshot()).toString("base64");
  const res = await page.evaluate(async ({ bg, texts }) => {
    const img = new Image(); img.src = "data:image/png;base64," + bg; await img.decode();
    const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const g = c.getContext("2d"); g.drawImage(img, 0, 0);
    const dpr = img.width / innerWidth;
    const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const lum = (r, gg, b) => .2126 * lin(r) + .7152 * lin(gg) + .0722 * lin(b);
    const parse = s => { const m = s.match(/rgba?\(([^)]+)\)/); const [r, gg, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r, g: gg, b, a }; };
    const out = [];
    for (const t of texts) {
      const fg = parse(t.color); if (fg.a === 0) continue;
      const d = g.getImageData(Math.round(t.x * dpr), Math.round(t.y * dpr), Math.max(1, Math.round(t.w * dpr)), Math.max(1, Math.round(t.h * dpr))).data;
      const ratios = [];
      for (let i = 0; i < d.length; i += 4 * 7) {
        const br = d[i], bgc = d[i + 1], bb = d[i + 2];
        const f = [fg.r * fg.a + br * (1 - fg.a), fg.g * fg.a + bgc * (1 - fg.a), fg.b * fg.a + bb * (1 - fg.a)];
        const L1 = lum(...f), L2 = lum(br, bgc, bb); ratios.push((Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05));
      }
      ratios.sort((a, b) => a - b);
      const p20 = ratios[Math.floor(ratios.length * .2)] ?? 21;
      const need = (t.px >= 24 || (t.px >= 18.66 && t.bold)) ? 3 : 4.5;
      if (p20 < need) out.push({ ...t, ratio: p20.toFixed(2), need });
    }
    return out;
  }, { bg, texts });
  // compare with the baseline (stored at half size to keep the repo small)
  const base = join(here, "baseline", `${name}.png`);
  const half = await page.evaluate(async (a) => {
    const i = new Image(); i.src = "data:image/png;base64," + a; await i.decode();
    const c = document.createElement("canvas"); c.width = Math.round(i.width / 2); c.height = Math.round(i.height / 2);
    c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); return c.toDataURL("image/png").split(",")[1];
  }, readFileSync(shot).toString("base64"));
  let diff = null;
  if (existsSync(base) && !update) {
    diff = await page.evaluate(async ({ a, b }) => {
      const load = async s => { const i = new Image(); i.src = "data:image/png;base64," + s; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const g = c.getContext("2d"); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height); };
      const A = await load(a), B = await load(b);
      if (A.width !== B.width || A.height !== B.height) return 100;
      let n = 0; for (let i = 0; i < A.data.length; i += 4) if (Math.abs(A.data[i] - B.data[i]) + Math.abs(A.data[i + 1] - B.data[i + 1]) + Math.abs(A.data[i + 2] - B.data[i + 2]) > 30) n++;
      return +(100 * n / (A.width * A.height)).toFixed(2);
    }, { a: half, b: readFileSync(base).toString("base64") });
    if (diff > 0.05) changed.push(`${name} (${diff}% of pixels)`);
  }
  if (update || !existsSync(base)) writeFileSync(base, Buffer.from(half, "base64"));
  console.log(`== ${name}: ${texts.length} texts checked, ${res.length ? res.length + " below contrast" : "contrast OK"}${errors.length ? `, ${errors.length} console error(s)` : ""}${diff === null ? " · baseline saved" : ` · ${diff}% changed vs baseline`}`);
  for (const r of res.slice(0, 25)) console.log(`   ${r.ratio}:1 < ${r.need}  ${r.sel}  "${r.text}"`);
  for (const e of errors.slice(0, 10)) console.log(`   ERROR ${e}`);
  fails += res.length + errors.length;
  await page.close();
}
await browser.close(); server.close();
if (changed.length) console.log(`CHANGED since baseline (check they are intended, then run with --update): ${changed.join(", ")}`);
console.log(fails ? `FAIL: ${fails} problem(s)` : "OK: visual checks passed");
process.exit(fails ? 1 : 0);
