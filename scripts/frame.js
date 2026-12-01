/* The wood frame, the top bar (logo, scene dropdown, players dropdown, title), the calendar bar and
   the rail the Carousel / Party HUD hang from. Purely visual: Foundry's own applications stay in charge. */
import { W, L, $, visible, setting, state, bus } from "./util.js";
import { adoptPartyHud } from "./party.js";

/* ------------------------------------------------------------------ svg */
const ORNAMENT = `
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <g stroke="#1a0d06" stroke-width="8" opacity=".8">
      <path d="M8 88 V30 Q8 8 30 8 H88"/><path d="M50 18 C32 14 18 24 21 40 C23 51 37 51 39 41 C40 33 33 30 29 35"/>
      <path d="M30 8 C46 -1 60 18 80 9"/><path d="M8 30 C-1 46 18 60 9 80"/>
    </g>
    <g stroke="url(#kmui-gold)">
      <path d="M8 88 V30 Q8 8 30 8 H88" stroke-width="4.5"/><path d="M50 18 C32 14 18 24 21 40 C23 51 37 51 39 41 C40 33 33 30 29 35" stroke-width="3.5"/>
      <path d="M30 8 C46 -1 60 18 80 9" stroke-width="3"/><path d="M8 30 C-1 46 18 60 9 80" stroke-width="3"/>
    </g>
    <g fill="url(#kmui-gold)" stroke="#1a0d06" stroke-width="1.2">
      <path d="M58 6 q7 -7 13 -2 q-6 7 -13 2z"/><path d="M6 58 q-7 7 -2 13 q7 -6 2 -13z"/><circle cx="8" cy="8" r="6"/>
    </g>
    <circle cx="8" cy="8" r="2.6" fill="#41f9f1"/>
  </g>`;

function frameSVG() {
  return `<svg id="kmui-frame" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <filter id="kmui-fx" filterUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceAlpha" stdDeviation="6" result="blur"/>
      <feColorMatrix in="blur" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 24 -11" result="shape"/>
      <feFlood flood-color="#7a4e2d" result="base"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.0032 0.15" numOctaves="3" seed="9" result="noise"/>
      <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0.22  0 0 0 0 0.12  0 0 0 0 0.05  0 0 0 1.5 -0.55" result="grain"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.012 0.35" numOctaves="2" seed="3" result="noise2"/>
      <feColorMatrix in="noise2" type="matrix" values="0 0 0 0 1  0 0 0 0 0.9  0 0 0 0 0.75  0 0 0 0.9 -0.5" result="sheen"/>
      <feMerge result="woodfull"><feMergeNode in="base"/><feMergeNode in="grain"/><feMergeNode in="sheen"/></feMerge>
      <feComposite in="woodfull" in2="shape" operator="in" result="wood"/>
      <feGaussianBlur in="shape" stdDeviation="4" result="sb"/>
      <feComposite in="shape" in2="sb" operator="arithmetic" k2="1" k3="-1" result="rim"/>
      <feColorMatrix in="rim" type="matrix" values="0 0 0 0 0.1  0 0 0 0 0.05  0 0 0 0 0.02  0 0 0 1.3 0" result="rimShade"/>
      <feMorphology in="shape" operator="dilate" radius="2.5" result="d1"/>
      <feComposite in="d1" in2="shape" operator="out" result="ring"/>
      <feFlood flood-color="#d0a24d"/><feComposite in2="ring" operator="in" result="goldFlat"/>
      <feFlood flood-color="#f8e2a2" flood-opacity=".55"/><feComposite in2="ring" operator="in" result="goldHi"/>
      <feOffset in="goldHi" dy="-1" result="goldHiOff"/><feComposite in="goldHiOff" in2="ring" operator="in" result="goldHiIn"/>
      <feMorphology in="shape" operator="dilate" radius="3.7" result="d2"/>
      <feComposite in="d2" in2="d1" operator="out" result="ring2"/>
      <feFlood flood-color="#1a0d06" flood-opacity=".85"/><feComposite in2="ring2" operator="in" result="dark"/>
      <feGaussianBlur in="d2" stdDeviation="5" result="sh"/><feOffset in="sh" dy="2" result="sh2"/>
      <feColorMatrix in="sh2" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 0" result="shadow"/>
      <feMerge><feMergeNode in="shadow"/><feMergeNode in="dark"/><feMergeNode in="wood"/><feMergeNode in="rimShade"/><feMergeNode in="goldFlat"/><feMergeNode in="goldHiIn"/></feMerge>
    </filter>
    <linearGradient id="kmui-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f8e2a2"/><stop offset=".45" stop-color="#d0a24d"/><stop offset="1" stop-color="#85601f"/></linearGradient>
    <g id="kmui-ornament">${ORNAMENT}</g>
  </defs>
  <g id="kmui-islands" filter="url(#kmui-fx)" fill="#fff"></g>
  <g id="kmui-ornaments"></g>
</svg>`;
}

/* ------------------------------------------------------------------ chrome */
export function buildChrome() {
  const iface = document.getElementById("interface");
  if (!iface || $("#kmui-frame-layer")) return;
  /* frame: its own layer just under the interface and above the canvas.
     #interface has no stacking layer of its own in Foundry, so we read the
     z-index of its sections and sit one step below the lowest. */
  const frame = document.createElement("div");
  frame.id = "kmui-frame-layer";
  frame.innerHTML = frameSVG();
  const zOf = el => parseInt(getComputedStyle(el).zIndex);
  const own = zOf(iface);
  const kids = [...iface.children].map(zOf).filter(Number.isFinite);
  let z;
  if (Number.isFinite(own)) z = own - 1;
  else if (kids.length) z = Math.min(...kids) - 1;
  else {
    /* sections without a layer: give them one just above the frame */
    z = 1;
    for (const sec of iface.children) {
      if (getComputedStyle(sec).position === "static") sec.style.position = "relative";
      sec.style.zIndex = "2";
    }
  }
  frame.style.zIndex = String(Math.max(1, z));
  iface.before(frame);

  const chrome = document.createElement("div");
  chrome.id = "kmui-chrome";
  chrome.innerHTML = `
    <div id="kmui-logo" hidden><img alt="" draggable="false"></div>
    <div id="kmui-title"><span class="kmui-title-text"></span></div>
    <button type="button" id="kmui-players-btn" class="kmui-ddbtn" aria-haspopup="true" aria-expanded="false">
      <i class="fa-solid fa-users" inert></i><span class="kmui-count"></span><span class="kmui-dots"></span><i class="fa-solid fa-chevron-down kmui-caret" inert></i>
    </button>
    <div id="kmui-calbar"></div>
    <div id="kmui-rail" hidden></div>`;
  frame.append(chrome);   /* same layer as the frame, painted on top of the wood */
  const img = $("#kmui-logo img", chrome);
  img.addEventListener("load", () => scheduleFrame(true));
  img.addEventListener("error", () => { $("#kmui-logo").hidden = true; document.body.classList.add("kmui-no-logo"); scheduleFrame(true); });

  const btn = $("#kmui-players-btn", chrome);
  btn.addEventListener("click", (ev) => { ev.stopPropagation(); togglePlayers(); });
  document.addEventListener("pointerdown", (ev) => {
    if (!document.body.classList.contains("kmui-players-open")) return;
    if (ev.target.closest?.("#players, #kmui-players-btn, #context-menu")) return;
    togglePlayers(false);
  }, true);
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape") togglePlayers(false); });

  renderLogo();
  renderTitle();
  W(sceneTooltips);
  renderPlayersButton();
}

/* logo: an image path from the world setting; empty = no logo (the scene button moves left) */
export function renderLogo() {
  const box = $("#kmui-logo"), img = $("#kmui-logo img");
  if (!box || !img) return;
  const src = String(setting("logo") ?? "").trim();
  box.hidden = !src;
  document.body.classList.toggle("kmui-no-logo", !src);
  if (src && img.getAttribute("src") !== src) img.src = src;
  if (!src) img.removeAttribute("src");
  img.alt = String(game.world?.title ?? "");
  scheduleFrame(true);
}

export function renderTitle() {
  const el = $("#kmui-title .kmui-title-text"); if (!el) return;
  const t = String(setting("title") || game.world?.title || "").trim();
  el.textContent = t;
  $("#kmui-title").hidden = !t;
  scheduleFrame();
}

function togglePlayers(force) {
  const open = force ?? !document.body.classList.contains("kmui-players-open");
  document.body.classList.toggle("kmui-players-open", open);
  $("#kmui-players-btn")?.setAttribute("aria-expanded", String(open));
  if (open) placePlayers();
}

export function renderPlayersButton() {
  const btn = $("#kmui-players-btn"); if (!btn) return;
  const users = game.users?.contents ?? [];
  const on = users.filter(u => u.active);
  $(".kmui-count", btn).textContent = String(on.length);
  const dots = $(".kmui-dots", btn);
  dots.replaceChildren(...on.slice(0, 6).map(u => {
    const d = document.createElement("span"); d.className = "kmui-dot";
    d.style.setProperty("--c", u.color?.css ?? String(u.color ?? "#41f9f1"));
    return d;
  }));
  btn.dataset.tooltip = L("PlayersOnline", { n: on.length, total: users.length });
  btn.setAttribute("aria-label", `${L("Players")}: ${btn.dataset.tooltip}`);
  scheduleFrame();
}

/* ------------------------------------------------------------------ layout helpers */
function placeTopLeft() {
  const root = document.documentElement.style;
  const logoEl = $("#kmui-logo");
  const logo = visible(logoEl) ? logoEl.getBoundingClientRect() : null;
  const edge = document.body.classList.contains("kmui-compact") ? 16 : 20;
  root.setProperty("--kmui-nav-left", `${Math.round(logo ? logo.right + 10 : edge)}px`);
  root.setProperty("--kmui-logo-bottom", `${Math.round(logo?.bottom ?? 0)}px`);
  /* the players button follows the scene button(s) */
  const nav = $("#scene-navigation");
  const parts = navRow(nav).filter(visible);
  const right = parts.length ? Math.max(...parts.map(c => c.getBoundingClientRect().right)) : (logo ? logo.right + 10 : edge);
  root.setProperty("--kmui-players-left", `${Math.round(right + 8)}px`);
}
/* the scene button row: everything in #scene-navigation except the dropdown list (v14: #scene-navigation-inactive,
   Monk's Scene Navigation: .inactive-container), which floats under the button */
function navRow(nav) {
  return nav ? [...nav.children].filter(c => !c.matches(".inactive-container, #scene-navigation-inactive")) : [];
}
function placePlayers() {
  const b = $("#kmui-players-btn")?.getBoundingClientRect();
  if (b) document.documentElement.style.setProperty("--kmui-players-menu-left", `${Math.round(b.left)}px`);
}
function unionRect(els) {
  const rs = els.filter(visible).map(e => e.getBoundingClientRect());
  if (!rs.length) return null;
  const l = Math.min(...rs.map(r => r.left)), t = Math.min(...rs.map(r => r.top));
  const r = Math.max(...rs.map(r => r.right)), b = Math.max(...rs.map(r => r.bottom));
  return { left: l, top: t, right: r, bottom: b, width: r - l, height: b - t };
}
/* scene controls: the real height of the buttons, not the stretched column */
function controlsRect() {
  return unionRect([...document.querySelectorAll("#scene-controls li, #scene-controls button.ui-control")].filter(visible));
}
export function calendarEl() {
  const sel = String(setting("calendar") ?? "").trim();
  if (!sel) return null;
  try { return [...document.querySelectorAll(sel)].find(el => !el.closest("#kmui-chrome") && !el.parentElement?.closest(sel)) ?? null; } catch (e) { return null; }
}

/* ------------------------------------------------------------------ calendar
   Simple Timekeeping docks in Foundry's top-centre strip (#ui-top), where the Carousel Combat Tracker
   hides it ("hide conflicting UIs") and where our title sits. We move its element into #interface and
   the CSS pins it in the top-right calendar bar: a plaque (time + date + weather symbol) that opens into
   a parchment drawer on hover. Any other calendar named in the setting is just pinned there. */
const WEATHER = [
  [/storm|thunder|lightning|temporal|tempest|fulmin|uragan/i, "storm"],
  [/snow|blizzard|sleet|hail|neve|nevic|bufera|grandin|nevischio/i, "snow"],
  [/rain|drizzle|shower|pioggi|piove|piovos|acquazzon/i, "rain"],
  [/fog|mist|haze|smog|nebbi|foschi/i, "fog"],
  [/wind|gale|breez|gust|vent|brezz/i, "wind"],
  [/overcast|cloud|grey|gray|nuvol|copert|grigio/i, "cloud"],
  [/clear|sun|fair|hot|dry|sereno|sole|solegg|caldo|limpid/i, "sun"]
];
const weatherKind = (text) => (WEATHER.find(([re]) => re.test(String(text ?? "").trim())) ?? [null, "mixed"])[1];
const calWatch = new WeakSet();
export function adoptCalendar() {
  if (!state.on) return;
  const cal = calendarEl(), iface = $("#interface");
  document.body.classList.toggle("kmui-has-calendar", !!cal);
  if (!cal || !iface) return;
  cal.classList.add("kmui-cal");
  if (cal.parentElement !== iface) iface.append(cal);
  updateWeather(cal);
  if (!calWatch.has(cal)) {
    calWatch.add(cal);
    /* text only (not attributes), so setting our data attribute can't loop */
    new MutationObserver(() => W(() => updateWeather(cal))).observe(cal, { childList: true, characterData: true, subtree: true });
  }
}
function updateWeather(cal) {
  const kind = weatherKind(cal.querySelector("#weather")?.textContent);
  if (cal.dataset.kmuiWeather !== kind) cal.dataset.kmuiWeather = kind;
}
Hooks.on("renderApplicationV2", (app, el) => {
  if (!state.on) return;
  const root = el instanceof HTMLElement ? el : el?.[0];
  if (!root?.matches?.("#simple-timekeeping, .simple-timekeeping")) return;
  requestAnimationFrame(() => W(adoptCalendar));
});

/* ------------------------------------------------------------------ scene names
   Long names end in "…" in the top bar and the dropdown: give every scene its full name as a tooltip. */
export function sceneTooltips() {
  for (const li of document.querySelectorAll("#scene-navigation li.scene")) {
    const name = (li.querySelector(".scene-name, .ellipsis")?.textContent ?? "").trim();
    if (name && !li.dataset.tooltip) li.dataset.tooltip = name;
  }
}
Hooks.on("renderSceneNavigation", () => { if (state.on) requestAnimationFrame(() => W(sceneTooltips)); });

/* ------------------------------------------------------------------ the frame */
let frameTimer = null, lastKey = "", pmTries = 0;
export function scheduleFrame(force = false) {
  if (!state.on) return;
  if (force) lastKey = "";
  clearTimeout(frameTimer);
  frameTimer = setTimeout(() => requestAnimationFrame(() => W(buildFrame)), 60);
}
bus.scheduleFrame = scheduleFrame;

function buildFrame() {
  const svg = $("#kmui-frame"); if (!svg) return;
  placeTopLeft();
  const Wd = innerWidth, Ht = innerHeight;
  const compact = document.body.classList.contains("kmui-compact");
  const E = compact ? 8 : 11;
  const rects = [[0, 0, Wd, E + 2], [0, Ht - E, Wd, E], [0, 0, E, Ht], [Wd - E, 0, E, Ht]];
  const topBox = (r, p) => r && rects.push([r.left - p, 0, r.width + 2 * p, r.bottom + p]);
  const box = (r, p) => r && rects.push([r.left - p, r.top - p, r.width + 2 * p, r.height + 2 * p]);

  /* top-left: the logo has its own block; the scene and players buttons sit on a thin bar the height of a
     button, joined to it. The open scene list is a floating panel, never part of the frame. */
  topBox(unionRect([$("#kmui-logo")].filter(Boolean)), 6);
  topBox(unionRect([...navRow($("#scene-navigation")), $("#kmui-players-btn")].filter(Boolean)), 9);
  /* title */
  const title = $("#kmui-title"); if (title && !title.hidden) topBox(unionRect([title]), 7);
  /* scene controls (both columns) */
  const cr = controlsRect(); if (cr) rects.push([0, 0, cr.right + 7, cr.bottom + 7]);
  /* calendar bar with the ribbons hanging from it, and the calendar itself */
  adoptCalendar();
  adoptPartyHud();
  topBox(unionRect([$("#kmui-calbar")]), 0);
  /* a thin wood rail under the title: the Carousel or the Party HUD hangs from it */
  const tr = title && !title.hidden ? title.getBoundingClientRect() : null;
  /* Party HUD: centre the cards (not its buttons) under the title */
  const pmDock = $("#party-monitor-dock.kmui-top"), pmCards = pmDock && $("#party-container", pmDock);
  if (pmCards && visible(pmCards)) {
    const r = pmCards.getBoundingClientRect();
    const want = tr ? tr.left + tr.width / 2 : Wd / 2;
    const cur = parseFloat(pmDock.style.getPropertyValue("--kmui-pm-shift")) || 0;
    const delta = Math.round(want - (r.left + r.width / 2));
    if (Math.abs(delta) > 1 && pmTries < 4) { pmTries++; pmDock.style.setProperty("--kmui-pm-shift", `${cur + delta}px`); scheduleFrame(true); return; }
    if (Math.abs(delta) <= 1) pmTries = 0;
  }
  /* the rail spans the portraits only (the Carousel's buttons sit just outside it) */
  const hanging = [unionRect([...document.querySelectorAll("#combat-dock .combatant-portrait")]), unionRect(pmCards ? [pmCards] : [])].find(Boolean);
  document.body.classList.toggle("kmui-has-rail", !!hanging);
  const rail = $("#kmui-rail");
  if (rail) {
    rail.hidden = !hanging;
    if (hanging) {
      const th = compact ? 8 : 9;
      const y = tr ? Math.round(tr.bottom + 7) - 2 : (compact ? 42 : 50);
      const w = Math.max(80, Math.round(hanging.width + 16));
      rail.style.cssText = `left:${Math.round(hanging.left + hanging.width / 2 - w / 2)}px;top:${y}px;width:${w}px;height:${th}px`;
      document.documentElement.style.setProperty("--kmui-rail-bottom", `${y + th + 10}px`);
    }
  }
  /* macro bar */
  const hb = unionRect([$("#hotbar")].filter(Boolean));
  box(hb, 8);
  if (hb) document.documentElement.style.setProperty("--kmui-hotbar-space", `${Math.round(Ht - hb.top + 18)}px`);

  const key = `${Wd}x${Ht}|` + rects.map(r => r.map(Math.round).join(",")).join(";");
  if (key === lastKey) return;
  lastKey = key;
  svg.setAttribute("viewBox", `0 0 ${Wd} ${Ht}`);
  svg.setAttribute("width", Wd); svg.setAttribute("height", Ht);
  $("#kmui-islands", svg).innerHTML = rects.map(([x, y, w, h]) =>
    `<rect x="${Math.round(x)}" y="${Math.round(y)}" width="${Math.max(0, Math.round(w))}" height="${Math.max(0, Math.round(h))}" rx="9"/>`).join("");
  const s = compact ? 72 : 92;
  $("#kmui-ornaments", svg).innerHTML =
    `<g transform="translate(-3 ${Ht + 3}) scale(${s / 92} ${-s / 92})"><use href="#kmui-ornament"/></g>` +
    `<g transform="translate(${Wd + 3} ${Ht + 3}) scale(${-s / 92} ${-s / 92})"><use href="#kmui-ornament"/></g>`;
}

/* ------------------------------------------------------------------ watchers */
export function watch() {
  const ro = new ResizeObserver(() => scheduleFrame());
  const observeAll = () => {
    for (const sel of ["#scene-navigation", "#scene-controls", "#hotbar", "#sidebar", "#sidebar-tabs", "#kmui-title", "#kmui-logo", "#kmui-players-btn", "#kmui-calbar", "#combat-dock", "#party-monitor-dock"]) {
      const el = $(sel); if (el && !el.dataset.kmuiObserved) { ro.observe(el); el.dataset.kmuiObserved = "1"; }
    }
    const cal = calendarEl(); if (cal && !cal.dataset.kmuiObserved) { ro.observe(cal); cal.dataset.kmuiObserved = "1"; }
  };
  observeAll();
  /* class changes on these (expanded, collapsed, active tool) move things around */
  const mo = new MutationObserver(() => { observeAll(); scheduleFrame(); });
  for (const sel of ["#scene-navigation", "#scene-controls", "#sidebar", "#ui-top", "#combat-dock"]) {
    const el = $(sel); if (el) mo.observe(el, { attributes: true, attributeFilter: ["class", "hidden"], childList: true });
  }
  /* the Carousel shows/hides itself with a class on <body> */
  let dockShown = document.body.classList.contains("ctd-dock-visible");
  new MutationObserver(() => {
    const now = document.body.classList.contains("ctd-dock-visible");
    if (now !== dockShown) { dockShown = now; scheduleFrame(); }
  }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  for (const h of ["renderSceneNavigation", "renderSceneControls", "renderHotbar", "renderSidebar", "collapseSidebar",
    "changeSidebarTab", "renderPlayers", "renderPlayerList", "canvasReady", "renderCombatTracker",
    "createCombat", "deleteCombat", "updateCombat", "combatStart"]) {
    Hooks.on(h, () => { if (!state.on) return; observeAll(); scheduleFrame(); });
  }
  for (const h of ["userConnected", "updateUser", "renderPlayers", "renderPlayerList"]) Hooks.on(h, () => { if (state.on) W(renderPlayersButton); });
}

