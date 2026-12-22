// Stand-in of Foundry v14's interface DOM (no real Foundry here), shared by the Node smoke test (jsdom)
// and the browser visual checks. It follows the v14 layout described in the project notes:
// #interface > #ui-left (#scene-controls, #scene-navigation, #players), #ui-middle (#ui-top, #ui-bottom > #hotbar),
// #ui-right (#chat-notifications, #sidebar > nav#sidebar-tabs + #sidebar-content).
// `full: true` adds stand-ins for the optional modules (Carousel, Party HUD, Simple Timekeeping, Boss Bar,
// Atmosphere Switcher, DFreds Effects Panel, Monk's Scene Navigation). Their DOM is approximate: when the real
// DOM matters, a diagnostic macro in a real world is the source of truth.

export const OPTIONAL_MODULES = [
  { id: "combat-tracker-dock", title: "Carousel Combat Tracker" },
  { id: "party-monitor-dock", title: "Party HUD" },
  { id: "simple-timekeeping", title: "Simple Timekeeping & Calendar" },
  { id: "bossbar", title: "Boss Bar" },
  { id: "atmosphere-switcher", title: "Atmosphere Switcher" },
  { id: "dfreds-effects-panel", title: "DFreds Effects Panel" },
  { id: "monks-scene-navigation", title: "Monk's Scene Navigation" },
];

const tab = (id, icon, active = false) =>
  `<li><button type="button" class="ui-control plain icon fa-solid ${icon}${active ? " active" : ""}" data-action="tab" data-tab="${id}" role="tab" aria-pressed="${active}" aria-label="${id[0].toUpperCase() + id.slice(1)}" data-tooltip="${id}"></button></li>`;
const ctrl = (icon, pressed = false) => `<li><button type="button" class="control ui-control layer icon fa-solid ${icon}" aria-pressed="${pressed}"></button></li>`;
const folder = (name, color, items) => `<li class="directory-item folder" data-folder-id="${name}">
  <header class="folder-header flexrow" ${color ? `style="background-color: ${color};"` : ""}><h3 class="noborder"><i class="fa-solid fa-folder-open fa-fw"></i> ${name}</h3></header>
  <ol class="subdirectory">${items}</ol></li>`;
const entry = (name, id = name) => `<li class="directory-item entry document actor" data-entry-id="${id}"><img class="thumbnail" src="data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='40' height='40'><rect width='40' height='40' fill='%23887766'/></svg>" alt=""><a class="entry-name">${name}</a></li>`;

// Scene navigation as Foundry v14.371 really builds it (from a diagnostic in a real world): the open/close arrow
// first, then #scene-navigation-viewed, #scene-navigation-active, #scene-navigation-inactive, all direct children;
// .expanded on the nav while the list is open. Monk's Scene Navigation (full run) wraps the list in .inactive-container.
const navScene = (name, cls, id, icons = '<i class="icon fa-solid fa-eye-slash" aria-label="Hidden"></i>') =>
  `<li class="ui-control flexrow scene${cls}" data-scene-id="${id}" data-action="viewScene" draggable="true"><span class="ellipsis">${name}</span><span class="icons flexrow">${icons}</span></li>`;
export function sceneNav({ full = false, expanded = false } = {}) {
  const others = ["0. Trapped in the Tropics Landing Page — an unusually long scene name for testing", "Scene: Pelican Island", "Token Library", "Map Front B", "Below Deck", "Skull Reef"]
    .map((n, i) => navScene(n, "", `s${i + 2}`)).join("");
  const inactive = `<menu id="scene-navigation-inactive" class="scene-navigation-menu flexcol"${full ? ' style="position:absolute;inset:0;background:rgba(255,255,255,.5)"' : ""}>${others}</menu>`;
  return `<nav id="scene-navigation" class="faded-ui flexcol${expanded ? " expanded" : ""}">
    <a id="scene-navigation-expand" class="ui-control" data-action="toggleExpand" aria-label="Expand Navigation"><i class="fa-solid fa-caret-down" inert></i></a>
    <menu id="scene-navigation-viewed" class="scene-navigation-menu flexcol"><li class="ui-control flexrow scene view" data-scene-id="s0" data-action="viewScene"><span class="ellipsis">Scene: "Gribbet Town"</span>
      <ul class="scene-players"><li class="scene-player" style="--color-bg: #661414; --color-border: #cc2828" aria-label="GM">G</li></ul>
      <span class="icons flexrow"><i class="icon fa-solid fa-eye" aria-label="Viewing"></i><i class="icon fa-solid fa-bullseye" aria-label="Active"></i></span></li></menu>
    <menu id="scene-navigation-active" class="scene-navigation-menu flexcol">${full ? navScene("The Drowned Coast", " active", "s1", '<i class="icon fa-solid fa-bullseye"></i>') : ""}</menu>
    ${full ? `<div class="inactive-container">${inactive}</div>` : inactive}
  </nav>`;
}

/* a simplified TokenDocument.getTrackedAttributes(data): objects with value+max are bars, other numbers are values */
export function fakeTrackedAttributes(data) {
  const bar = [], value = [];
  const walk = (o, path) => { for (const [k, v] of Object.entries(o ?? {})) { const p = [...path, k];
    if (v && typeof v === "object" && !Array.isArray(v)) { if (typeof v.value === "number" && typeof v.max === "number") bar.push(p); else walk(v, p); }
    else if (typeof v === "number") value.push(p); } };
  walk(data, []);
  return { bar, value };
}

export function foundryDOM({ full = false, actors = [], users = [], expanded = false } = {}) {
  const players = users.map(u => `<li class="player${u.self ? " self" : ""}" data-user-id="${u.id}"><span class="player-active" style="--player-color:${u.color}"></span><span class="player-name">${u.name}${u.isGM ? " [GM]" : ""}</span></li>`).join("");
  const chat = `<section id="chat" class="tab sidebar-tab chat-sidebar active" data-tab="chat">
      <div class="chat-scroll"><ol class="chat-log plain">
        <li class="chat-message message flexcol" data-message-id="m1"><header class="message-header flexrow"><h4 class="message-sender">Gamemaster</h4><span class="message-metadata"><time class="message-timestamp">2m ago</time><a class="message-delete" data-action="deleteMessage" aria-label="Delete"><i class="fa-solid fa-trash"></i></a></span></header><div class="message-content"><p>The fog lifts. A ship's lantern blinks twice off the starboard bow.</p></div></li>
        <li class="chat-message message flexcol" data-message-id="m3"><header class="message-header flexrow"><h4 class="message-sender">Captain Vex</h4><span class="message-metadata"><time class="message-timestamp">1m ago</time><a class="message-delete" data-action="deleteMessage" aria-label="Delete"><i class="fa-solid fa-trash"></i></a></span></header><div class="message-content"><form class="roll-card standin-system-card"><div class="card-title">Spirit</div><div class="outcome"><div class="roll-title"><span>1d20 + Spirit</span></div><div class="roll-result"><span>1 + 0 = 1</span></div></div></form></div></li>
        <li class="chat-message message flexcol" data-message-id="m4"><header class="message-header flexrow"><h4 class="message-sender">Old Marrow</h4><span class="message-metadata"><time class="message-timestamp">now</time><a class="message-delete" data-action="deleteMessage" aria-label="Delete"><i class="fa-solid fa-trash"></i></a></span></header><div class="message-content"><span class="flavor-text">Attack with a cutlass</span><div class="dice-roll"><div class="dice-result"><div class="dice-formula">1d20 + 3</div><h4 class="dice-total">21</h4></div></div></div></li>
        <li class="chat-message message flexcol blind" data-message-id="m5"><header class="message-header flexrow"><h4 class="message-sender">Gamemaster</h4><span class="message-metadata"><time class="message-timestamp">now</time><a class="message-delete" data-action="deleteMessage" aria-label="Delete"><i class="fa-solid fa-trash"></i></a></span></header><div class="message-content"><span class="flavor-text">Hidden roll: the reef</span><div class="dice-roll"><div class="dice-result"><div class="dice-formula">1d20</div><h4 class="dice-total fumble">1</h4></div></div></div></li>
        <li class="chat-message message flexcol whisper" data-message-id="m2"><header class="message-header flexrow"><h4 class="message-sender">Player One</h4><span class="message-metadata"><time class="message-timestamp">1m ago</time><a class="message-delete" data-action="deleteMessage" aria-label="Delete"><i class="fa-solid fa-trash"></i></a></span></header><div class="message-content"><p>(whisper) I keep my hand on my pistol.</p></div></li>
      </ol></div>
      <div class="chat-form"><div id="chat-controls"><div id="message-modes" class="split-button"><button type="button" class="ui-control icon fa-solid fa-globe active" aria-pressed="true"></button><button type="button" class="ui-control icon fa-solid fa-mask"></button></div><div class="control-buttons"><button type="button" class="ui-control icon fa-solid fa-dice-d20"></button></div></div>
      <textarea id="chat-message" placeholder="Message"></textarea></div></section>`;
  const actorsTab = `<section id="actors" class="tab sidebar-tab directory actors-sidebar flexcol" data-tab="actors">
      <header class="directory-header"><div class="header-actions action-buttons flexrow"><button type="button" class="create-entry"><i class="fa-solid fa-user"></i> Create Actor</button><button type="button" class="create-folder"><i class="fa-solid fa-folder"></i> Create Folder</button></div>
      <search><input type="search" name="search" placeholder="Search Actors"><button type="button" class="inline-control icon fa-solid fa-arrow-up-short-wide"></button></search></header>
      <ol class="directory-list">
        ${folder("Crew", "rgb(28, 108, 160)", entry("Captain Vex") + entry("Old Marrow"))}
        ${folder("Monsters", "rgb(170, 30, 40)", entry("Bone Shark"))}
        ${folder("Uncoloured", "", entry("Harbour Guard"))}
        ${entry("Lone Drifter")}
      </ol></section>`;
  const iface = `
  <section id="ui-left" class="faded-ui">
    <div id="ui-left-column-1">
      <div id="scene-controls"><menu id="scene-controls-layers" class="flexcol">${ctrl("fa-user", true)}${ctrl("fa-ruler")}${ctrl("fa-lightbulb")}${ctrl("fa-block-brick")}${ctrl("fa-music")}</menu>
      <menu id="scene-controls-tools" class="flexcol">${ctrl("fa-expand", true)}${ctrl("fa-bullseye")}</menu></div>
    </div>
    <div id="ui-left-column-2">
      ${sceneNav({ full, expanded })}
      <aside id="players" class="faded-ui"><ol id="players-active" class="players-list">${players}</ol><ol id="players-inactive" class="players-list"></ol>
        <div id="performance-stats" class="flexrow"><label>Latency</label><span>34ms</span><label>FPS</label><span>60</span></div></aside>
    </div>
  </section>
  <section id="ui-middle">
    <header id="ui-top">${full ? `
      <div id="simple-timekeeping" class="simple-timekeeping application"><div class="content"><nav class="controls">
        <div class="controls-left"><button type="button" class="ui-control icon fa-solid fa-backward" data-action="rewind"></button><button type="button" class="ui-control icon fa-solid fa-play" data-action="play"></button></div>
        <div class="inner-nav-wrapper"><div id="date-time-text">10:42</div><div id="full-date">3rd of Low Tide, 1712</div></div>
        <div class="controls-right"><button type="button" class="ui-control icon fa-solid fa-forward" data-action="advance"></button><button type="button" class="ui-control icon fa-solid fa-calendar" data-action="open-calendar"></button></div>
      </nav><div id="moon-phase">Waxing gibbous</div><div id="weather">Light rain</div><div id="events" class="collapsed"><nav><input type="search" placeholder="Search events"></nav><ol id="events-list"></ol></div></div></div>` : ""}</header>
    <div id="ui-bottom"><div id="hotbar" class="flexrow">
      <nav id="action-bar" class="flexrow">${Array.from({ length: 10 }, (_, i) => `<li class="slot${i > 2 ? " open" : ""}" data-slot="${i + 1}"><span class="key">${(i + 1) % 10}</span></li>`).join("")}</nav>
      <menu class="hotbar-controls flexcol"><li><button type="button" class="ui-control icon fa-solid fa-lock"></button></li><li><button type="button" class="ui-control icon fa-solid fa-trash"></button></li></menu>
      <nav id="hotbar-page-controls" class="flexcol"><button type="button" class="icon fa-solid fa-caret-up"></button><span class="hotbar-page-number">1</span><button type="button" class="icon fa-solid fa-caret-down"></button></nav>
    </div></div>
  </section>
  <section id="ui-right">
    <div id="ui-right-column-1"><div id="chat-notifications"></div></div>
    <aside id="sidebar" class="app sidebar expanded">
      <nav id="sidebar-tabs" class="tabs"><menu class="flexrow">
        ${tab("chat", "fa-comments", true)}${tab("combat", "fa-swords")}${tab("scenes", "fa-map")}${tab("actors", "fa-users")}${tab("items", "fa-suitcase")}${tab("journal", "fa-book-open")}${tab("tables", "fa-th-list")}${tab("cards", "fa-cards")}${tab("playlists", "fa-music")}${tab("compendium", "fa-atlas")}${tab("settings", "fa-cogs")}
        <li><button type="button" class="ui-control plain icon fa-solid fa-caret-right" data-action="toggleState"></button></li>
      </menu>${full ? partyDock(actors) : ""}</nav>
      <div id="sidebar-content" class="expanded">${chat}${actorsTab}</div>
    </aside>
  </section>`;
  const extras = full ? `
  <div id="combat-dock" class="combat-dock-wrap" style="display:none"><div class="combat-dock"><div class="buttons-container"><button type="button" class="ui-control icon fa-solid fa-arrow-left"></button><button type="button" class="ui-control icon fa-solid fa-arrow-right"></button></div>
    <div class="combatant-portrait active" style="width:100px;height:150px;background:#455"></div><div class="combatant-portrait" style="width:100px;height:150px;background:#544"></div></div></div>
  <div id="boss-bar" class="application"><header class="window-header"></header><section class="window-content"><div class="bar-list-item"><span class="bar-name">The Kraken</span>
    <div class="boss-bar-container classic" style="height:18px;background:#300"><div class="bar-component bar-bar" style="width:62%;height:100%;background:#a22;border-right:2px solid #fff"></div></div></div></section></div>
  <div id="effects-panel" style="position:fixed;top:60px;right:300px;width:40px;height:40px;background:#334"></div>` : "";
  return { iface, extras };
}

function partyDock(actors) {
  const members = actors.map(a => `<div class="party-member-wrapper" style="background-image:linear-gradient(45deg,#203040,#405060)"><div class="party-member" data-actor-id="${a.id}" style="background-image:linear-gradient(160deg,#6a7d8c,#2d3a44)"><div class="overlay-ui-container"></div></div></div>`).join("");
  return `<div id="party-monitor-dock" class="application"><div class="party-monitor-dock"><div class="corner"></div>
    <div class="size-controls"><button type="button" data-action="decrease" data-tooltip="Smaller"><i class="fa-solid fa-minus"></i></button><button type="button" data-action="increase" data-tooltip="Bigger"><i class="fa-solid fa-plus"></i></button></div>
    <div id="party-container"><div class="party-member-actors">${members}</div></div></div></div>`;
}

/* two fake game systems with different data shapes: the module must work with both and know neither */
export const FAKE_SYSTEMS = {
  "test-system-alpha": {
    bar1: "attributes.hp", bar2: "attributes.power",
    data: (i) => ({ attributes: { hp: { value: 7 - i, max: 10 }, power: { value: 2 + i, max: 5 } }, details: { level: 3 + i } }),
  },
  "test-system-beta": {
    bar1: "health", bar2: "",
    data: (i) => ({ health: 12 - 3 * i, maxHealth: 12, luck: i + 1, gear: ["rope", "lantern"] }),
  },
};
export function fakeActors(systemId) {
  const sys = FAKE_SYSTEMS[systemId] ?? FAKE_SYSTEMS["test-system-alpha"];
  return ["Captain Vex", "Old Marrow", "Sly Annet"].map((name, i) => ({
    id: `actor${i}`, name, type: "character", system: sys.data(i),
    prototypeToken: { bar1: { attribute: sys.bar1 || null }, bar2: { attribute: sys.bar2 || null } },
  }));
}
export const fakeUsers = (isGM) => [
  { id: "user1", name: isGM ? "Gamemaster" : "Player One", isGM, active: true, color: { css: "#c8a040" }, self: true },
  { id: "user2", name: isGM ? "Player One" : "Gamemaster", isGM: !isGM, active: true, color: { css: "#4a8fd0" } },
  { id: "user3", name: "Player Two", isGM: false, active: false, color: { css: "#9a4ad0" } },
];
