#!/usr/bin/env node
// Design mock-up for approval: always the same 4 images (decisions.md, 2026-12-03), from the stand-in pages.
//   1-main.png          main view with a journal open and a busy chat (1600×900)
//   2-with-modules.png  the same with every supported module present
//   3-small-screen.png  1366×768
//   4-close-ups.png     journal headings, page pieces and chat cards side by side, at 2×
// Usage: node tools/mockup.mjs [module-dir] --theme <id> [--out dir]      (needs Playwright + Chromium, python3 + Pillow)
import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve, join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const here = dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2);
const opt = k => args.includes(k) ? args[args.indexOf(k) + 1] : null;
const dir = resolve(args[0] && !args[0].startsWith("--") ? args[0] : join(here, ".."));
const themeId = opt("--theme") ?? "wood-parchment", out = resolve(opt("--out") ?? join(here, "mockup", themeId));
const id = JSON.parse(readFileSync(join(dir, "module.json"), "utf8")).id;
mkdirSync(out, { recursive: true });

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".webp": "image/webp" };
const server = createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p === "/game.html") p = "/tools/pages/game.html";
  p = p.startsWith(`/modules/${id}/`) ? p.slice(`/modules/${id}`.length) : p;
  const f = resolve(dir, "." + p);
  if (!f.startsWith(dir) || !existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPES[extname(f)] ?? "application/octet-stream" }); res.end(readFileSync(f));
}).listen(0);
const base = `http://localhost:${server.address().port}/game.html?theme=${themeId}&logo=/tools/pages/test-logo.svg`;
const browser = await chromium.launch();

async function open(qs, w = 1600, h = 900, scale = 1) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
  page.on("pageerror", e => console.error("page error:", String(e)));
  await page.goto(`${base}&${qs}`);
  await page.waitForFunction(() => document.body.dataset.ready, null, { timeout: 15000 });
  await page.waitForTimeout(1700);
  return page;
}
const party = "&party=" + encodeURIComponent(JSON.stringify({ badges: [{ path: "luck", label: "Luck" }] }));
for (const [name, qs, w, h] of [["1-main", "view=journal", 1600, 900], ["2-with-modules", "view=journal&full=1&system=test-system-beta" + party, 1600, 900], ["3-small-screen", "view=journal", 1366, 768]]) {
  const page = await open(qs, w, h);
  /* with modules: drop the journal below the Party HUD posters so both show */
  if (name === "2-with-modules") await page.evaluate(() => Object.assign(document.getElementById("journal-standin").style, { top: "190px", height: "560px" }));
  await page.waitForTimeout(200); await page.screenshot({ path: join(out, name + ".png") }); await page.close();
}

/* close-ups at 2×: a taller window so the whole page shows, plus a critical roll in the chat */
const page = await open("view=journal", 1600, 1100, 2);
await page.evaluate(() => {
  const j = document.getElementById("journal-standin"); j.style.height = "880px"; j.style.top = "20px";
  const log = document.querySelector("#chat .chat-log"), src = log.querySelector('[data-message-id="m4"]'), crit = src.cloneNode(true);
  crit.dataset.messageId = "m6"; crit.querySelector(".message-sender").textContent = "Captain Vex";
  crit.querySelector(".flavor-text").textContent = "Boarding axe"; crit.querySelector(".dice-formula").textContent = "1d20 + 2";
  const t = crit.querySelector(".dice-total"); t.textContent = "22"; t.classList.add("critical");
  src.after(crit);
});
await page.waitForTimeout(400);
const box = async sel => page.locator(sel).first().boundingBox();
const page_ = await box("#journal-standin .journal-entry-content"), side = await box("#journal-standin .journal-sidebar"), chat = await box("#chat .chat-log");
const clips = [
  { x: side.x, y: side.y - 34, width: side.width + page_.width, height: Math.min(page_.height + 34, 860) },
  { x: chat.x - 6, y: chat.y, width: chat.width + 12, height: Math.min(chat.height, 860) },
];
const parts = [];
for (const [i, c] of clips.entries()) { const f = join(out, `_part${i}.png`); await page.screenshot({ path: f, clip: c }); parts.push(f); }
await browser.close(); server.close();
execFileSync(process.platform === "win32" ? "py" : "python3", ["-I", "-c", `
import sys
from PIL import Image
ims=[Image.open(p) for p in sys.argv[2:]]
h=max(i.height for i in ims); gap=40
out=Image.new("RGB",(sum(i.width for i in ims)+gap*(len(ims)+1),h+2*gap),(38,33,30))
x=gap
for i in ims: out.paste(i,(x,gap)); x+=i.width+gap
out.save(sys.argv[1])
import os
[os.remove(p) for p in sys.argv[2:]]
`, join(out, "4-close-ups.png"), ...parts]);
console.log("mock-up written to", out);
