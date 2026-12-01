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
  const rawKeys = html => (String(html).match(/\b(KMUI|Tabs|Party|Settings)\.[A-Z]\w*/g) ?? []).filter(k => !/^Party\.(Preset)$/.test(k));
  const api = game.modules.get(MOD)?.api;
  expect(api && ["rebuild", "report", "tabs", "party"].every(k => typeof api[k] === "function"), "api has rebuild/report/tabs/party");

  /* ---- theme off: nothing added, colour scheme restored */
  if (!values[`${MOD}.enabled`]) {
    expect(!doc.body.classList.contains("kmui"), "theme off: body has no kmui class");
    expect(!$("#kmui-css") && !$("#kmui-frame-layer"), "theme off: no stylesheet, no frame");
    const cs = game.settings.get("core", "uiConfig")?.colorScheme ?? {};
    expect(cs.applications === "dark" && cs.interface === "dark", `theme off: colour scheme restored (got ${JSON.stringify(cs)})`);
    expect(Object.keys(game.settings.get(MOD, "saved") ?? {}).length === 0, "theme off: saved scheme cleared");
    return;
  }

  /* ---- theme on */
  expect(doc.body.classList.contains("kmui"), "body has kmui class");
  expect($("#kmui-css")?.getAttribute("href") === `modules/${MOD}/styles/kmui.css`, "stylesheet link added");
  expect(!!$("#kmui-frame-layer #kmui-frame") && !!$("#kmui-chrome"), "frame layer and chrome built");
  expect($("#kmui-title .kmui-title-text")?.textContent === game.world.title, "title defaults to the world name");
  const cs = game.settings.get("core", "uiConfig")?.colorScheme ?? {};
  expect(cs.applications === "light" && cs.interface === "light", "colour scheme forced light");
  expect(game.settings.get(MOD, "saved")?.colorScheme?.interface === "dark", "previous colour scheme remembered");
  expect($("#hud")?.classList.contains("theme-dark"), "token HUD keeps the previous (dark) scheme");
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
  const { PartyConfig, PRESETS } = await import(new URL(`file://${ctx.dir}/scripts/party.js`).href);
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
  expect(Object.keys(PRESETS).includes("none"), "presets include None");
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
  await PartyConfig.onPreset.call(pw, {});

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
  const dock = $("#party-monitor-dock");
  expect(dock?.parentElement?.id === "interface" && dock.classList.contains("kmui-top"), "Party HUD moved into #interface");
  expect(dock.querySelector(".kmui-pm-minus") && dock.querySelector(".kmui-pm-plus"), "Party HUD size buttons recognised");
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
}
