/* =====================================================================
   Khitan's Multiverse UI — main script
   A wood & parchment interface for Foundry VTT v14, for any world and any game system.
   Purely visual: it never replaces Foundry's applications. It restyles them (styles/kmui.css),
   adds a few decorative elements (logo, title, frame, players button) and moves Foundry's own
   players list into a dropdown. Everything is skipped when a user turns it off.
   It knows no game system, reads no fixed actor data and changes no other module's settings.
   ===================================================================== */
import { MOD, PATH, W, L, $, setting, state, htmlRoot } from "./util.js";
import { applyHiddenTabs, TabsConfig } from "./tabs.js";
import { PartyConfig, PARTY_DEFAULT, decoratePartyHud } from "./party.js";
import { buildChrome, renderLogo, renderTitle, adoptCalendar, scheduleFrame, watch, calendarEl } from "./frame.js";
import { tintFolders } from "./folders.js";
import "./readable.js";

let link = null;

/* ------------------------------------------------------------------ settings */
Hooks.once("init", () => {
  game.settings.register(MOD, "enabled", {
    name: "KMUI.Settings.Enabled", hint: "KMUI.Settings.EnabledHint",
    scope: "client", config: true, type: Boolean, default: true, requiresReload: true
  });
  game.settings.register(MOD, "compact", {
    name: "KMUI.Settings.Compact", hint: "KMUI.Settings.CompactHint",
    scope: "client", config: true, type: String, default: "auto",
    choices: { auto: "KMUI.Settings.CompactAuto", on: "KMUI.Settings.CompactOn", off: "KMUI.Settings.CompactOff" },
    onChange: () => { applyCompact(); scheduleFrame(); }
  });
  game.settings.register(MOD, "logo", {
    name: "KMUI.Settings.Logo", hint: "KMUI.Settings.LogoHint",
    scope: "world", config: true, type: String, default: "", filePicker: "image",
    onChange: () => W(renderLogo)
  });
  game.settings.register(MOD, "title", {
    name: "KMUI.Settings.Title", hint: "KMUI.Settings.TitleHint",
    scope: "world", config: true, type: String, default: "", onChange: () => W(renderTitle)
  });
  /* hidden sidebar tabs: one list for the GM, one for players, picked in a checkbox window */
  game.settings.register(MOD, "hiddenTabsGM", { scope: "world", config: false, type: String, default: "", onChange: () => applyHiddenTabs() });
  game.settings.register(MOD, "hiddenTabsPlayers", { scope: "world", config: false, type: String, default: "", onChange: () => applyHiddenTabs() });
  game.settings.registerMenu(MOD, "tabsMenu", {
    name: "KMUI.Settings.HiddenTabs", label: "KMUI.Settings.HiddenTabsButton", hint: "KMUI.Settings.HiddenTabsHint",
    icon: "fa-solid fa-eye-slash", type: TabsConfig, restricted: true
  });
  /* Party HUD bars and badges: paths relative to the actor's data, chosen by the GM */
  game.settings.register(MOD, "partyHud", {
    scope: "world", config: false, type: Object, default: foundry.utils.deepClone(PARTY_DEFAULT),
    onChange: () => W(() => decoratePartyHud())
  });
  game.settings.registerMenu(MOD, "partyMenu", {
    name: "KMUI.Settings.Party", label: "KMUI.Settings.PartyButton", hint: "KMUI.Settings.PartyHint",
    icon: "fa-solid fa-users", type: PartyConfig, restricted: true
  });
  game.settings.register(MOD, "journalStyle", {
    name: "KMUI.Settings.Journal", hint: "KMUI.Settings.JournalHint",
    scope: "world", config: true, type: String, default: "themed",
    choices: { themed: "KMUI.Settings.JournalThemed", frame: "KMUI.Settings.JournalFrame", off: "KMUI.Settings.JournalOff" },
    onChange: () => applyJournalStyle()
  });
  game.settings.register(MOD, "calendar", {
    name: "KMUI.Settings.Calendar", hint: "KMUI.Settings.CalendarHint",
    scope: "world", config: true, type: String,
    default: "#simple-timekeeping, .simple-timekeeping, [id^='simple-timekeeping'], [class*='simple-timekeeping']",
    onChange: () => scheduleFrame()
  });
  /* what we changed on this computer (Foundry's colour scheme), so turning the theme off puts it back */
  game.settings.register(MOD, "saved", { scope: "client", config: false, type: Object, default: {} });

  state.on = !!game.settings.get(MOD, "enabled");
  if (!state.on) return;
  link = document.createElement("link");
  link.rel = "stylesheet"; link.id = "kmui-css"; link.href = `${PATH}/styles/kmui.css`;
  document.head.append(link);
  document.body.classList.add("kmui");
  applyCompact();
  applyJournalStyle();
  addEventListener("resize", () => { applyCompact(); scheduleFrame(); });
});

/* ------------------------------------------------------------------ ready */
Hooks.once("ready", async () => {
  const mod = game.modules.get(MOD);
  if (mod) mod.api = {
    rebuild: () => scheduleFrame(true),
    report: () => W(report),
    tabs: () => new TabsConfig().render(true),
    party: () => new PartyConfig().render(true)
  };
  if (!state.on) { await restoreThemes(); return; }
  /* keep our sheet last in <head>, after anything other modules added (e.g. a world stylesheet) */
  document.head.append(link);
  await enforceThemes();
  document.body.classList.toggle("kmui-gm", !!game.user?.isGM);
  W(buildChrome);
  applyHiddenTabs();
  W(adoptCalendar);
  W(keepTokenHudClassic);
  W(watch);
  W(() => tintFolders());
  scheduleFrame(true);
  /* fonts and images change sizes once they load */
  document.fonts?.ready?.then(() => scheduleFrame(true));
  setTimeout(() => scheduleFrame(true), 1500);
});

/* ------------------------------------------------------------------ colour scheme
   The theme has one look (light parchment). On this computer we set Foundry's colour scheme to
   light and remember the old value, so it comes back when the theme is turned off.          */
async function enforceThemes() {
  const saved = foundry.utils.deepClone(setting("saved") ?? {});
  let dirty = false;
  await W(async () => {
    const ui = foundry.utils.deepClone(game.settings.get("core", "uiConfig") ?? {});
    const cs = ui.colorScheme ?? {};
    if (cs.applications !== "light" || cs.interface !== "light") {
      if (saved.colorScheme === undefined) { saved.colorScheme = { ...cs }; dirty = true; }
      ui.colorScheme = { ...cs, applications: "light", interface: "light" };
      await game.settings.set("core", "uiConfig", ui);
    }
  });
  if (dirty) await W(() => game.settings.set(MOD, "saved", saved));
}
async function restoreThemes() {
  const saved = setting("saved") ?? {};
  if (!Object.keys(saved).length) return;
  await W(async () => {
    if (saved.colorScheme) {
      const ui = foundry.utils.deepClone(game.settings.get("core", "uiConfig") ?? {});
      ui.colorScheme = { ...(ui.colorScheme ?? {}), ...saved.colorScheme };
      await game.settings.set("core", "uiConfig", ui);
    }
  });
  await W(() => game.settings.set(MOD, "saved", {}));
}

/* ------------------------------------------------------------------ token HUD
   Forcing the interface light also turns the right-click buttons around tokens light.
   Keep that HUD on the user's own scheme from before the theme (dark by default). */
function keepTokenHudClassic() {
  const hud = document.getElementById("hud");
  if (!hud || !state.on) return;
  const saved = setting("saved") ?? {};
  const want = saved.colorScheme?.interface === "light" ? "light" : "dark";
  const apply = () => {
    if (!hud.classList.contains("themed")) return;
    for (const c of [...hud.classList]) if (c.startsWith("theme-") && c !== `theme-${want}`) hud.classList.remove(c);
    if (!hud.classList.contains(`theme-${want}`)) hud.classList.add(`theme-${want}`);
  };
  apply();
  new MutationObserver(() => W(apply)).observe(hud, { attributes: true, attributeFilter: ["class"] });
}

/* ------------------------------------------------------------------ journal style: themed / frame only / off */
function applyJournalStyle() {
  if (!state.on) return;
  const mode = setting("journalStyle") ?? "themed";
  for (const m of ["themed", "frame", "off"]) document.body.classList.toggle(`kmui-journal-${m}`, mode === m);
}

/* ------------------------------------------------------------------ compact */
function applyCompact() {
  if (!state.on) return;
  const mode = setting("compact") ?? "auto";
  const small = innerWidth < 1600 || innerHeight < 900;
  document.body.classList.toggle("kmui-compact", mode === "on" || (mode === "auto" && small));
}

/* ------------------------------------------------------------------ folder tints on every render */
Hooks.on("renderApplicationV2", (app, el) => { if (state.on) W(() => tintFolders(htmlRoot(el))); });

/* ------------------------------------------------------------------ report (for support) */
function report() {
  const out = [];
  const r = el => { const b = el.getBoundingClientRect(); return `${Math.round(b.left)},${Math.round(b.top)} ${Math.round(b.width)}×${Math.round(b.height)}`; };
  const vis = el => { const cs = getComputedStyle(el); return cs.display !== "none" && cs.visibility !== "hidden"; };
  const active = [...(game.modules?.values?.() ?? [])].filter(m => m?.active).map(m => `${m.id} ${m.version ?? ""}`.trim());
  out.push(`Khitan's Multiverse UI ${game.modules.get(MOD)?.version} · Foundry ${game.version} · system ${game.system?.id} ${game.system?.version ?? ""} · ${innerWidth}×${innerHeight}`);
  out.push(`theme on: ${state.on} · GM: ${!!game.user?.isGM} · body: ${document.body.className}`);
  out.push(`active modules (${active.length}): ${active.join(", ")}`);
  for (const sel of ["#kmui-logo", "#kmui-title", "#kmui-players-btn", "#kmui-calbar", "#kmui-rail", "#scene-navigation", "#scene-controls", "#players", "#hotbar", "#sidebar", "#sidebar-tabs", "#sidebar-content", "#chat-notifications", "#combat-dock", "#party-monitor-dock", "#effects-panel", "#simple-timekeeping", "#boss-bar", ".atmosphere-switcher"]) {
    const el = $(sel); out.push(`${sel}: ${el ? r(el) + (vis(el) ? "" : " (hidden)") + "  " + el.className : "—"}`);
  }
  const iface = $("#interface");
  out.push(`z: interface=${iface ? getComputedStyle(iface).zIndex : "-"} sections=${iface ? [...iface.children].map(c => c.id + ":" + getComputedStyle(c).zIndex).join(",") : "-"} frame=${$("#kmui-frame-layer")?.style.zIndex} board=${$("#board") ? getComputedStyle($("#board")).zIndex : "-"}`);
  const cal = calendarEl();
  out.push(`calendar: ${cal ? cal.tagName + "#" + cal.id + "." + cal.className + " " + r(cal) : "—"}`);
  out.push(`party HUD setting: ${JSON.stringify(setting("partyHud") ?? {})}`);
  out.push(`islands: ${$("#kmui-islands")?.innerHTML ?? "—"}`);
  for (const sel of ["#sidebar-tabs", "#scene-navigation", "#players", "#party-monitor-dock"]) out.push(`--- ${sel}\n${$(sel)?.outerHTML.replace(/\s+/g, " ").slice(0, 15000) ?? "—"}`);
  const save = foundry.utils?.saveDataToFile ?? globalThis.saveDataToFile;
  save(out.join("\n"), "text/plain", "kmui-report.txt");
  ui.notifications?.info(L("ReportSaved"));
}
