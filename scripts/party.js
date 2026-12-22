/* Party HUD (Party Monitor Dock), only when that module is active.
   Its dock is moved into #interface and laid out as a row of see-through cards hanging from the
   wood rail under the title. Under each portrait: up to 2 bars and 2 badges.
   What they show comes ONLY from the "Party HUD bars and badges" setting (paths relative to the
   actor's data). Bars left empty fall back to the actor's own token bars 1 and 2, which every
   system defines for itself. Nothing here knows any game system. */
import { MOD, W, L, $, esc, setting, state, bus, AppV2, htmlRoot, contrast } from "./util.js";

/* ------------------------------------------------------------------ the setting */
const BAR = (color) => ({ path: "", max: "", label: "", color });
const BADGE = (color, icon) => ({ path: "", label: "", color, icon });
export const PARTY_DEFAULT = {
  bars: [BAR("#c8384b"), BAR("#11968e")],
  badges: [BADGE("#5d636d", "fa-solid fa-shield-halved"), BADGE("#c9921d", "fa-solid fa-star")]
};
const PATH_OK = /^[\w$-]+(\.[\w$-]+)*$/;
const cleanPath = (p) => { const s = String(p ?? "").trim().replace(/^system\./, ""); return PATH_OK.test(s) ? s : ""; };
const cleanColor = (c, d) => /^#[0-9a-f]{6}$/i.test(String(c ?? "").trim()) ? String(c).trim() : d;
const cleanIcon = (i, d) => { const s = String(i ?? "").trim(); return /^[\w -]+$/.test(s) && s ? s : d; };
export function partyConfig() {
  const raw = setting("partyHud") ?? {};
  const out = foundry.utils.deepClone(PARTY_DEFAULT);
  out.bars.forEach((b, i) => { const r = raw.bars?.[i] ?? {};
    b.path = cleanPath(r.path); b.max = cleanPath(r.max); b.label = String(r.label ?? "").slice(0, 40); b.color = cleanColor(r.color, b.color); });
  out.badges.forEach((b, i) => { const r = raw.badges?.[i] ?? {};
    b.path = cleanPath(r.path); b.label = String(r.label ?? "").slice(0, 40); b.color = cleanColor(r.color, b.color); b.icon = cleanIcon(r.icon, b.icon); });
  return out;
}

/* ------------------------------------------------------------------ reading values (settings-driven only) */
const num = v => { const n = Number(v); return v !== null && v !== "" && Number.isFinite(n) ? n : null; };
const dataOf = (actor) => actor?.system ?? {};   // the system's own data object; paths come from the settings
const read = (actor, path) => path ? foundry.utils.getProperty(dataOf(actor), path) : undefined;
/* a path may point at a number, or at an object with value/max (the usual resource shape) */
function readBar(actor, path, maxPath) {
  const v = read(actor, path);
  if (v && typeof v === "object") return { value: num(v.value), max: num(maxPath ? read(actor, maxPath) : v.max) };
  return { value: num(v), max: num(maxPath ? read(actor, maxPath) : null) };
}
/* fallback: the token bar attribute the actor's own prototype token uses (set per system / per actor) */
function tokenBar(actor, n) {
  const attr = cleanPath(actor?.prototypeToken?.[`bar${n}`]?.attribute);
  if (!attr) return null;
  const r = readBar(actor, attr, "");
  if (r.value === null) return null;
  const key = attr.split(".").filter(k => !/^(value|current)$/i.test(k)).pop() ?? attr;
  return { ...r, label: key.charAt(0).toUpperCase() + key.slice(1) };
}
/* dark or white text on a badge, whichever reads better on its colour */
const inkFor = (hex) => {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  return contrast(c, [0, 0, 0]) > contrast(c, [255, 255, 255]) ? "#2b2118" : "#ffffff";
};

/* ------------------------------------------------------------------ the dock */
/* The Party HUD redraws itself (e.g. when sidebar buttons are clicked), sometimes putting a fresh dock back
   in its own corner. A page-wide watcher reacts in the same instant, before the browser paints, so the HUD
   never shows in its old place and its cards are dressed before they are seen. */
let pmObserver = null;
export function adoptPartyHud() {
  if (!state.on) return;
  const dock = $("#party-monitor-dock"), iface = $("#interface");
  if (!dock || !iface) return;
  if (dock.parentElement !== iface) iface.append(dock);
  decoratePartyHud(dock);
  watchPartyHud();
}
function watchPartyHud() {
  if (pmObserver) return;
  pmObserver = new MutationObserver((records) => {
    if (!state.on) return;
    const dock = document.getElementById("party-monitor-dock");
    if (!dock) return;
    const moved = dock.parentElement !== $("#interface");
    if (!moved && !records.some(r => dock.contains(r.target))) return;
    W(() => adoptPartyHud());
    pmObserver.takeRecords(); /* our own changes to the cards need no second pass */
    if (moved) bus.scheduleFrame?.();
  });
  pmObserver.observe(document.body, { childList: true, subtree: true });
}
/* its size buttons: − goes left of the cards, + goes right (by what the button says it does) */
function placePartyButtons(dock) {
  const seen = new Set();
  for (const el of dock.querySelectorAll("button, a, [data-action], i[class*='fa-']")) {
    if (el.closest("#party-container, .kmui-pm, .kmui-pm-badges")) continue;
    const btn = el.closest("button, a, [data-action]") ?? el;
    if (seen.has(btn) || !dock.contains(btn)) continue;
    seen.add(btn);
    const sig = [btn.className, btn.dataset?.action, btn.dataset?.tooltip, btn.getAttribute?.("aria-label"), btn.title, btn.innerHTML].join(" ").toLowerCase();
    const minus = /minus|decrease|smaller|shrink|zoom-out|reduce/.test(sig), plus = /plus|increase|bigger|grow|larger|zoom-in|enlarge/.test(sig);
    btn.classList.toggle("kmui-pm-minus", minus && !plus);
    btn.classList.toggle("kmui-pm-plus", plus && !minus);
    if ((minus || plus) && btn.parentElement && !btn.parentElement.matches("#party-monitor-dock, .party-monitor-dock")) btn.parentElement.classList.add("kmui-pm-ctlbox");
  }
}
export function decoratePartyHud(dock = $("#party-monitor-dock")) {
  if (!state.on || !dock) return;
  W(() => placePartyButtons(dock));
  const cfg = partyConfig();
  for (const member of dock.querySelectorAll(".party-member[data-actor-id]")) W(() => {
    const actor = game.actors?.get(member.dataset.actorId);
    const wrap = member.closest(".party-member-wrapper") ?? member.parentElement;
    if (!actor || !wrap) return;
    /* the module's "Portrait Background" option: it paints it on the card, the themes paint their own card,
       so it is shown behind the portrait instead */
    const bg = wrap.style.backgroundImage;
    if (bg && member.style.getPropertyValue("--kmui-pm-portrait-bg") !== bg) member.style.setProperty("--kmui-pm-portrait-bg", bg);
    let box = wrap.querySelector(":scope > .kmui-pm");
    if (!box) {
      box = document.createElement("div"); box.className = "kmui-pm";
      box.innerHTML = `<div class="kmui-pm-name"></div>
        <div class="kmui-pm-bar kmui-pm-bar1"><i></i></div><div class="kmui-pm-bar kmui-pm-bar2"><i></i></div>
        <div class="kmui-pm-nums"><span class="kmui-pm-n1"><i class="fa-solid fa-circle" inert></i> <b></b></span><span class="kmui-pm-n2"><i class="fa-solid fa-circle" inert></i> <b></b></span></div>`;
      wrap.append(box);
    }
    let badges = member.querySelector(":scope > .kmui-pm-badges");
    if (!badges) {
      badges = document.createElement("div"); badges.className = "kmui-pm-badges";
      badges.innerHTML = `<span class="kmui-pm-badge kmui-pm-b1"><i inert></i><b></b></span><span class="kmui-pm-badge kmui-pm-b2"><i inert></i><b></b></span>`;
      member.append(badges);
    }
    const name = box.querySelector(".kmui-pm-name");
    if (name.textContent !== (actor.name ?? "")) name.textContent = actor.name ?? "";
    cfg.bars.forEach((b, i) => {
      const n = i + 1;
      let r = b.path ? { ...readBar(actor, b.path, b.max), label: b.label || b.path.split(".").pop() } : tokenBar(actor, n);
      const bar = box.querySelector(`.kmui-pm-bar${n}`), txt = box.querySelector(`.kmui-pm-n${n}`);
      const show = !!r && r.value !== null;
      bar.hidden = !show; txt.hidden = !show;
      if (!show) return;
      const pct = r.max ? Math.max(0, Math.min(100, Math.round(100 * r.value / r.max))) : 100;
      bar.style.setProperty("--kmui-c", b.color); txt.style.setProperty("--kmui-c", b.color);
      bar.querySelector(":scope > i").style.width = `${pct}%`;
      bar.dataset.tooltip = r.label;
      const t = `${r.value}${r.max ? "/" + r.max : ""}`;
      const tb = txt.querySelector("b"); if (tb.textContent !== t) tb.textContent = t;
      txt.dataset.tooltip = r.label;
    });
    cfg.badges.forEach((b, i) => {
      const el = badges.querySelector(`.kmui-pm-b${i + 1}`);
      const v = b.path ? read(actor, b.path) : undefined;
      const val = v && typeof v === "object" ? v.value : v;
      const show = val !== undefined && val !== null && val !== "" && typeof val !== "object";
      el.hidden = !show;
      if (!show) return;
      el.style.setProperty("--kmui-c", b.color); el.style.setProperty("--kmui-c-ink", inkFor(b.color));
      el.querySelector("i").className = b.icon;
      const t = String(val).slice(0, 4); const tb = el.querySelector("b"); if (tb.textContent !== t) tb.textContent = t;
      el.dataset.tooltip = b.label || b.path.split(".").pop();
    });
  });
}
Hooks.on("renderApplicationV2", (app, el) => {
  if (!state.on) return;
  if (htmlRoot(el)?.id !== "party-monitor-dock") return;
  requestAnimationFrame(() => W(() => { adoptPartyHud(); bus.scheduleFrame(); }));
});
for (const h of ["updateActor", "updateToken"]) Hooks.on(h, () => { if (state.on) W(() => decoratePartyHud()); });

/* ------------------------------------------------------------------ suggestions for the path fields
   Built from the actors this world really has: the Party HUD members (else the player-owned actors).
   First Foundry's own list of token-bar attributes (what the token settings offer, defined by the system);
   if the system gives none, every number found in the actors' data. Each comes with a sample value. */
function suggestionActors() {
  const all = game.actors?.contents ?? [];
  let list = [...document.querySelectorAll("#party-monitor-dock [data-actor-id]")].map(e => game.actors?.get(e.dataset.actorId)).filter(Boolean);
  if (!list.length) list = all.filter(a => a.hasPlayerOwner);
  if (!list.length) list = all.slice(0, 5);
  return [...new Set(list)].slice(0, 8);
}
const sampleOf = (actor, path, bar) => {
  if (bar) { const r = readBar(actor, path, ""); return r.value === null ? null : `${r.value}${r.max !== null ? "/" + r.max : ""}`; }
  const v = read(actor, path); const x = v && typeof v === "object" ? v.value : v;
  return typeof x === "number" || (typeof x === "string" && x.length < 12) ? String(x) : null;
};
export function pathSuggestions() {
  const bars = new Map(), values = new Map();
  const TD = foundry.documents?.TokenDocument ?? CONFIG.Token?.documentClass;
  const add = (map, actor, path, bar) => {
    if (!cleanPath(path) || map.has(path)) return;
    const sample = sampleOf(actor, path, bar);
    if (sample !== null) map.set(path, sample);
  };
  for (const actor of suggestionActors()) W(() => {
    let tracked = null;
    try { tracked = TD?.getTrackedAttributes?.(dataOf(actor)); } catch (e) { tracked = null; }
    const list = (k) => (tracked?.[k] ?? []).map(p => Array.isArray(p) ? p.join(".") : String(p));
    if (list("bar").length || list("value").length) {
      for (const p of list("bar")) add(bars, actor, p, true);
      for (const p of list("value")) add(values, actor, p, false);
      return;
    }
    const walk = (o, path, depth) => {
      if (!o || typeof o !== "object" || depth > 5 || values.size + bars.size > 300) return;
      if (typeof o.value === "number" && typeof o.max === "number") add(bars, actor, path, true);
      for (const [k, v] of Object.entries(o)) {
        const p = path ? `${path}.${k}` : k;
        if (typeof v === "number") add(values, actor, p, false);
        else if (v && typeof v === "object" && !Array.isArray(v)) walk(v, p, depth + 1);
      }
    };
    walk(dataOf(actor), "", 0);
  });
  return { bars, values };
}

/* ------------------------------------------------------------------ the settings window */
export class PartyConfig extends AppV2 {
  static DEFAULT_OPTIONS = {
    id: "kmui-party-config", tag: "form", classes: ["kmui-party-config"],
    window: { title: "KMUI.Party.Title", icon: "fa-solid fa-users", contentClasses: ["standard-form"] },
    position: { width: 640, height: "auto" },
    actions: { reset: PartyConfig.onReset },
    form: { handler: PartyConfig.save, closeOnSubmit: true, submitOnChange: false }
  };
  #draft = null;   // form values while the window is open (never stored in this.state)
  async _renderHTML() {
    const c = this.#draft ?? partyConfig();
    const t = (n, v, ph = "", list = "") => `<input type="text" name="${n}" value="${esc(v)}" placeholder="${esc(ph)}" spellcheck="false" autocomplete="off"${list ? ` list="${list}"` : ""}>`;
    const { bars: sb, values: sv } = pathSuggestions();
    const opts2 = (...maps) => maps.flatMap(m => [...m]).map(([p, v]) => `<option value="${esc(p)}">${esc(v)}</option>`).join("");
    const lists = `<datalist id="kmui-pc-list-bars">${opts2(sb, sv)}</datalist><datalist id="kmui-pc-list-values">${opts2(sv, sb)}</datalist>`;
    const col = (n, v) => `<input type="color" name="${n}" value="${esc(v)}">`;
    const bars = c.bars.map((b, i) => `<tr><td class="kmui-pc-slot">${esc(L("Party.Bar", { n: i + 1 }))}</td>
      <td>${t(`bars.${i}.path`, b.path, L("Party.TokenBar", { n: i + 1 }), "kmui-pc-list-bars")}</td><td>${t(`bars.${i}.max`, b.max, "", "kmui-pc-list-values")}</td>
      <td>${t(`bars.${i}.label`, b.label)}</td><td>${col(`bars.${i}.color`, b.color)}</td><td></td></tr>`).join("");
    const badges = c.badges.map((b, i) => `<tr><td class="kmui-pc-slot">${esc(L("Party.Badge", { n: i + 1 }))}</td>
      <td>${t(`badges.${i}.path`, b.path, L("Party.Off"), "kmui-pc-list-values")}</td><td></td>
      <td>${t(`badges.${i}.label`, b.label)}</td><td>${col(`badges.${i}.color`, b.color)}</td><td>${t(`badges.${i}.icon`, b.icon)}</td></tr>`).join("");
    return `${lists}<p class="hint">${esc(L("Party.Hint"))}</p>
      <table class="kmui-pc"><thead><tr><th></th><th>${esc(L("Party.Path"))}</th><th>${esc(L("Party.Max"))}</th><th>${esc(L("Party.Label"))}</th><th>${esc(L("Party.Color"))}</th><th>${esc(L("Party.Icon"))}</th></tr></thead>
      <tbody>${bars}${badges}</tbody></table>
      <p class="hint">${esc(L("Party.Example"))}</p>
      <footer class="form-footer"><button type="button" data-action="reset" data-tooltip="${esc(L("Party.ResetHint"))}"><i class="fa-solid fa-rotate-left" inert></i> ${esc(L("Party.Reset"))}</button>
        <button type="submit" class="default"><i class="fa-solid fa-floppy-disk" inert></i> ${esc(L("Save"))}</button></footer>`;
  }
  _replaceHTML(result, content) {
    content.innerHTML = result;
    /* a bar path: if it holds value and max, the Max field fills itself (or isn't needed) */
    const actor = suggestionActors()[0];
    const update = (input) => W(() => {
      const i = input.name.split(".")[1], max = content.querySelector(`[name="bars.${i}.max"]`);
      const path = cleanPath(input.value), v = actor && path ? read(actor, path) : undefined;
      if (!max) return;
      if (v && typeof v === "object" && "max" in v) { max.placeholder = L("Party.MaxAuto"); return; }
      max.placeholder = "";
      const sibling = path.replace(/\.(value|current)$/, ".max");
      if (sibling !== path && !max.value && actor && typeof read(actor, sibling) === "number") max.value = sibling;
    });
    for (const input of content.querySelectorAll('input[name^="bars."][name$=".path"]')) {
      input.addEventListener("change", () => update(input));
      update(input);
    }
  }
  static readForm(form) {
    const v = (n) => form.querySelector(`[name="${n}"]`)?.value ?? "";
    const out = foundry.utils.deepClone(PARTY_DEFAULT);
    out.bars.forEach((b, i) => Object.assign(b, { path: v(`bars.${i}.path`), max: v(`bars.${i}.max`), label: v(`bars.${i}.label`), color: v(`bars.${i}.color`) || b.color }));
    out.badges.forEach((b, i) => Object.assign(b, { path: v(`badges.${i}.path`), label: v(`badges.${i}.label`), color: v(`badges.${i}.color`) || b.color, icon: v(`badges.${i}.icon`) || b.icon }));
    return out;
  }
  /* empties every field again (nothing is saved until Save) */
  static async onReset(event) {
    this.#draft = foundry.utils.deepClone(PARTY_DEFAULT);
    await this.render();
  }
  static async save(event, form) {
    await game.settings.set(MOD, "partyHud", PartyConfig.readForm(form));
  }
}
