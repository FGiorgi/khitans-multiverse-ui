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
import { fileURLToPath, pathToFileURL } from "node:url";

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
  ["sheets", "view=sheets" + LOGO, { sheets: true }],
  ["journal-boxes", "view=journal-boxes" + LOGO],
  ["journal-frame-only", "view=journal-frame" + LOGO],
  ["full-modules", "view=main&full=1&system=test-system-beta" + LOGO + "&party=" + encodeURIComponent(JSON.stringify({ badges: [{ path: "luck", label: "Luck" }] }))],
  ["calendar-drawer", "view=main&full=1" + LOGO, { hover: "#simple-timekeeping", click: "#simple-timekeeping > .kmui-cal-cog" }],
  ["carousel-combat", "view=combat&full=1" + LOGO],
  ["player-italian", "view=actors&player=1&lang=it" + LOGO],
  ["compact", "view=main" + LOGO, { w: 1366, h: 768 }],
  ["logo-wide", "view=main&logo=/tools/pages/test-logo-wide.svg"],
  ["logo-big", "view=main&logo=/tools/pages/test-logo-big.svg", { w: 1366, h: 768 }],
];
/* every view again for each other theme (shots and baselines named <theme>--<view>) */
const { THEMES, DEFAULT_THEME } = await import(pathToFileURL(join(dir, "scripts/themes/index.js")).href);
for (const t of THEMES.filter(t => t.id !== DEFAULT_THEME)) for (const [n, qs, o] of [...VIEWS]) VIEWS.push([`${t.id}--${n}`, `${qs}&theme=${t.id}`, o]);
VIEWS.splice(0, VIEWS.length, ...VIEWS.filter(v => !only || only.includes(v[0])));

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
  if (o.click) { await page.click(o.click); await page.mouse.move(800, 450); }   // the drawer stays open after the mouse leaves
  await page.waitForTimeout(1700);   // the module's late frame rebuild (1.5 s) and fonts
  /* layout probes, from bugs seen in real Foundry: the scene's player badges stay inside the scene button
     (they landed on the logo); Party HUD portraits follow the module's own size and aspect variables */
  const probe = await page.evaluate(() => {
    const bad = [], R = el => el.getBoundingClientRect();
    for (const ul of document.querySelectorAll("#scene-navigation-viewed > li.scene .scene-players")) {
      const a = R(ul), b = R(ul.closest("li.scene"));
      if (a.width && (a.left < b.left - 1 || a.right > b.right + 1 || a.top < b.top - 1 || a.bottom > b.bottom + 1)) bad.push(`scene player badges outside the scene button (${Math.round(a.left)},${Math.round(a.top)})`);
    }
    /* every chat card keeps Foundry's delete button, visible and clickable (it went missing in real Foundry, 0.3.5) */
    for (const msg of document.querySelectorAll("#chat .chat-log .chat-message")) {
      const d = msg.querySelector(".message-header .message-delete"); if (!d || !msg.offsetParent) continue;   // chat tab not open
      const b = R(d), st = getComputedStyle(d);
      const top = b.width ? document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2) : null;
      if (!b.width || !b.height || st.visibility !== "visible" || +st.opacity < .9) bad.push(`chat delete button hidden (${msg.dataset.messageId})`);
      else if (b.top >= 0 && b.bottom <= innerHeight && (() => { const c = R(msg.closest(".chat-scroll") ?? document.body); return b.top >= c.top && b.bottom <= c.bottom; })() && top && !(top === d || d.contains(top))) bad.push(`chat delete button covered by ${top.tagName.toLowerCase()}#${top.id}.${String(top.className).split(" ")[0]} (${msg.dataset.messageId})`);
    }
    /* every scene control button is fully visible (not clipped by a scrolling or clipping box) */
    for (const btn of document.querySelectorAll("#scene-controls button.ui-control")) {
      const b = R(btn); if (!b.width) continue;
      for (let el = btn.parentElement; el && el !== document.body; el = el.parentElement) {
        const st = getComputedStyle(el); if (st.overflowX === "visible" && st.overflowY === "visible") continue;
        const c = R(el);
        if (b.left < c.left + el.clientLeft - .5 || b.right > c.left + el.clientLeft + el.clientWidth + .5) { bad.push(`scene control button clipped by ${el.tagName.toLowerCase()}#${el.id}`); break; }
      }
    }
    /* journal page list: a right-click menu opened inside a page (as Foundry does) must be seen whole, and must not
       make the page taller (0.3.8: Black Flag clipped the slip, so the menu was hidden) */
    const pg = document.querySelector(".journal-sidebar .toc li.page:not(.active)");
    if (pg && pg.offsetParent) {
      const h0 = pg.offsetHeight, m = document.createElement("nav");
      m.id = "context-menu"; m.style.cssText = "position:absolute;left:10px;top:100%;width:150px;z-index:100";
      m.innerHTML = `<menu class="context-items"><li class="context-item">Edit</li><li class="context-item">Delete</li></menu>`;
      pg.append(m);
      const r = R(m), hit = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 10));
      if (!r.height || !hit || !m.contains(hit)) bad.push(`journal page right-click menu hidden (under ${hit?.tagName.toLowerCase()}.${String(hit?.className).split(" ")[0]})`);
      if (pg.offsetHeight !== h0) bad.push("journal page grows when its right-click menu opens");
      m.remove();
    }
    /* every theme draws links in journals and chat as classic links (underlined, no box) */
    for (const a of document.querySelectorAll(".journal-entry-page a.content-link, .chat-message .message-content a.content-link")) {
      if (!a.offsetParent || !document.body.classList.contains("kmui-journal-themed") && a.closest(".journal-entry-page")) continue;
      const st = getComputedStyle(a);
      if (!st.textDecorationLine.includes("underline") || st.backgroundColor !== "rgba(0, 0, 0, 0)") bad.push(`link drawn as a box, not a classic link: "${a.textContent.trim()}"`);
    }
    /* any logo: inside the logo space (240px wide, --kmui-logo-h tall), about 2 cm (1.5 cm small screens) before
       the scene button, and above the tools; nothing in the top bar overlaps it */
    const logo = document.querySelector("#kmui-logo:not([hidden]) img");
    if (logo && logo.offsetParent) {
      const l = R(logo), compact = document.body.classList.contains("kmui-compact"), maxH = compact ? 56 : 74;
      if (l.width > 240.5 || l.height > maxH + .5 || l.width < 10) bad.push(`logo ${Math.round(l.width)}×${Math.round(l.height)} outside the logo space`);
      const navParts = [...document.querySelectorAll("#scene-navigation > *")].filter(e => !e.matches(".inactive-container, #scene-navigation-inactive") && R(e).width);
      const navLeft = Math.min(...navParts.map(e => R(e).left)), want = compact ? 57 : 76;
      if (navParts.length && Math.abs(navLeft - l.right - want) > 3) bad.push(`scene button ${Math.round(navLeft - l.right)}px from the logo (want ${want})`);
      for (const sel of ["#kmui-players-btn", "#kmui-title"]) { const e = document.querySelector(sel); if (e && R(e).width && R(e).left < l.right) bad.push(`${sel} overlaps the logo`); }
      const tool = [...document.querySelectorAll("#scene-controls button.ui-control")].find(b => R(b).width);
      if (tool && R(tool).top < l.bottom + 2) bad.push(`tools start under the logo (${Math.round(R(tool).top)} < ${Math.round(l.bottom)})`);
    }
    const pm = document.querySelector("#party-monitor-dock .party-member");
    if (pm && pm.offsetParent) {   // hidden (e.g. in combat) = nothing to measure
      const cs = getComputedStyle(document.documentElement), w = parseFloat(cs.getPropertyValue("--pmd-portrait-width")) || 70, asp = parseFloat(cs.getPropertyValue("--pmd-portrait-aspect")) || 1.5;
      const r = { width: pm.offsetWidth, height: pm.offsetHeight };   // unrotated size (a theme may tilt the cards)
      if (Math.abs(r.width - w) > 1 || Math.abs(r.height - w * asp) > 1) bad.push(`Party HUD portrait ${Math.round(r.width)}×${Math.round(r.height)}, module asks ${w}×${Math.round(w * asp)}`);
    }
    return bad;
  });
  errors.push(...probe);
  /* system sheets: nothing inside an actor or item sheet may change because of the theme (only its title bar).
     Every element inside is measured with the theme's styles on, then with them switched off. */
  if (o.sheets) errors.push(...await page.evaluate(() => {
    const PROPS = ["color", "background-color", "background-image", "font-family", "font-size", "font-weight", "font-style", "text-decoration-line", "text-shadow", "border-top-color", "border-top-width", "border-radius", "box-shadow", "outline-style", "padding-top", "margin-top"];
    const els = [...document.querySelectorAll("#actor-standin > .window-content, #actor-standin > .window-content *, #item-standin > .window-content, #item-standin > .window-content *")];
    const read = () => els.map(e => { const cs = getComputedStyle(e); return PROPS.map(p => cs.getPropertyValue(p)); });
    const on = read();
    const links = ["kmui-css", "kmui-theme-css"].map(id => document.getElementById(id)).filter(Boolean);
    links.forEach(l => { if (l.sheet) l.sheet.disabled = true; });
    const off = read();
    links.forEach(l => { if (l.sheet) l.sheet.disabled = false; });
    const bad = [];
    els.forEach((e, i) => PROPS.forEach((p, k) => { if (on[i][k] !== off[i][k] && bad.length < 12) bad.push(`theme changes ${p} inside a system sheet: ${e.closest(".application").id} ${e.tagName.toLowerCase()}.${e.className} (${on[i][k]} vs ${off[i][k]})`); }));
    if (!els.length) bad.push("sheets view: no sheet found");
    const cfg = document.querySelector("#config-standin > .window-content"), cfgBg = cfg && getComputedStyle(cfg).backgroundColor;
    if (!cfgBg || cfgBg === "rgba(0, 0, 0, 0)") bad.push("Foundry's own window lost the theme's paper");
    return bad;
  }));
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
        // cut off by a scrolling or clipping box (e.g. the last lines of a journal page) = not checked here
        let cut = false;
        for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
          const st = getComputedStyle(a); if (st.overflowX === "visible" && st.overflowY === "visible") continue;
          const c = a.getBoundingClientRect(); if (r.top < c.top + a.clientTop - .5 || r.bottom > c.top + a.clientTop + a.clientHeight + .5) { cut = true; break; }
        }
        if (cut) continue;
        // covered (by a window, a drawer…) anywhere along the text = not checked here
        const pts = [[.5, .5], [.1, .5], [.9, .5], [.5, .15], [.5, .85], [.5, .04], [.5, .96]].map(([fx, fy]) => document.elementFromPoint(Math.min(innerWidth - 1, r.left + r.width * fx), Math.min(innerHeight - 1, r.top + r.height * fy)));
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
