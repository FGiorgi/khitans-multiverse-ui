/* Readability guard for journals and chat cards.
   Game systems, modules and journal authors colour their content in many ways (inline colours, coloured
   boxes, dark cards). After a journal page or chat message is shown, every text in it is measured against
   the colour really behind it. If it is below 4.5:1 (3:1 for large text), it gets a colour that reads there:
   the same hue made darker or lighter, else dark ink or light paper. Texts over pictures are left alone
   (they can't be measured). Nothing is stored: the fix lives only on the page shown and is redone on every render. */
import { W, state, htmlRoot } from "./util.js";

const INK = "#2b2118", LIGHT = "#fffaf0";
const PAPER = { r: 247, g: 240, b: 222, a: 1 };
/* our own parchment surfaces (they have a grain image, but the colour under the text is known) */
const OWN_PAPER = ".journal-entry-content, .journal-entry-page.sheet > .window-content, .application > .window-content, .chat-message, .chat-log, #chat-notifications";
const MAX_ELEMENTS = 3000;

export function parseColor(c) {
  const s = String(c ?? "").trim();
  let m = s.match(/^rgba?\(([^)]+)\)/);
  if (m) { const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r, g, b, a }; }
  m = s.match(/^color\(srgb\s+([^)]+)\)/);
  if (m) { const [r, g, b, a = 1] = m[1].replace("/", " ").split(/\s+/).filter(Boolean).map(Number); return { r: r * 255, g: g * 255, b: b * 255, a }; }
  m = s.match(/^#([0-9a-f]{6})$/i);
  if (m) return { r: parseInt(m[1].slice(0, 2), 16), g: parseInt(m[1].slice(2, 4), 16), b: parseInt(m[1].slice(4, 6), 16), a: 1 };
  return null;
}
const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const lum = c => .2126 * lin(c.r) + .7152 * lin(c.g) + .0722 * lin(c.b);
const blend = (top, bot) => ({ r: top.r * top.a + bot.r * (1 - top.a), g: top.g * top.a + bot.g * (1 - top.a), b: top.b * top.a + bot.b * (1 - top.a), a: 1 });
export const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

/* keep the author's hue: darken (on light backgrounds) or lighten (on dark ones) just enough;
   if even that isn't enough, plain ink or paper */
function readableColor(fg, bg, need) {
  const toward = ratio(parseColor(INK), bg) >= ratio(parseColor(LIGHT), bg) ? { r: 0, g: 0, b: 0 } : { r: 255, g: 255, b: 255 };
  const solid = blend(fg, bg);
  for (let k = 0.1; k <= 0.9; k += 0.1) {
    const c = { r: solid.r + (toward.r - solid.r) * k, g: solid.g + (toward.g - solid.g) * k, b: solid.b + (toward.b - solid.b) * k, a: 1 };
    if (ratio(c, bg) >= need + 0.1) return `rgb(${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(c.b)})`;
  }
  return toward.r === 0 ? INK : LIGHT;
}

/* the colour behind an element: its own and its ancestors' background colours, stacked;
   null when a picture is in the way (can't be measured) */
function backdrop(el) {
  const layers = [];
  for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
    const cs = getComputedStyle(e);
    const c = parseColor(cs.backgroundColor);
    if (c && c.a > 0) { layers.push(c); if (c.a >= .99) break; }
    if (cs.backgroundImage && cs.backgroundImage !== "none") {
      if (e.matches(OWN_PAPER)) { layers.push(PAPER); break; }
      return null;
    }
  }
  if (!layers.length || layers[layers.length - 1].a < .99) layers.push(PAPER);
  return layers.reverse().reduce((acc, c) => blend(c, acc));
}

/* check one container (a journal page, a chat message); returns how many texts were fixed */
export function checkReadable(root) {
  if (!state.on || !root?.querySelectorAll) return 0;
  let fixed = 0, n = 0;
  for (const el of root.querySelectorAll("*")) {
    if (++n > MAX_ELEMENTS) break;
    if (el.matches("script, style, i.fa-solid, i.fas, i.fa, svg, svg *, input, textarea, select")) continue;
    if (![...el.childNodes].some(t => t.nodeType === 3 && t.textContent.trim())) continue;
    if (!el.getClientRects().length) continue;
    W(() => {
      if (el.dataset.kmuiFixed) { el.style.removeProperty("color"); delete el.dataset.kmuiFixed; }
      const cs = getComputedStyle(el);
      const fg = parseColor(cs.color), bg = backdrop(el);
      if (!fg || !bg || fg.a === 0) return;
      const px = parseFloat(cs.fontSize), large = px >= 24 || (px >= 18.66 && Number(cs.fontWeight) >= 700);
      if (ratio(blend(fg, bg), bg) >= (large ? 3 : 4.5)) return;
      el.style.setProperty("color", readableColor(fg, bg, large ? 3 : 4.5), "important");
      el.dataset.kmuiFixed = "1";
      fixed++;
    });
  }
  return fixed;
}

/* run after the content has laid out (fonts, images) */
const pending = new WeakMap();
export function scheduleCheck(root) {
  if (!state.on || !root) return;
  clearTimeout(pending.get(root));
  pending.set(root, setTimeout(() => W(() => checkReadable(root)), 250));
}

/* journals: the page area re-renders when the reader changes page or switches to edit mode */
const watched = new WeakSet();
function watchJournal(root) {
  if (watched.has(root)) return;
  watched.add(root);
  new MutationObserver(() => scheduleCheck(root)).observe(root, { childList: true, subtree: true });
}
Hooks.on("renderApplicationV2", (app, el) => {
  if (!state.on || document.body.classList.contains("kmui-journal-off")) return;
  const root = htmlRoot(el);
  if (!root?.querySelector?.(".journal-entry-page") && !root?.classList?.contains("journal-entry-page")) return;
  watchJournal(root);
  scheduleCheck(root);
});
Hooks.on("renderChatMessageHTML", (message, html) => { if (state.on) scheduleCheck(htmlRoot(html)); });
Hooks.once("ready", () => { if (state.on) W(() => document.querySelectorAll("#chat .chat-message").forEach(m => scheduleCheck(m))); });
