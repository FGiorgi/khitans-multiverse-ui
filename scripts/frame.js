/* The frame, the top bar (logo, scene dropdown, players dropdown, title), the calendar bar and
   the rail the Carousel / Party HUD hang from. Purely visual: Foundry's own applications stay in charge. */
import { W, L, $, visible, setting, state, bus, htmlRoot } from "./util.js";
import { adoptPartyHud } from "./party.js";
import { theme } from "./themes/index.js";

/* ------------------------------------------------------------------ svg
   The frame's shape is built here from where things really are (shared by every theme);
   how it is painted (filter #kmui-fx) and the corner ornament come from the theme.
   Optional theme extra: frame.decor(geo), SVG rebuilt with the frame from where things are. */
function frameSVG() {
  const t = theme.current.frame;
  return `<svg id="kmui-frame" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>${t.defs}
    <g id="kmui-ornament">${t.ornament}</g>
    <g id="kmui-shape"></g>
  </defs>
  <use id="kmui-islands" href="#kmui-shape" filter="url(#kmui-fx)" fill="#fff"/>
  <g id="kmui-ornaments"></g>
  <g id="kmui-decor"></g>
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
  img.addEventListener("load", () => {
    /* the logo's own proportions: any size of picture is scaled into the logo space without stretching */
    const ratio = img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 1;
    $("#kmui-logo")?.style.setProperty("--kmui-logo-ratio", String(Math.round(ratio * 1000) / 1000));
    scheduleFrame(true);
  });
  img.addEventListener("error", () => { $("#kmui-logo").hidden = true; document.body.classList.add("kmui-no-logo"); scheduleFrame(true); });

  const btn = $("#kmui-players-btn", chrome);
  btn.addEventListener("click", (ev) => { ev.stopPropagation(); togglePlayers(); });
  document.addEventListener("pointerdown", (ev) => {
    if (!document.body.classList.contains("kmui-players-open")) return;
    if (ev.target.closest?.("#players, #kmui-players-btn, #context-menu")) return;
    togglePlayers(false);
  }, true);
  document.addEventListener("pointerdown", (ev) => {
    if (!document.body.classList.contains("kmui-cal-open")) return;
    if (ev.target.closest?.("#simple-timekeeping, #context-menu")) return;
    toggleCalendar(false);
  }, true);
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape") { togglePlayers(false); toggleCalendar(false); } });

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
  const compact = document.body.classList.contains("kmui-compact");
  const edge = compact ? 16 : 20;
  /* the scene button keeps about 2 cm from the logo (1.5 cm on small screens), whatever the logo's size */
  const gap = compact ? 57 : 76;
  root.setProperty("--kmui-nav-left", `${Math.round(logo ? logo.right + gap : edge)}px`);
  /* the tools column starts under the logo's real bottom edge */
  if (logo) root.setProperty("--kmui-logo-bottom", `${Math.round(logo.bottom)}px`);
  else root.removeProperty("--kmui-logo-bottom");
  /* the players button follows the scene button(s) */
  const nav = $("#scene-navigation");
  const parts = navRow(nav).filter(visible);
  const right = parts.length ? Math.max(...parts.map(c => c.getBoundingClientRect().right)) : (logo ? logo.right + gap : edge);
  root.setProperty("--kmui-players-left", `${Math.round(right + 8)}px`);
  const pb = $("#kmui-players-btn");
  placeTitle(Math.max(right, visible(pb) ? pb.getBoundingClientRect().right : 0));
}
/* the title: at the theme's height (frame.titleTop), and never under the scene / players bar.
   Its board reaches frame.titlePadLeft + 7px past the text; if the bar would reach the board, the title
   slides right just enough (the macro bar and the Party HUD follow it). */
function placeTitle(barRight) {
  const root = document.documentElement.style, title = $("#kmui-title");
  if (!title || title.hidden) return;
  const f = theme.current.frame, c = document.body.classList.contains("kmui-compact") ? .78 : 1;
  root.setProperty("--kmui-title-top", `${Math.round((f.titleTop ?? 7) * c)}px`);
  const cur = parseFloat(root.getPropertyValue("--kmui-title-shift")) || 0;
  const r = title.getBoundingClientRect(), natural = r.left - cur;
  const padL = (f.titlePadLeft ?? 0) * c + 7;
  const nav = navBar();
  const boardTop = r.top - (f.titlePadTop ?? 0) * c;
  const clear = nav && boardTop > nav.bottom + 2;
  const need = clear ? 0 : Math.max(0, Math.ceil(barRight + 14 - (natural - padL)));
  if (Math.abs(need - cur) > 1) root.setProperty("--kmui-title-shift", `${need}px`);
}
/* the scene button row: everything in #scene-navigation except the dropdown list (v14: #scene-navigation-inactive,
   Monk's Scene Navigation: .inactive-container), which floats under the button */
function navRow(nav) {
  return nav ? [...nav.children].filter(c => !c.matches(".inactive-container, #scene-navigation-inactive")) : [];
}
/* the whole top-left bar: scene button row + players button */
const navBar = () => unionRect([...navRow($("#scene-navigation")), $("#kmui-players-btn")].filter(Boolean));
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
/* scene controls row by row (buttons sharing a top edge), for themes that build the frame from boards */
function controlRows() {
  const rows = new Map();
  for (const b of document.querySelectorAll("#scene-controls button.ui-control")) {
    if (!visible(b)) continue;
    const r = b.getBoundingClientRect(), key = Math.round(r.top / 4);
    const cur = rows.get(key);
    rows.set(key, cur ? { left: Math.min(cur.left, r.left), top: Math.min(cur.top, r.top), right: Math.max(cur.right, r.right), bottom: Math.max(cur.bottom, r.bottom) } : { left: r.left, top: r.top, right: r.right, bottom: r.bottom });
  }
  return [...rows.values()].sort((a, b) => a.top - b.top);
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
  if (cal.matches("#simple-timekeeping")) addCalendarCog(cal);
  updateWeather(cal);
  if (!calWatch.has(cal)) {
    calWatch.add(cal);
    /* text only (not attributes), so setting our data attribute can't loop */
    new MutationObserver(() => W(() => updateWeather(cal))).observe(cal, { childList: true, characterData: true, subtree: true });
  }
}
/* the drawer opens only with our cog: a click on the plaque stays the calendar's own (pause / play time).
   A click anywhere outside the calendar closes it; clicks inside the drawer keep it open. */
function addCalendarCog(cal) {
  if (cal.querySelector(":scope > .kmui-cal-cog")) return;
  const cog = document.createElement("button");
  cog.type = "button";
  cog.className = "kmui-cal-cog";
  cog.innerHTML = `<i class="fa-solid fa-gear" inert></i>`;
  cog.dataset.tooltip = L("CalendarDrawer");
  cog.setAttribute("aria-label", L("CalendarDrawer"));
  cog.setAttribute("aria-expanded", String(document.body.classList.contains("kmui-cal-open")));
  cog.addEventListener("pointerdown", (ev) => ev.stopPropagation());
  cog.addEventListener("click", (ev) => { ev.preventDefault(); ev.stopPropagation(); toggleCalendar(); });
  cal.append(cog);
}
export function toggleCalendar(force) {
  const open = force ?? !document.body.classList.contains("kmui-cal-open");
  document.body.classList.toggle("kmui-cal-open", open);
  calendarEl()?.querySelector(":scope > .kmui-cal-cog")?.setAttribute("aria-expanded", String(open));
}
function updateWeather(cal) {
  const kind = weatherKind(cal.querySelector("#weather")?.textContent);
  if (cal.dataset.kmuiWeather !== kind) cal.dataset.kmuiWeather = kind;
}
Hooks.on("renderApplicationV2", (app, el) => {
  if (!state.on) return;
  if (!htmlRoot(el)?.matches?.("#simple-timekeeping, .simple-timekeeping")) return;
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
let frameTimer = null, lastKey = "", pmTries = 0, hbTries = 0;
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
  const logoR = unionRect([$("#kmui-logo")].filter(Boolean));
  topBox(logoR, 6);
  const nav = navBar();
  topBox(nav, 9);
  /* the bar runs from the logo to the scene button across the gap between them */
  if (logoR && nav) rects.push([logoR.right, 0, nav.left - logoR.right, nav.bottom + 9]);
  /* title */
  const title = $("#kmui-title");
  if (title && !title.hidden && theme.current.frame.titleBoard !== false) {
    /* a theme may ask for a longer title board on the left (frame.titlePadLeft, in px) */
    const tl = (theme.current.frame.titlePadLeft ?? 0) * (compact ? .78 : 1);
    const tr0 = unionRect([title]);
    if (tr0) rects.push([tr0.left - 7 - tl, 0, tr0.width + 14 + tl, tr0.bottom + 7]);
  }
  /* scene controls (both columns) */
  const cr = controlsRect(); if (cr) rects.push([0, 0, cr.right + 7, cr.bottom + 7]);
  /* calendar bar with the ribbons hanging from it, and the calendar itself */
  adoptCalendar();
  adoptPartyHud();
  topBox(unionRect([$("#kmui-calbar")]), 0);
  /* a thin wood rail under the title: the Carousel or the Party HUD hangs from it */
  const tr = title && !title.hidden ? title.getBoundingClientRect() : null;
  /* Party HUD: centre the cards (not its buttons) under the title */
  const pmDock = $("#party-monitor-dock"), pmCards = pmDock && $("#party-container", pmDock);
  if (pmCards && visible(pmCards)) {
    const r = pmCards.getBoundingClientRect();
    const want = tr ? tr.left + tr.width / 2 : Wd / 2;
    const cur = parseFloat(document.documentElement.style.getPropertyValue("--kmui-pm-shift")) || 0;
    const delta = Math.round(want - (r.left + r.width / 2));
    if (Math.abs(delta) > 1 && pmTries < 4) { pmTries++; document.documentElement.style.setProperty("--kmui-pm-shift", `${cur + delta}px`); scheduleFrame(true); return; }
    if (Math.abs(delta) <= 1) pmTries = 0;
  }
  /* Party HUD kept in combat: it sits under the Carousel instead of under the rail */
  const cdock = $("#combat-dock"), both = document.body.classList.contains("ctd-dock-visible") && document.body.classList.contains("kmui-pm-keep-in-combat");
  if (both && cdock && visible(cdock)) document.documentElement.style.setProperty("--kmui-pm-top", `${Math.round(cdock.getBoundingClientRect().bottom + 10)}px`);
  else document.documentElement.style.removeProperty("--kmui-pm-top");
  /* the rail spans the portraits only (the Carousel's buttons sit just outside it) */
  const hanging = [document.body.classList.contains("kmui-ctd-docked") ? unionRect([...document.querySelectorAll("#combat-dock .combatant-portrait")]) : null,
    both ? null : unionRect(pmCards ? [pmCards] : [])].find(Boolean);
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
  /* macro bar: centred on the same line as the title (Foundry centres it in the room between the
     scene controls and the sidebar, which is off-centre), without running into either of them */
  const hbEl = $("#hotbar");
  if (hbEl && visible(hbEl)) {
    const r = hbEl.getBoundingClientRect();
    const cur = parseFloat(document.documentElement.style.getPropertyValue("--kmui-hb-shift")) || 0;
    const axis = tr ? tr.left + tr.width / 2 : Wd / 2;
    const sb = $("#sidebar")?.getBoundingClientRect();
    const minL = (cr ? cr.right : E) + 24, maxR = (sb && sb.width ? sb.left : Wd - E) - 24;
    let delta = Math.round(axis - (r.left + r.width / 2));
    delta = Math.min(delta, Math.round(maxR - r.right)); delta = Math.max(delta, Math.round(minL - r.left));
    if (Math.abs(delta) > 1 && hbTries < 4) { hbTries++; document.documentElement.style.setProperty("--kmui-hb-shift", `${cur + delta}px`); scheduleFrame(true); return; }
    if (Math.abs(delta) <= 1) hbTries = 0;
  }
  const hb = unionRect([$("#hotbar")].filter(Boolean));
  box(hb, 8);
  if (hb) document.documentElement.style.setProperty("--kmui-hotbar-space", `${Math.round(Ht - hb.top + 18)}px`);

  const key = `${Wd}x${Ht}|` + rects.map(r => r.map(Math.round).join(",")).join(";");
  if (key === lastKey) return;
  lastKey = key;
  svg.setAttribute("viewBox", `0 0 ${Wd} ${Ht}`);
  svg.setAttribute("width", Wd); svg.setAttribute("height", Ht);
  $("#kmui-shape", svg).innerHTML = rects.map(([x, y, w, h]) =>
    `<rect x="${Math.round(x)}" y="${Math.round(y)}" width="${Math.max(0, Math.round(w))}" height="${Math.max(0, Math.round(h))}" rx="9"/>`).join("");
  const s = compact ? 72 : 92;
  $("#kmui-ornaments", svg).innerHTML =
    `<g transform="translate(-3 ${Ht + 3}) scale(${s / 92} ${-s / 92})"><use href="#kmui-ornament"/></g>` +
    `<g transform="translate(${Wd + 3} ${Ht + 3}) scale(${-s / 92} ${-s / 92})"><use href="#kmui-ornament"/></g>`;
  const decor = theme.current.frame.decor;
  if (decor) {
    const geo = { W: Wd, H: Ht, compact, E, rects,
      logo: unionRect([$("#kmui-logo")].filter(Boolean)), title: title && !title.hidden ? unionRect([title]) : null,
      nav,
      controls: cr, calbar: unionRect([$("#kmui-calbar")]), hotbar: hb, sidebar: unionRect([$("#sidebar-tabs")].filter(Boolean)),
      controlRows: controlRows() };
    try { $("#kmui-decor", svg).innerHTML = decor(geo); } catch (e) { console.warn("khitans-multiverse-ui | frame decor", e); }
  }
}

/* ------------------------------------------------------------------ watchers */
export function watch() {
  const ro = new ResizeObserver(() => scheduleFrame());
  const observed = new WeakSet();
  const observe = (el) => { if (el && !observed.has(el)) { ro.observe(el); observed.add(el); } };
  const observeAll = () => {
    for (const sel of ["#scene-navigation", "#scene-controls", "#hotbar", "#sidebar", "#sidebar-tabs", "#kmui-title", "#kmui-logo", "#kmui-players-btn", "#kmui-calbar", "#combat-dock", "#party-monitor-dock"]) observe($(sel));
    observe(calendarEl());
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
    "changeSidebarTab", "renderPlayers", "canvasReady", "renderCombatTracker",
    "createCombat", "deleteCombat", "updateCombat", "combatStart"]) {
    Hooks.on(h, () => { if (!state.on) return; observeAll(); scheduleFrame(); });
  }
  for (const h of ["userConnected", "updateUser", "renderPlayers"]) Hooks.on(h, () => { if (state.on) W(renderPlayersButton); });
}

