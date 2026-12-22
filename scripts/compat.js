/* Other modules' own options. The layout only overrides what really clashes with it (where a module sits);
   everything else follows the module's settings. This file reads those settings and marks <body> with them,
   so the stylesheets can follow along:
     kmui-ctd-docked         Carousel: Position = Horizontal (Docked). Only then it is moved under the title;
                             the floating positions are left to the Carousel.
     kmui-pm-keep-in-combat  Party HUD: "Hide in Combat" is off. Then it stays visible in combat, under the Carousel.
     kmui-st-mono, kmui-st-wide, kmui-st-nopills   Simple Timekeeping: its monospace, wide letter spacing
                             and "no pills" options win over the theme's fonts and pills.
   Party HUD's portrait size, aspect ratio and roundness are CSS variables it sets itself (--pmd-…): the
   stylesheets use them directly. */
import { W, state, bus } from "./util.js";

const get = (ns, key) => { try { return game.modules.get(ns)?.active ? game.settings.get(ns, key) : undefined; } catch (e) { return undefined; } };

export function readModuleOptions() {
  if (!state.on) return;
  const b = document.body.classList;
  b.toggle("kmui-ctd-docked", (get("combat-tracker-dock", "direction") ?? "rowDocked") === "rowDocked");
  b.toggle("kmui-pm-keep-in-combat", get("party-monitor-dock", "hideInCombat") === false);
  const st = get("simple-timekeeping", "configuration") ?? {};
  b.toggle("kmui-st-mono", st.useMonospace === true);
  b.toggle("kmui-st-wide", st.wideLetterSpacing === true);
  b.toggle("kmui-st-nopills", st.noPills === true);
  bus.scheduleFrame?.(true);
}

const WATCHED = ["combat-tracker-dock.", "party-monitor-dock.", "simple-timekeeping."];
const changed = (key) => WATCHED.some(p => String(key ?? "").startsWith(p));
Hooks.on("clientSettingChanged", (key) => { if (state.on && changed(key)) W(readModuleOptions); });
Hooks.on("updateSetting", (doc) => { if (state.on && changed(doc?.key)) W(readModuleOptions); });
