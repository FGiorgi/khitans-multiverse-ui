/* Khitan's Multiverse UI — shared helpers. No game-system knowledge anywhere in this module. */
export const MOD = "khitans-multiverse-ui";
export const PATH = `modules/${MOD}`;
export const W = (fn) => { try { return fn(); } catch (e) { console.warn(`${MOD} |`, e); } };
export const L = (k, d) => game.i18n.has?.(`KMUI.${k}`) ? (d ? game.i18n.format(`KMUI.${k}`, d) : game.i18n.localize(`KMUI.${k}`)) : k;
export const $ = (s, r = document) => r.querySelector(s);
export const visible = (el) => {
  if (!el) return false;
  const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false;
  const cs = getComputedStyle(el); return cs.display !== "none" && cs.visibility !== "hidden";
};
export const esc = (t) => String(t ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const setting = (key) => W(() => game.settings.get(MOD, key));
export const htmlRoot = (el) => el instanceof HTMLElement ? el : el?.[0];
export const AppV2 = foundry.applications?.api?.ApplicationV2 ?? class {};

/* colour contrast (WCAG 2): relative luminance of an [r, g, b] colour (0–255) and the ratio between two colours */
export const luminance = ([r, g, b]) => {
  const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return .2126 * f(r) + .7152 * f(g) + .0722 * f(b);
};
export const contrast = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

/* whether the theme is on for this user (set once in init; the setting needs a reload) */
export const state = { on: false };
/* filled in by frame.js; lets other files ask for a frame rebuild without importing it */
export const bus = { scheduleFrame: (_force) => {} };
