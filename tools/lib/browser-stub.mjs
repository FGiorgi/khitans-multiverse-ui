// In-browser stand-in for the bits of Foundry v14 the module touches, for the visual checks (tools/visual.mjs).
// Builds the stand-in interface, loads the module's real scripts, fires init → ready, then opens a "view".
import { foundryDOM, fakeActors, fakeUsers, OPTIONAL_MODULES, fakeTrackedAttributes } from "./standin-dom.mjs";

const MOD = "khitans-multiverse-ui";
const getP = (o, p) => String(p).split(".").reduce((x, k) => x?.[k], o);

export async function boot(q) {
  const isGM = q.get("player") !== "1", lang = q.get("lang") ?? "en", full = q.get("full") === "1";
  const systemId = q.get("system") ?? "test-system-alpha", view = q.get("view") ?? "main";
  const translations = await (await fetch(`/modules/${MOD}/lang/${lang}.json`)).json();

  const users = fakeUsers(isGM), actors = fakeActors(systemId);
  const { iface, extras } = foundryDOM({ full, actors, users, expanded: view === "scenes" });
  document.body.className = `vtt game system-${systemId} theme-dark`;
  document.body.innerHTML = `<div id="board"></div><div id="hud" class="themed theme-dark"></div><div id="interface" class="interface">${iface}</div>${extras}`;

  const hooks = {};
  const Hooks = {
    on: (n, f) => (hooks[n] ??= []).push({ f }), once: (n, f) => (hooks[n] ??= []).push({ f, once: true }), off() {},
    callAll(n, ...a) { for (const h of [...(hooks[n] ?? [])]) { if (h.once) hooks[n].splice(hooks[n].indexOf(h), 1); try { h.f(...a); } catch (e) { console.error(`hook ${n}`, e); } } return true; },
  };
  hooks.call = Hooks.callAll;
  const values = { "core.uiConfig": { colorScheme: { applications: "dark", interface: "dark" } } }, reg = {};
  if (q.get("logo")) values[`${MOD}.logo`] = q.get("logo");
  if (q.get("theme")) values[`${MOD}.theme`] = q.get("theme");
  const coll = (arr) => { const m = new Map(arr.map(x => [x.id, x])); m.contents = arr; return m; };
  class ApplicationV2 {
    static DEFAULT_OPTIONS = {};
    #state = 0;
    constructor(o = {}) { this.options = { ...this.constructor.DEFAULT_OPTIONS, ...o }; }
    get state() { return this.#state; }
    get element() { return this._el; }
    async render() {
      const o = this.options;
      if (!this._el) {
        const el = document.createElement(o.tag ?? "div");
        el.id = o.id; el.className = `application ${(o.classes ?? []).join(" ")}`;
        el.innerHTML = `<header class="window-header"><i class="window-icon ${o.window?.icon ?? ""}"></i><h1 class="window-title">${game.i18n.localize(o.window?.title ?? "")}</h1><button type="button" class="header-control icon fa-solid fa-xmark"></button></header><section class="window-content ${(o.window?.contentClasses ?? []).join(" ")}"></section>`;
        el.style.cssText = `left:${q.get("winx") ?? 420}px;top:120px;width:${o.position?.width ?? 400}px`;
        document.body.append(el); this._el = el;
        el.addEventListener("click", ev => { const a = ev.target.closest("[data-action]")?.dataset.action; const fn = o.actions?.[a]; if (fn) fn.call(this, ev); });
      }
      this._replaceHTML(await this._renderHTML(), this._el.querySelector(".window-content"));
      this.#state = 2; Hooks.callAll("renderApplicationV2", this, this._el); return this;
    }
  }
  const settings = {
    register(ns, k, c) { reg[`${ns}.${k}`] = c; if (!(`${ns}.${k}` in values)) values[`${ns}.${k}`] = c.default; },
    registerMenu() {}, get: (ns, k) => values[`${ns}.${k}`],
    async set(ns, k, v) { values[`${ns}.${k}`] = v; reg[`${ns}.${k}`]?.onChange?.(v); return v; },
    settings: { has: k => k in reg || k === "core.uiConfig" },
  };
  const modules = new Map([[MOD, { id: MOD, active: true, version: "dev" }]]);
  if (full) for (const m of OPTIONAL_MODULES) modules.set(m.id, { ...m, active: true });
  Object.assign(globalThis, {
    Hooks,
    game: {
      version: "14.371", ready: false, settings, modules, user: { ...users[0] }, users: coll(users), actors: coll(actors),
      i18n: { lang, has: k => typeof getP(translations, k) === "string", localize: k => getP(translations, k) ?? k,
        format: (k, d) => String(getP(translations, k) ?? k).replace(/\{(\w+)\}/g, (_, x) => d?.[x] ?? "") },
      world: { id: "w", title: "The Drowned Coast Campaign" }, system: { id: systemId, version: "1" },
    },
    foundry: {
      utils: { deepClone: o => structuredClone(o), getProperty: getP, saveDataToFile: () => {}, getRoute: (path) => `/${String(path).replace(/^\/+/, "")}` },
      documents: { TokenDocument: { getTrackedAttributes: fakeTrackedAttributes } },
      applications: { api: { ApplicationV2 }, sidebar: { Sidebar: { TABS: {} } } },
    },
    ui: { notifications: { info() {}, warn() {}, error() {} } },
  });

  await import(`/modules/${MOD}/scripts/main.js`);
  Hooks.callAll("init"); Hooks.callAll("setup"); game.ready = true; Hooks.callAll("ready");
  await new Promise(r => setTimeout(r, 100));
  /* like the real Party HUD: it sets its portrait size, aspect and roundness as variables on <html> */
  if (full) for (const [k, v] of Object.entries({ "--pmd-portrait-width": "70px", "--pmd-portrait-aspect": "1.5", "--pmd-portrait-border-radius": "20%" })) document.documentElement.style.setProperty(k, v);
  if (full) { Hooks.callAll("renderApplicationV2", {}, document.getElementById("party-monitor-dock")); Hooks.callAll("renderApplicationV2", {}, document.getElementById("simple-timekeeping")); }
  if (full && q.get("party")) await settings.set(MOD, "partyHud", JSON.parse(q.get("party")));
  const api = game.modules.get(MOD).api;
  const show = (tab) => { for (const s of document.querySelectorAll(".sidebar-tab")) s.classList.toggle("active", s.dataset.tab === tab);
    for (const b of document.querySelectorAll("#sidebar-tabs [data-tab]")) { const on = b.dataset.tab === tab; b.classList.toggle("active", on); b.setAttribute("aria-pressed", on); } };
  switch (view) {
    case "actors": show("actors"); break;
    case "scenes": break;
    case "players": document.getElementById("kmui-players-btn")?.click(); break;
    case "tabs": await api.tabs(); break;
    case "party-config": await api.party(); break;
    case "journal": openJournal(); break;
    case "sheets": openSheets(); break;
    case "journal-boxes": openJournal(true); break;
    case "journal-frame": await settings.set(MOD, "journalStyle", "frame"); openJournal(true); break;
    case "combat": document.getElementById("combat-dock").style.display = ""; document.body.classList.add("ctd-dock-visible"); break;
  }
  api.rebuild();
  await new Promise(r => setTimeout(r, 400));
  document.body.dataset.ready = "1";
}

function openJournal(boxes = false) {
  const el = document.createElement("div");
  el.className = "application sheet journal-entry"; el.id = "journal-standin";
  el.style.cssText = "left:380px;top:90px;width:820px;height:640px";
  el.innerHTML = `<header class="window-header"><i class="window-icon fa-solid fa-book-open"></i><h1 class="window-title">Ship's Log</h1><button type="button" class="header-control icon fa-solid fa-xmark"></button></header>
  <section class="window-content">
    <aside class="journal-sidebar"><search><input type="search" placeholder="Search"><button type="button" class="inline-control icon fa-solid fa-xmark"></button></search>
      <nav class="toc"><ol>
        <li class="page active"><div class="page-heading"><span class="page-index">1</span><span class="page-title">The Map</span></div></li>
        <li class="page"><div class="page-heading"><span class="page-index">2</span><span class="page-title">Crew Rumours</span></div><a class="heading-link">Below deck</a></li>
        <li class="page"><div class="page-heading"><span class="page-index">3</span><span class="page-title">Secrets</span></div></li>
      </ol></nav>
      <footer class="action-buttons flexrow"><button type="button" class="icon fa-solid fa-gear"></button><button type="button" class="create">Add Page</button></footer></aside>
    <section class="journal-entry-content"><header class="journal-header"><input class="title" value="Ship's Log"></header>
      <div class="journal-entry-pages"><article class="journal-entry-page text"><section class="journal-page-content">
        <h1>The Drowned Coast</h1><p>Salt-stained pages describe a coast where the tide never fully goes out. <a class="content-link"><i class="fa-solid fa-user"></i> Captain Vex</a> marked three anchorages.</p>
        <h2>Anchorages</h2><h3>Gull Rock</h3><p>Safe in fair weather, deadly in a storm. Roll <a class="inline-roll">1d20</a> for the reef.</p>
        <h4>Supplies</h4><table><thead><tr><th>Item</th><th>Cost</th></tr></thead><tbody><tr><td>Rope</td><td>2 s</td></tr><tr><td>Lantern oil</td><td>5 s</td></tr></tbody></table>
        <hr><blockquote>“The sea keeps what it takes.” — old sailor's saying</blockquote>
        <section class="secret"><p>Only the GM knows: the lighthouse keeper is a ghost.</p></section><a href="#">plain link</a>
        ${boxes ? `<table><tbody><tr><td style="color:#ffffff;background-color:#008044"><p><strong>NEARBY</strong></p><p class="MsoNormal"><a class="content-link"><i class="fa-solid fa-file-lines"></i>St. Martin</a>, ~5 mi S</p><p class="MsoNormal">The Dead Islands, ~80 mi NW, see <a href="#">Down Among the Dead</a>.</p></td></tr></tbody></table>
        <h2><span style="font-family:Georgia"><strong>Eel Island</strong></span></h2>
        <table><tbody><tr><td style="color:#ffffff;background-color:#000000"><p><span style="text-decoration:underline">THE EXPLORATION GAMEPLAY LOOP</span></p><p class="MsoNormal"><em>Tracking time, managing supplies and keeping night watch.</em></p><h3>A heading inside a dark box</h3></td></tr></tbody></table>
        <p class="MsoNormal" style="color:#008044"><strong>*WILDERNESS EXPLORATION</strong></p>
        <div class="standin-system-box"><h4>System-styled box</h4><p>A game system's own dark panel, styled in the system layer.</p></div>` : ""}
      </section></article></div></section>
  </section>`;
  document.body.append(el);
  /* scrolled to the end; again once fonts have loaded (they change the page height, which made the shot flaky) */
  if (boxes) { const c = el.querySelector(".journal-entry-content"), end = () => { c.scrollTop = 99999; }; end(); document.fonts.ready.then(end); setTimeout(end, 1200); }
  Hooks.callAll("renderApplicationV2", {}, el);   // as Foundry does when a journal opens
}

/* a game system's actor sheet and item sheet (the theme must not touch anything inside them: only the title bar)
   next to one of Foundry's own settings windows (themed as usual) */
function openSheets() {
  const forced = document.body.classList.contains("theme-dark") ? "dark" : "light";
  const body = (kind) => `<section class="window-content standin-system-sheet">
      <nav class="tabs"><a class="item active" data-tab="main">Main</a><a class="item" data-tab="gear">Gear</a></nav>
      <h2>${kind === "actor" ? "Captain Vex" : "Cutlass"}</h2><p>Some <strong>system</strong> text and a <a class="content-link">link</a>.</p>
      <div class="form-group"><label>Strength</label><input type="text" value="3"><select><option>Agile</option></select></div>
      <textarea>Notes</textarea><button type="button">Roll</button>
      <footer class="form-footer"><button type="submit" class="default">Save</button></footer></section>`;
  const mk = (id, kind, left) => {
    const el = document.createElement("div");
    el.className = `application sheet ${kind} themed theme-${forced}`; el.id = id;
    el.style.cssText = `left:${left}px;top:90px;width:380px;height:420px`;
    el.innerHTML = `<header class="window-header"><i class="window-icon fa-solid fa-user"></i><h1 class="window-title">${kind} sheet</h1><button type="button" class="header-control icon fa-solid fa-xmark"></button></header>${body(kind)}`;
    document.body.append(el);
    Hooks.callAll("renderApplicationV2", { document: { documentName: kind === "actor" ? "Actor" : "Item" } }, el);
  };
  mk("actor-standin", "actor", 330); mk("item-standin", "item", 730);
  const cfg = document.createElement("div");
  cfg.className = "application sheet scene-config"; cfg.id = "config-standin";
  cfg.style.cssText = "left:330px;top:530px;width:380px;height:200px";
  cfg.innerHTML = `<header class="window-header"><h1 class="window-title">Foundry settings window</h1></header><section class="window-content"><p>Foundry's own window stays themed.</p><footer class="form-footer"><button type="submit">Save</button></footer></section>`;
  document.body.append(cfg);
}
