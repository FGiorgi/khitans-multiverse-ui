/* Theme: Black Flag — a haphazard pirate frame: separate tarred boards of different lengths nailed together,
   a title board nailed over the top edge, a skull still life in the corner. Bone-white text,
   blood-red accents, tarnished brass.
   Same fields as every theme (see wood-parchment.js), plus the optional frame extras the shared frame offers:
     frame.decor(geo)  everything drawn here: the boards (the frame itself), the title sign and the props,
                       placed from where the logo, scene bar, tool rows, title and macro bar really are
     frame.titleBoard  false: the title is not part of the frame shape (the sign is drawn here)
     frame.titlePadLeft, titlePadTop   how far the title board reaches past the title
   The frame's own painted shape (filter #kmui-fx) is left empty: the boards are the frame.
   Boards are vector shapes; the skull still life, flag cloth and poster paper are images in
   assets/grim-pirate/ (sources and licences: assets/grim-pirate/CREDITS.md). */

function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

/* ---------------------------------------------------------------- boards
   The frame is built from separate boards: each one its own length, shade and grain, nailed at the ends.
   Seeded by position, so a board keeps its look when the frame is rebuilt. */
const TONES = ["kmui-wood-1", "kmui-wood-2", "kmui-wood-3", "kmui-wood-4"];
function seedOf(...n) { return n.reduce((a, v) => (a * 31 + Math.round(v)) % 2147483646, 17) + 1; }
function plank(x, y, w, h, o = {}) {
  if (w < 4 || h < 3) return "";
  const r = rng(seedOf(o.seed ?? 0, 7)); r(); r();
  const v = !!o.v, tone = TONES[Math.floor(r() * TONES.length)] + (v ? "v" : "");
  const shade = (r() - .5) * .22, rot = o.rot ?? (r() - .5) * (v ? .9 : .6);
  const cx = x + w / 2, cy = y + h / 2;
  const nails = o.nails === false ? "" : (v ? [[cx, y + 5], [cx, y + h - 5]] : [[x + 5, cy], [x + w - 5, cy]])
    .map(([nx, ny]) => `<circle cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" r="1.5" fill="#0a0807"/><circle cx="${(nx - .4).toFixed(1)}" cy="${(ny - .4).toFixed(1)}" r=".6" fill="#a39a8c" opacity=".6"/>`).join("");
  const knot = r() < .3 ? (v ? `<ellipse cx="${cx}" cy="${y + 8 + r() * (h - 16)}" rx="${1.4 + r()}" ry="${3 + r() * 3}" fill="#0f0c0a" opacity=".7"/>`
                              : `<ellipse cx="${x + 8 + r() * (w - 16)}" cy="${cy}" rx="${3 + r() * 3}" ry="${1.4 + r()}" fill="#0f0c0a" opacity=".7"/>`) : "";
  return `<g transform="rotate(${rot.toFixed(2)} ${cx.toFixed(1)} ${cy.toFixed(1)})" filter="url(#kmui-ds)">
    <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="1.6" fill="url(#${tone})" stroke="#060504" stroke-width="1.2"/>
    <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="1.6" fill="${shade > 0 ? "#fff1dc" : "#000"}" opacity="${Math.abs(shade).toFixed(2)}"/>
    <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="1.6" fill="url(#kmui-board-shade${v ? "-v" : ""})"/>${knot}${nails}
  </g>`;
}
/* a block of wood (logo, macro bar…): stacked boards ~20px high, each ending at its own length */
function panel(x, y, w, h, o = {}) {
  const n = Math.max(1, Math.round(h / (o.rowH ?? 21))), bh = h / n, r = rng(seedOf(o.seed ?? 1, 3)), out = [];
  for (let i = 0; i < n; i++) {
    const l = x - r() * (o.jitL ?? 4), rr = x + w + r() * (o.jitR ?? 10);
    out.push(plank(l, y + i * bh, rr - l, bh + .6, { seed: (o.seed ?? 1) * 100 + i }));
  }
  return out.join("");
}
/* a run of boards along an edge, of random lengths */
function run(from, to, at, thick, v, seed, min = 70, max = 210) {
  const r = rng(seedOf(seed, 11)), out = [];
  let p = from, i = 0;
  while (p < to) {
    const len = min + r() * (max - min), t = thick + (r() - .5) * 2, off = (r() - .5) * 2;
    out.push(v ? plank(at + off, p, t, len + 1, { v: true, seed: seed * 1000 + i }) : plank(p, at + off, len + 1, t, { seed: seed * 1000 + i }));
    p += len; i++;
  }
  return out.join("");
}

/* the painted props (assets/grim-pirate/, made from CC0 museum images, see CREDITS.md) */
const ART = (f) => {
  const p = `modules/khitans-multiverse-ui/assets/grim-pirate/${f}`;
  return globalThis.foundry?.utils?.getRoute ? foundry.utils.getRoute(p) : `/${p}`;
};
const img = (f, x, y, w, h) => `<image href="${ART(f)}" x="${Math.round(x)}" y="${Math.round(y)}" width="${Math.round(w)}" height="${Math.round(h)}" preserveAspectRatio="none"/>`;

/* the title sign: one wide board nailed over the top edge, the title painted on it */
function titleSign(t, k) {
  const pad = 30 * k, x0 = t.left - pad, x1 = t.right + pad, w = x1 - x0;
  const y0 = Math.max(1, t.top - 6 * k), y1 = t.bottom + 7 * k, out = [];
  out.push(plank(x0, y0, w, y1 - y0, { rot: -.4, nails: false, seed: 31 }));
  for (const [nx, ny] of [[x0 + 7, (y0 + y1) / 2], [x1 - 7, (y0 + y1) / 2]]) out.push(`<circle cx="${nx}" cy="${ny}" r="${1.8 * k}" fill="#0a0807"/><circle cx="${nx - .5}" cy="${ny - .5}" r="${.7 * k}" fill="#a39a8c" opacity=".6"/>`);
  return out.join("");
}

function decor(g) {
  const k = g.compact ? .78 : 1, out = [];
  const { W, H, E } = g, T = E + 6;
  /* edges first, so the blocks lie on top of them */
  const ctlBottom = g.controlRows?.length ? g.controlRows.at(-1).bottom + 4 : (g.controls?.bottom ?? 0);
  out.push(run(-8, W + 8, -3, T, false, 1, 105, 285));                       // top
  out.push(run(-8, W + 8, H - T + 3, T, false, 2, 105, 285));                // bottom
  out.push(run(ctlBottom, H - T + 6, -3, T, true, 3, 48, 122));             // left, below the tools
  out.push(run(-4, H + 4, W - T + 3, T, true, 4, 62, 155));                  // right
  /* the scene tools: one board per row, each a little longer or shorter, always wide enough for two buttons
     side by side (Foundry shows the tools of a layer next to the layer buttons) */
  const rows = g.controlRows ?? [];
  if (rows.length) {
    const left = Math.min(...rows.map(r => r.left)), bw = rows[0].bottom - rows[0].top;
    const twoCols = Math.max(...rows.map(r => r.right), left + bw * 2 + 6);
    for (const [i, row] of rows.entries()) {
      const r = rng(seedOf(50 + i, 5)); r();
      /* alternate short and long (never a slope): short rows stick out 11–18px past the buttons, long ones 23–32px (never flush with a button) */
      const extra = i % 2 === 0 ? 11 + r() * 7 : 23 + r() * 9;
      out.push(plank(-6, row.top - 4, twoCols + 6 + extra, row.bottom - row.top + 8, { seed: 500 + i }));
    }
  }
  /* scene bar first, so it tucks in behind the logo's boards (drawn next, on top) instead of covering them;
     it starts under the logo block's right edge and runs to the scene and players buttons */
  if (g.nav) {
    const from = g.logo ? g.logo.right : g.nav.left - 6;
    out.push(panel(from, -2, g.nav.right - from + 16, g.nav.bottom + 9, { rowH: 26, jitL: 0, jitR: 17, seed: 23 }));
  }
  /* logo, and a short board under it */
  if (g.logo) {
    out.push(panel(g.logo.left - 9, -2, g.logo.width + 18, g.logo.bottom + 10, { rowH: 24, jitR: 11, seed: 21 }));
    out.push(plank(-6, g.logo.bottom + 6, g.logo.right + 22, 10 * k + 2, { seed: 22 }));
  }
  if (g.calbar && g.calbar.width) out.push(panel(g.calbar.left - 6, -2, g.calbar.width + 12, g.calbar.bottom + 6, { rowH: 22, jitL: 8, jitR: 2, seed: 24 }));
  if (g.hotbar) out.push(panel(g.hotbar.left - 10, g.hotbar.top - 9, g.hotbar.width + 20, g.hotbar.height + 30, { rowH: 22, jitL: 13, jitR: 16, seed: 25 }));
  if (g.title) out.push(titleSign(g.title, k));
  /* bottom-left: a skull in a tricorne, a rum bottle and a few coins. The picture is 378×352 at 2x; inside it the
     bottle's left side is at x 42 and its base at y 292: the bottle leans on the left boards, its base on the bottom boards */
  const sc = .5 * k, iw = 378 * sc, ih = 352 * sc;
  out.push(img("skull-and-rum.webp", (T - 3) - 42 * sc - 7 * k, (H - T + 2) - 292 * sc, iw, ih));
  return out.join("");
}

/* corners (drawn mirrored in both bottom corners): a few bent nails */
const ORNAMENT = `
  <path d="M40 5 l5 -1 l2 -4" fill="none" stroke="#3c4046" stroke-width="1.6" stroke-linecap="round"/>`;

const wood = (id, base, seed, dy) => `
    <pattern id="${id}" patternUnits="userSpaceOnUse" width="900" height="64" patternTransform="translate(${seed * 37} ${dy})"><rect width="900" height="64" fill="${base}"/><rect width="900" height="64" filter="url(#kmui-board-grain-${seed % 2})"/><rect width="900" height="1.6" fill="#fff0d8" opacity=".14"/></pattern>
    <pattern id="${id}v" href="#${id}" patternTransform="rotate(90) translate(${seed * 37} ${dy})"/>`;
const DEFS = `
    <filter id="kmui-fx" filterUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%"><feFlood flood-opacity="0"/></filter>
    <filter id="kmui-ds" x="-20%" y="-30%" width="140%" height="170%"><feDropShadow dx="1.5" dy="3" stdDeviation="2.2" flood-color="#000" flood-opacity=".75"/></filter>
    <filter id="kmui-board-grain-0" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.004 0.13" numOctaves="4" seed="23" stitchTiles="stitch"/>
      <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 2.3 -.95"/></filter>
    <filter id="kmui-board-grain-1" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.006 0.18" numOctaves="4" seed="41" stitchTiles="stitch"/>
      <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 2.3 -.95"/></filter>
    ${wood("kmui-wood-1", "#5e4a37", 1, 0)}${wood("kmui-wood-2", "#43352a", 2, 20)}${wood("kmui-wood-3", "#514030", 3, 9)}${wood("kmui-wood-4", "#382c23", 4, 33)}
    <linearGradient id="kmui-board-shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0d8" stop-opacity=".14"/><stop offset=".25" stop-color="#fff0d8" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity=".15"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient>
    <linearGradient id="kmui-board-shade-v" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff0d8" stop-opacity=".14"/><stop offset=".25" stop-color="#fff0d8" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity=".15"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient>
`;

export default {
  id: "grim-pirate",
  name: "KMUI.Theme.BlackFlag",
  css: "styles/themes/grim-pirate.css",
  scheme: "dark",
  ink: "#231b16", light: "#fbf7ec", paper: { r: 233, g: 225, b: 203, a: 1 },
  folder: [42, 34, 29], folderText: [239, 230, 207],
  frame: { defs: DEFS, ornament: ORNAMENT, decor, titleBoard: false, titlePadLeft: 30, titlePadTop: 6 }
};
