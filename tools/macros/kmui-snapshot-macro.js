/* Khitan's Multiverse UI — snapshot (read-only diagnostic macro)
   Records how the interface really looks in this world, so a new version can be compared with the old one.
   It changes nothing in the world: it only looks, opens the sidebar tabs and the two dropdowns for a moment,
   then puts everything back as it was and saves a text file (kmui-snapshot-<theme>-<version>.txt).
   How to use: open one journal entry (ideally with headings, a table and a secret block) and have a few chat
   messages with dice rolls, then run this macro. Run it once per theme. */
(async () => {
  const MOD = "khitans-multiverse-ui";
  const wait = (ms) => new Promise(r => setTimeout(r, ms));
  const frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const out = [];
  const mod = game.modules.get(MOD);
  const themeId = (() => { try { return game.settings.get(MOD, "theme"); } catch (e) { return "?"; } })();
  const on = document.body.classList.contains("kmui");
  ui.notifications.info("KMUI snapshot: recording, please don't click for a few seconds…");

  /* ---------- header */
  const active = [...game.modules.values()].filter(m => m.active).map(m => `${m.id}@${m.version ?? ""}`);
  out.push(`#KMUI-SNAPSHOT 1`);
  out.push(`#module ${mod?.version} · theme ${themeId} · on ${on} · Foundry ${game.version} · system ${game.system.id}@${game.system.version} · GM ${game.user.isGM} · ${innerWidth}x${innerHeight} · body ${document.body.className}`);
  out.push(`#modules ${active.join(" ")}`);

  /* ---------- helpers */
  const PROPS = ["display", "position", "z-index", "opacity", "visibility", "overflow-x", "overflow-y", "transform", "translate", "rotate",
    "margin", "padding", "border-top", "border-right", "border-bottom", "border-left", "border-radius", "outline",
    "background-color", "background-image", "background-size", "background-position", "background-repeat", "background-clip",
    "box-shadow", "color", "font-family", "font-size", "font-weight", "font-style", "line-height", "letter-spacing", "text-transform",
    "text-shadow", "text-align", "text-decoration-line", "white-space", "text-overflow", "filter", "backdrop-filter", "clip-path",
    "gap", "flex-direction", "flex-wrap", "flex-grow", "flex-shrink", "flex-basis", "justify-content", "align-items", "align-self", "order",
    "grid-template-columns", "grid-template-rows", "grid-row", "grid-column", "pointer-events", "cursor", "isolation",
    "accent-color", "list-style-type", "container-type", "max-width", "max-height", "min-width", "min-height", "box-sizing", "content"];
  const PSEUDO_PROPS = ["content", "display", "position", "width", "height", "top", "left", "right", "bottom", "inset", "transform", "rotate",
    "background-color", "background-image", "background-size", "border-top", "border-right", "border-bottom", "border-left", "border-radius",
    "box-shadow", "color", "font-family", "font-size", "opacity", "z-index", "filter", "clip-path"];
  const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
  const short = (v) => { v = String(v ?? "").split(location.origin).join(""); return v.length > 90 ? `#h${hash(v)}/${v.length}` : v; };
  const idOk = (id) => id && !/^\d|[^\w-]/.test(id) && !/^(kmui-pc-list|ui-id)/.test(id);
  const keyOf = (el) => {
    const parts = [];
    for (let e = el; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
      if (idOk(e.id)) { parts.unshift(`#${e.id}`); break; }
      const same = e.parentElement ? [...e.parentElement.children].filter(c => c.tagName === e.tagName) : [e];
      parts.unshift(`${e.tagName.toLowerCase()}${same.length > 1 ? ":" + (same.indexOf(e) + 1) : ""}`);
    }
    return parts.join(">");
  };
  const seen = new Set();
  let count = 0;
  const LIMIT = 6000;
  function record(el, tag) {
    if (count >= LIMIT || !el?.getBoundingClientRect) return;
    const key = keyOf(el);
    if (seen.has(tag + key)) return;
    seen.add(tag + key); count++;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const vals = PROPS.map(p => `${p}=${short(cs.getPropertyValue(p))}`).join(";");
    out.push(`E|${tag}|${key}|${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)},${Math.round(r.height)}|${vals}`);
    for (const ps of ["::before", "::after"]) {
      const p = getComputedStyle(el, ps);
      const c = p.getPropertyValue("content");
      if (!c || c === "none" || c === "normal") continue;
      out.push(`P|${tag}|${key}${ps}|${PSEUDO_PROPS.map(n => `${n}=${short(p.getPropertyValue(n))}`).join(";")}`);
    }
  }
  function recordTree(root, tag, max = 1500) {
    if (!root) return;
    let n = 0;
    const walk = (el) => {
      if (n++ > max || el.closest?.("canvas") || el.tagName === "CANVAS") return;
      if (el instanceof SVGElement && el.tagName.toLowerCase() !== "svg") return;
      record(el, tag);
      /* long lists: the first 25 rows are enough */
      const kids = [...el.children];
      for (const k of (kids.length > 40 ? kids.slice(0, 25) : kids)) walk(k);
    };
    walk(root);
  }

  /* ---------- which of our selectors match something (over every state below) */
  const ours = ["kmui-css", "kmui-theme-css"].map(id => document.getElementById(id)?.sheet).filter(Boolean);
  const selCount = new Map();
  const ourRules = [];
  const collect = (rules, ctx, file) => { for (const r of rules) {
    if (r.cssRules && !(r instanceof CSSStyleRule)) collect(r.cssRules, ctx + (r.name ? `@layer ${r.name} ` : r.conditionText ? `@${r.conditionText} ` : ""), file);
    else if (r.selectorText) for (const s of r.selectorText.split(/,(?![^(]*\))/)) ourRules.push({ file, sel: s.trim() });
  } };
  for (const sh of ours) { try { collect(sh.cssRules, "", sh.ownerNode.id); } catch (e) { out.push(`#error reading ${sh.ownerNode?.id}: ${e.message}`); } }
  const testable = (s) => s.replace(/::?(before|after|placeholder|marker|selection|-webkit-[\w-]+)\b/g, "")
    .replace(/:(hover|focus|focus-visible|focus-within|active|visited|disabled|checked)\b/g, "").trim() || "*";
  function countSelectors() {
    for (const { file, sel } of ourRules) {
      const k = `${file}§${sel}`;
      let n = 0; try { n = document.querySelectorAll(testable(sel)).length; } catch (e) { n = -1; }
      selCount.set(k, Math.max(selCount.get(k) ?? 0, n));
    }
  }

  /* ---------- states */
  const tabBtn = (id) => document.querySelector(`#sidebar-tabs [data-tab="${id}"]`);
  const startTab = document.querySelector("#sidebar-tabs [data-tab].active, #sidebar-tabs [data-tab][aria-pressed='true']")?.dataset.tab;
  const collapsed = document.querySelector("#sidebar")?.classList.contains("collapsed");

  /* 1. as it is now: the whole interface, our frame, every open window, the chat */
  await frame();
  record(document.body, "base");
  recordTree(document.getElementById("kmui-frame-layer"), "base", 400);
  recordTree(document.getElementById("interface"), "base", 3000);
  for (const app of document.querySelectorAll(".application:not(#interface *), #players, #hud, #tooltip, #notifications")) recordTree(app, "base", 1500);
  countSelectors();

  /* 2. players dropdown open */
  const pb = document.getElementById("kmui-players-btn");
  if (pb) { pb.click(); await frame(); recordTree(document.getElementById("players"), "players", 300); countSelectors(); pb.click(); await frame(); }

  /* 3. scene list open */
  const nav = document.getElementById("scene-navigation"), exp = document.getElementById("scene-navigation-expand");
  if (nav && exp && !nav.classList.contains("expanded")) {
    exp.click(); await wait(250); await frame();
    recordTree(nav, "scenes", 400); countSelectors();
    if (nav.classList.contains("expanded")) { exp.click(); await wait(250); }
  }

  /* 4. every sidebar tab */
  if (collapsed) { document.querySelector("#sidebar-tabs [data-action='toggleState']")?.click(); await wait(300); }
  for (const b of document.querySelectorAll("#sidebar-tabs [data-tab]")) {
    const id = b.dataset.tab;
    b.click(); await wait(300); await frame();
    recordTree(document.querySelector(`#sidebar-content > .sidebar-tab.active, #sidebar-content > #${CSS.escape(id)}`), `tab-${id}`, 600);
    recordTree(document.getElementById("sidebar-tabs"), `tab-${id}`, 120);
    countSelectors();
  }
  if (startTab) { tabBtn(startTab)?.click(); await wait(300); }
  if (collapsed) { document.querySelector("#sidebar-tabs [data-action='toggleState']")?.click(); await wait(300); }
  await frame();

  /* ---------- selector report */
  out.push(`#selectors ${ourRules.length}`);
  for (const [k, n] of selCount) out.push(`S|${n}|${k}`);

  /* ---------- vocabulary of Foundry's, the system's and the other modules' stylesheets */
  const vocab = new Set();
  const grab = (rules) => { for (const r of rules) { if (r.cssRules && !(r instanceof CSSStyleRule)) grab(r.cssRules); if (r.selectorText) for (const t of r.selectorText.match(/[.#][\w-]+/g) ?? []) vocab.add(t); if (r.cssRules && r instanceof CSSStyleRule) grab(r.cssRules); } };
  for (const sh of document.styleSheets) {
    if (ours.includes(sh)) continue;
    try { grab(sh.cssRules); } catch (e) { out.push(`#unreadable ${sh.href ?? sh.ownerNode?.id ?? "inline"}`); }
  }
  const ourTokens = new Set(ourRules.flatMap(r => r.sel.match(/[.#][\w-]+/g) ?? []).filter(t => !/kmui/.test(t)));
  out.push(`#tokens not in any other stylesheet and not in the page:`);
  for (const t of [...ourTokens].sort()) {
    if (vocab.has(t)) continue;
    let inPage = false; try { inPage = !!document.querySelector(t); } catch (e) {}
    if (!inPage) out.push(`T|${t}`);
  }

  out.push(`#end ${count} elements`);
  const save = foundry.utils?.saveDataToFile ?? globalThis.saveDataToFile;
  save(out.join("\n"), "text/plain", `kmui-snapshot-${themeId}-${mod?.version}.txt`);
  ui.notifications.info(`KMUI snapshot saved (${count} elements). Send the file in the chat.`);
})().catch(e => { console.error("kmui snapshot |", e); ui.notifications.error("KMUI snapshot failed: see F12 → Console"); });
