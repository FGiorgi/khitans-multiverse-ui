// Built-in checks for Khitan's Multiverse UI, run by smoke.mjs after "ready".
// Each failed expectation is pushed to ctx.problems (the run then fails).
import { FAKE_SYSTEMS } from "./lib/standin-dom.mjs";

export default async (ctx) => {
  try { await run(ctx); } finally { if (ctx.stats) ctx.stats.passed = ctx.report?.() ?? 0; }
};
async function run(ctx) {
  const { game, Hooks, window, problems, full, manifest, systemId, values } = ctx;
  const MOD = manifest.id, doc = window.document;
  const $ = s => doc.querySelector(s);
  let passed = 0;
  const expect = (ok, what) => { if (!ok) problems.push(["check", new Error(what)]); else passed++; };
  ctx.report = () => passed;
  const tick = (ms = 120) => new Promise(r => setTimeout(r, ms));
  const rawKeys = html => (String(html).match(/\b(KMUI|Tabs|Party|Settings)\.[A-Z]\w*/g) ?? []);
  const api = game.modules.get(MOD)?.api;
  expect(api && ["rebuild", "report", "tabs", "party"].every(k => typeof api[k] === "function"), "api has rebuild/report/tabs/party");

  /* ---- theme off: nothing added, colour scheme restored */
  if (!values[`${MOD}.enabled`]) {
    expect(!doc.body.classList.contains("kmui"), "theme off: body has no kmui class");
    expect(!$("#kmui-css") && !$("#kmui-theme-css") && !$("#kmui-frame-layer"), "theme off: no stylesheet, no frame");
    const cs = game.settings.get("core", "uiConfig")?.colorScheme ?? {};
    expect(cs.applications === "dark" && cs.interface === "dark", `theme off: colour scheme restored (got ${JSON.stringify(cs)})`);
    expect(Object.keys(game.settings.get(MOD, "saved") ?? {}).length === 0, "theme off: saved scheme cleared");
    return;
  }

  /* ---- theme on */
  expect(doc.body.classList.contains("kmui"), "body has kmui class");
  /* ---- themes: shared layout + the chosen theme's stylesheet; unknown theme ids fall back to the default */
  const reg = game.settings.settings.get(`${MOD}.theme`);
  const ids = Object.keys(reg?.choices ?? {});
  expect(reg?.scope === "world" && reg?.requiresReload && ids.length >= 1, "theme setting: world scope, needs reload, has choices");
  const picked = game.settings.get(MOD, "theme");
  const wantTheme = ids.includes(picked) ? picked : reg?.default;
  expect($("#kmui-css")?.getAttribute("href") === `modules/${MOD}/styles/core.css`, "layout stylesheet link added");
  expect($("#kmui-theme-css")?.getAttribute("href") === `modules/${MOD}/styles/themes/${wantTheme}.css`, `theme stylesheet for "${wantTheme}" added (setting: ${picked})`);
  expect(doc.body.classList.contains(`kmui-theme-${wantTheme}`) && [...doc.body.classList].filter(c => c.startsWith("kmui-theme-")).length === 1, "body has exactly one theme class");
  expect(!!$("#kmui-frame filter#kmui-fx") && !!$("#kmui-frame #kmui-ornament *"), "frame has the theme's filter and ornament");
  expect($("#kmui-theme-css")?.compareDocumentPosition($("#kmui-css")) & 2, "theme stylesheet comes after the layout one");
  expect(!!$("#kmui-frame-layer #kmui-frame") && !!$("#kmui-chrome"), "frame layer and chrome built");
  expect($("#kmui-title .kmui-title-text")?.textContent === game.world.title, "title defaults to the world name");
  const cs = game.settings.get("core", "uiConfig")?.colorScheme ?? {};
  /* the colour scheme follows the theme (Wood & Parchment light, Black Flag dark); the user's own one is
     remembered whenever the theme had to change it (the stand-in user starts on dark) */
  const { THEMES } = await import(new URL("../scripts/themes/index.js", import.meta.url).href);
  const scheme = (THEMES.find(t => t.id === wantTheme) ?? THEMES[0]).scheme;
  expect(cs.applications === scheme && cs.interface === scheme, `colour scheme follows the theme (${scheme})`);
  const saved = game.settings.get(MOD, "saved")?.colorScheme?.interface;
  expect(scheme === "dark" ? (saved === undefined || saved === "dark") : saved === "dark", "previous colour scheme remembered");
  expect($("#hud")?.classList.contains("theme-dark"), "token HUD keeps the previous (dark) scheme");
  /* system sheets keep the user's own scheme (dark here); Foundry's own windows follow the theme */
  for (const [name, cls] of [["Actor", "actor"], ["Item", "item"], ["Scene", "scene-config"]]) {
    const el = doc.createElement("div"); el.className = `application sheet ${cls} themed theme-${scheme}`; doc.body.append(el);
    Hooks.callAll("renderApplicationV2", { document: { documentName: name } }, el);
    const want = name === "Scene" ? scheme : "dark";
    expect(el.classList.contains(`theme-${want}`) && [...el.classList].filter(c => c.startsWith("theme-")).length === 1, `${name} sheet on the ${want} scheme`);
    el.remove();
  }
  expect(doc.body.classList.contains("kmui-no-logo") && $("#kmui-logo")?.hidden, "no logo by default");

  /* ---- journal style setting */
  expect(doc.body.classList.contains("kmui-journal-themed"), "journal style Themed by default");
  await game.settings.set(MOD, "journalStyle", "off");
  expect(doc.body.classList.contains("kmui-journal-off") && !doc.body.classList.contains("kmui-journal-themed"), "journal style Off applied");
  await game.settings.set(MOD, "journalStyle", "themed");

  /* ---- scene navigation (v14 structure): full names as tooltips */
  expect([...doc.querySelectorAll("#scene-navigation li.scene")].every(li => li.dataset.tooltip && li.dataset.tooltip === li.querySelector(".ellipsis").textContent.trim()), "every scene has its full name as tooltip");

  /* ---- settings react */
  await game.settings.set(MOD, "logo", "worlds/test/logo.webp");
  expect(!$("#kmui-logo").hidden && $("#kmui-logo img").getAttribute("src") === "worlds/test/logo.webp" && !doc.body.classList.contains("kmui-no-logo"), "logo setting shows the image");
  await game.settings.set(MOD, "logo", "");
  expect($("#kmui-logo").hidden && doc.body.classList.contains("kmui-no-logo"), "empty logo setting hides it");
  await game.settings.set(MOD, "title", "Custom Title");
  expect($("#kmui-title .kmui-title-text").textContent === "Custom Title", "title setting shown");
  await game.settings.set(MOD, "hiddenTabsGM", "settings,cards");
  await game.settings.set(MOD, "hiddenTabsPlayers", "cards,tables");
  const hidden = $("#kmui-hidden-tabs")?.textContent ?? "";
  if (game.user.isGM) expect(hidden.includes('"cards"') && !hidden.includes('"settings"'), "GM list applied; Settings can never be hidden for the GM");
  else expect(hidden.includes('"tables"') && hidden.includes('"cards"'), "player list applied");

  /* ---- windows render, texts are translated */
  const { TabsConfig } = await import(new URL(`file://${ctx.dir}/scripts/tabs.js`).href);
  const { PartyConfig } = await import(new URL(`file://${ctx.dir}/scripts/party.js`).href);
  const tw = await new TabsConfig().render(true);
  expect(tw.element.querySelectorAll("input[type=checkbox]").length >= 4, "Choose tabs window lists the tabs");
  expect(tw.element.querySelector('input[name="gm.settings"]')?.disabled === true, "Settings checkbox locked for the GM");
  expect(rawKeys(tw.element.innerHTML).length === 0, `Choose tabs window: untranslated keys ${rawKeys(tw.element.innerHTML).join(", ")}`);
  if (game.user.isGM) {
    tw.element.querySelector('input[name="pl.chat"]').checked = true;
    await TabsConfig.save(null, tw.element);
    expect(game.settings.get(MOD, "hiddenTabsPlayers").split(",").includes("chat") && !game.settings.get(MOD, "hiddenTabsPlayers").includes("cards"), "Choose tabs saves the player list (GM-only tabs left out)");
  }
  const pw = await new PartyConfig().render(true);
  expect(pw.element.querySelectorAll('input[name^="bars."], input[name^="badges."]').length === 16, "Party window: 2 bars × 4 fields + 2 badges × 4 fields");
  expect(rawKeys(pw.element.innerHTML).length === 0, `Party window: untranslated keys ${rawKeys(pw.element.innerHTML).join(", ")}`);
  const { pathSuggestions } = await import(new URL(`file://${ctx.dir}/scripts/party.js`).href);
  const sug = pathSuggestions();
  const firstSys = game.actors.contents.find(x => x.hasPlayerOwner)?.system ?? game.actors.contents[0].system;
  if (systemId === "test-system-alpha") expect(sug.bars.get("attributes.hp") && sug.values.has("details.level"), `suggestions: bars and values from the actors' data (got bars ${[...sug.bars.keys()]})`);
  else expect(sug.values.has("health") && sug.values.has("luck"), `suggestions: values from the actors' data (got ${[...sug.values.keys()]})`);
  expect(pw.element.querySelectorAll("datalist#kmui-pc-list-bars option").length > 0 && pw.element.querySelector('input[name="bars.0.path"]').getAttribute("list") === "kmui-pc-list-bars", "Party window offers the suggestions in the path fields");
  if (systemId === "test-system-alpha") {
    const pi = pw.element.querySelector('input[name="bars.0.path"]'); pi.value = "attributes.hp"; pi.dispatchEvent(new window.Event("change"));
    expect(pw.element.querySelector('input[name="bars.0.max"]').placeholder.length > 0, "a value+max path marks Max as automatic");
  }
  void firstSys;
  /* Reset empties the form (nothing saved until Save) */
  pw.element.querySelector('input[name="badges.0.label"]').value = "Something";
  expect(pw.element.querySelector('[data-action="reset"]'), "Party window has a Reset button");
  await PartyConfig.onReset.call(pw, {});
  expect(pw.element.querySelector('input[name="badges.0.label"]').value === "" && pw.element.querySelector('input[name="bars.0.path"]').value === "", "Reset empties the Party window fields");

  /* ---- support report */
  api.report();
  expect(ctx.files.some(f => f.name === "kmui-report.txt" && f.data.includes(systemId)), "report saved as kmui-report.txt");

  if (!full) {
    expect(!$("#party-monitor-dock") && !doc.body.classList.contains("kmui-has-calendar"), "bare world: no optional-module elements touched");
    return;
  }

  /* ---- full world: optional modules render, get adopted and decorated */
  Hooks.callAll("renderApplicationV2", {}, $("#party-monitor-dock"));
  Hooks.callAll("renderApplicationV2", {}, $("#simple-timekeeping"));
  await tick();
  let dock = $("#party-monitor-dock");
  expect(dock?.parentElement?.id === "interface", "Party HUD moved into #interface");
  expect(dock.querySelector(".kmui-pm-minus") && dock.querySelector(".kmui-pm-plus"), "Party HUD size buttons recognised");
  /* the module redraws itself into its own corner: it must be back in place before the next paint */
  {
    const side = doc.createElement("div"); side.id = "kmui-test-side"; doc.body.append(side);
    const fresh = dock.cloneNode(true);
    fresh.querySelectorAll(".kmui-pm, .kmui-pm-badges").forEach(e => e.remove());
    dock.remove(); side.append(fresh);
    await Promise.resolve(); await Promise.resolve();
    expect(fresh.parentElement?.id === "interface", "redrawn Party HUD is put back before the next paint (no flicker)");
    expect(fresh.querySelectorAll(".kmui-pm").length === 3, "redrawn Party HUD cards are dressed before the next paint");
    side.remove();
  }
  dock = $("#party-monitor-dock");
  const cards = [...dock.querySelectorAll(".kmui-pm")];
  expect(cards.length === 3, `a decoration under each of the 3 portraits (got ${cards.length})`);
  const sys = FAKE_SYSTEMS[systemId];
  const first = game.actors.get("actor0").system;
  const tokenVal = sys.bar1.split(".").reduce((o, k) => o?.[k], first);
  const want = typeof tokenVal === "object" ? `${tokenVal.value}/${tokenVal.max}` : String(tokenVal);
  expect(cards[0]?.querySelector(".kmui-pm-n1 b")?.textContent === want, `empty bar 1 falls back to the token bar (want ${want}, got ${cards[0]?.querySelector(".kmui-pm-n1 b")?.textContent})`);
  expect(cards[0]?.querySelector(".kmui-pm-bar2")?.hidden === !sys.bar2, "bar 2 hidden when the token has no bar 2");
  expect([...dock.querySelectorAll(".kmui-pm-badge")].every(b => b.hidden), "badges hidden while their paths are empty");
  /* GM sets paths from the settings (a number for alpha, a bare number + max path for beta) */
  const cfg = systemId === "test-system-alpha"
    ? { bars: [{ path: "attributes.power" }, {}], badges: [{ path: "details.level", label: "Level" }, { path: "not.there" }] }
    : { bars: [{ path: "system.health", max: "maxHealth" }, {}], badges: [{ path: "luck", label: "Luck" }, { path: "gear" }] };
  await game.settings.set(MOD, "partyHud", cfg);
  await tick();
  const b1 = dock.querySelector(".kmui-pm .kmui-pm-n1 b")?.textContent;
  const want1 = systemId === "test-system-alpha" ? `${first.attributes.power.value}/${first.attributes.power.max}` : `${first.health}/${first.maxHealth}`;
  expect(b1 === want1, `bar 1 from the setting path (want ${want1}, got ${b1})`);
  const badge = dock.querySelector(".kmui-pm-b1");
  const wantB = String(systemId === "test-system-alpha" ? first.details.level : first.luck);
  expect(!badge.hidden && badge.querySelector("b").textContent === wantB, `badge 1 from the setting path (want ${wantB})`);
  expect(dock.querySelector(".kmui-pm-b2").hidden, "badge pointing at a missing path or a list stays hidden");
  await game.settings.set(MOD, "partyHud", { bars: [{ path: "x\"; alert(1)" }], badges: [{ path: "<img>" }] });
  await tick();
  expect(!dock.innerHTML.includes("alert(1)") && !dock.innerHTML.includes("<img>"), "bad paths are ignored, never written into the page");

  const cal = $("#simple-timekeeping");
  expect(cal?.parentElement?.id === "interface" && cal.classList.contains("kmui-cal"), "calendar moved into #interface");
  expect(cal?.dataset.kmuiWeather === "rain", `weather symbol from text (got ${cal?.dataset.kmuiWeather})`);
  expect(doc.body.classList.contains("kmui-has-calendar"), "calendar bar opened");
  /* drawer: only our cog opens it; a click elsewhere closes it; the plaque's own click is left to the calendar */
  const cog = cal?.querySelector(":scope > .kmui-cal-cog");
  expect(!!cog, "calendar cog button added");
  const win = window, PE = win.PointerEvent ?? win.MouseEvent;
  cal?.querySelector("#date-time-text")?.dispatchEvent(new win.MouseEvent("click", { bubbles: true }));
  expect(!doc.body.classList.contains("kmui-cal-open"), "a click on the plaque does not open the drawer");
  cog?.dispatchEvent(new win.MouseEvent("click", { bubbles: true }));
  expect(doc.body.classList.contains("kmui-cal-open") && cog?.getAttribute("aria-expanded") === "true", "cog opens the drawer");
  cal?.querySelector("#weather")?.dispatchEvent(new PE("pointerdown", { bubbles: true }));
  expect(doc.body.classList.contains("kmui-cal-open"), "a click inside the drawer keeps it open");
  doc.getElementById("board")?.dispatchEvent(new PE("pointerdown", { bubbles: true })) ?? doc.body.dispatchEvent(new PE("pointerdown", { bubbles: true }));
  expect(!doc.body.classList.contains("kmui-cal-open"), "a click elsewhere closes the drawer");
  cog?.dispatchEvent(new win.MouseEvent("click", { bubbles: true })); cog?.dispatchEvent(new win.MouseEvent("click", { bubbles: true }));
  expect(!doc.body.classList.contains("kmui-cal-open"), "the cog closes the drawer again");
}
