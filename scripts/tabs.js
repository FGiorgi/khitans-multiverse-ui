/* Hidden sidebar tabs: one list for the GM, one for players, picked in the "Choose tabs" window.
   The GM can never hide Settings: it is the way back into this window. */
import { MOD, W, L, $, esc, setting, state, bus, AppV2 } from "./util.js";

const TAB_ID = /^[\w-]+$/;
const tabList = (key) => String(setting(key) ?? "").split(/[,\s]+/).map(s => s.trim()).filter(s => TAB_ID.test(s));

export function applyHiddenTabs() {
  if (!state.on) return;
  const ids = game.user?.isGM ? tabList("hiddenTabsGM").filter(id => id !== "settings") : tabList("hiddenTabsPlayers");
  let st = $("#kmui-hidden-tabs");
  if (!st) { st = document.createElement("style"); st.id = "kmui-hidden-tabs"; document.head.append(st); }
  st.textContent = ids.map(id => `body.kmui #sidebar-tabs [data-tab="${id}"]{display:none!important}body.kmui #sidebar-tabs li:has(> [data-tab="${id}"]){display:none!important}`).join("\n");
  bus.scheduleFrame();
}

/* the tabs this world really has: the ribbons in the page (module tabs included), then Foundry's list */
function sidebarTabs() {
  const out = new Map();
  const TABS = W(() => ui.sidebar?.constructor?.TABS ?? foundry.applications.sidebar?.Sidebar?.TABS) ?? {};
  for (const b of document.querySelectorAll("#sidebar-tabs [data-tab]")) {
    const id = b.dataset.tab; if (!TAB_ID.test(id) || out.has(id)) continue;
    const icon = [...(b.matches("i, button, a") ? b.classList : [])].filter(c => /^fa/.test(c)).join(" ")
      || [...(b.querySelector("i")?.classList ?? [])].join(" ") || (TABS[id]?.icon ?? "fa-solid fa-square");
    const raw = b.getAttribute("aria-label") || b.dataset.tooltip || TABS[id]?.tooltip || id;
    out.set(id, { id, icon, label: game.i18n.localize(raw), gmOnly: TABS[id]?.gmOnly === true });
  }
  for (const [id, t] of Object.entries(TABS)) if (!out.has(id) && TAB_ID.test(id))
    out.set(id, { id, icon: t?.icon ?? "fa-solid fa-square", label: game.i18n.localize(t?.tooltip ?? id), gmOnly: t?.gmOnly === true });
  return [...out.values()];
}

export class TabsConfig extends AppV2 {
  static DEFAULT_OPTIONS = {
    id: "kmui-tabs-config", tag: "form", classes: ["kmui-tabs-config"],
    window: { title: "KMUI.Tabs.Title", icon: "fa-solid fa-eye-slash", contentClasses: ["standard-form"] },
    position: { width: 440, height: "auto" },
    form: { handler: TabsConfig.save, closeOnSubmit: true, submitOnChange: false }
  };
  async _renderHTML() {
    const gm = new Set(tabList("hiddenTabsGM")), pl = new Set(tabList("hiddenTabsPlayers"));
    const rows = sidebarTabs().map(t => {
      const lockGM = t.id === "settings", lockPl = t.gmOnly;
      return `<tr><td class="kmui-tc-name"><i class="${esc(t.icon)} fa-fw" inert></i> ${esc(t.label)}</td>
        <td><input type="checkbox" name="gm.${t.id}" ${gm.has(t.id) && !lockGM ? "checked" : ""} ${lockGM ? `disabled data-tooltip="${esc(L("Tabs.SettingsLocked"))}"` : ""}></td>
        <td><input type="checkbox" name="pl.${t.id}" ${pl.has(t.id) ? "checked" : ""} ${lockPl ? `disabled data-tooltip="${esc(L("Tabs.GmOnly"))}"` : ""}></td></tr>`;
    }).join("");
    return `<p class="hint">${esc(L("Tabs.Hint"))}</p>
      <table class="kmui-tc"><thead><tr><th>${esc(L("Tabs.Tab"))}</th><th>${esc(L("Tabs.HideGM"))}</th><th>${esc(L("Tabs.HidePlayers"))}</th></tr></thead><tbody>${rows}</tbody></table>
      <footer class="form-footer"><button type="submit" class="default"><i class="fa-solid fa-floppy-disk" inert></i> ${esc(L("Save"))}</button></footer>`;
  }
  _replaceHTML(result, content) { content.innerHTML = result; }
  static async save(event, form) {
    const pick = (pre) => [...form.querySelectorAll(`input[type=checkbox][name^="${pre}."]:checked:not(:disabled)`)].map(i => i.name.slice(pre.length + 1));
    await game.settings.set(MOD, "hiddenTabsGM", pick("gm").filter(id => id !== "settings").join(","));
    await game.settings.set(MOD, "hiddenTabsPlayers", pick("pl").join(","));
  }
}
