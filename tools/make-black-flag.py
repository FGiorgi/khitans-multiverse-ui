"""Derive styles/themes/grim-pirate.css from wood-parchment.css (same selectors, new look).
Usage: python3 -I make_black_flag.py <module-dir>"""
import re, sys, pathlib

root = pathlib.Path(sys.argv[1])
src = (root / "styles/themes/wood-parchment.css").read_text()
lines = src.split("\n")

def find(pat, start=0):
    for i in range(start, len(lines)):
        if pat in lines[i]:
            return i
    raise SystemExit("marker not found: " + pat)

tok_start = find("/* ------------------------------------------------------------------ tokens */")
tok_end = find("}", tok_start)
top_bar = find("/* ------------------------------------------------------------------ top bar */")
j_start = find("/* ------------------------------------------------------------------ journals: the window")
j_end = find("/* tooltip, context menu, notifications */")
c_start = find("/* ------------------------------------------------------------------ chat cards: Foundry's own roll pieces")

HEADER = r'''/* =====================================================================
   Khitan's Multiverse UI — theme: Black Flag.
   A grim pirate look: tarred black planks, tarnished brass, rope, bone-white text, blood-red accents.
   Dark windows; journal pages and chat cards on aged bone paper (most written content expects a light page).
   Same selectors as styles/core.css (the shared layout), loaded right after it; only the chosen theme loads.
   Fonts: IM Fell English / IM Fell English SC (SIL Open Font License, fonts/OFL-IMFellEnglish.txt),
   Pirata One for big journal titles (SIL Open Font License, fonts/OFL-PirataOne.txt).
   Signika comes from Foundry. The boards, the title sign and the props are drawn by scripts/themes/grim-pirate.js.
   ===================================================================== */

/* IM Fell has one weight: the same file is declared for bold too, so browsers don't smear a fake bold */
@font-face { font-family: "KMUI IM Fell English"; font-weight: 400; font-style: normal; src: url(../../fonts/im-fell-english-latin-400-normal.woff2) format("woff2"); font-display: swap; }
@font-face { font-family: "KMUI IM Fell English"; font-weight: 700; font-style: normal; src: url(../../fonts/im-fell-english-latin-400-normal.woff2) format("woff2"); font-display: swap; }
@font-face { font-family: "KMUI IM Fell English"; font-weight: 400 700; font-style: italic; src: url(../../fonts/im-fell-english-latin-400-italic.woff2) format("woff2"); font-display: swap; }
@font-face { font-family: "KMUI IM Fell English SC"; font-weight: 400 700; src: url(../../fonts/im-fell-english-sc-latin-400-normal.woff2) format("woff2"); font-display: swap; }
/* Pirata One: only for big journal titles (window title, journal name, h1) */
@font-face { font-family: "KMUI Pirata One"; font-weight: 400 700; src: url(../../fonts/pirata-one-latin-400-normal.woff2) format("woff2"); font-display: swap; }
'''

TOKENS = r'''/* ------------------------------------------------------------------ tokens
   The names are shared by every theme. In Black Flag: "wood" = tarred planks, "gold" = tarnished brass,
   "paper" / "card" = dark tar panels (bone paper inside journals and chat cards, see the paper scope below),
   "ink" = text on those panels, "teal" = the accent, here blood red. */
body.kmui {
  --kmui-wood: #2a221d; --kmui-wood-hi: #3b312a; --kmui-wood-lo: #1d1814; --kmui-wood-deep: #120e0b;
  --kmui-gold-hi: #d6b468; --kmui-gold: #a88a4a; --kmui-gold-lo: #5f4c25;
  --kmui-paper: #1e1916; --kmui-paper-2: #28211c; --kmui-paper-line: #4d3f2e; --kmui-card: rgba(26, 21, 18, .95);
  --kmui-ink: #ebe2cb; --kmui-ink-soft: #c2b69c;
  --kmui-on-wood: #efe6cf; --kmui-on-wood-dim: #cfc1a1;
  --kmui-teal: #8e1b1b; --kmui-teal-hi: #d8372b; --kmui-teal-lo: #5c0f0f; --kmui-teal-ink: #e0b864;
  --kmui-amber: #c08a2a;
  --kmui-glass: rgba(14, 11, 9, .74);
  --kmui-title-font: "KMUI IM Fell English SC", "KMUI IM Fell English", Georgia, serif;
  --kmui-head-font: "KMUI IM Fell English", Georgia, serif;
  --kmui-body-font: "Signika", "Segoe UI", sans-serif;
  /* tarred planks: dark grain, a seam every 15px, a faint sheen on top */
  --kmui-wood-bg: linear-gradient(180deg, rgba(255, 240, 215, .06), transparent 45%, rgba(0, 0, 0, .3)),
    repeating-linear-gradient(180deg, transparent 0 14px, rgba(0, 0, 0, .55) 14px 15px, rgba(255, 240, 215, .05) 15px 16px),
    url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='900' height='120'><filter id='g'><feTurbulence type='fractalNoise' baseFrequency='0.006 0.3' numOctaves='3' seed='11'/><feColorMatrix values='0 0 0 0 0.02  0 0 0 0 0.015  0 0 0 0 0.01  0 0 0 2.4 -0.8'/></filter><rect width='100%' height='100%' filter='url(%23g)'/></svg>"),
    #2a221d;
}

/* ------------------------------------------------------------------ bone paper: journals and chat cards
   Written content (journal pages, chat cards) sits on aged bone paper with dark ink. The same names are
   simply redefined inside them, so every rule below that uses them follows. */
body.kmui :is(.sheet.journal-entry, .journal-entry-page.sheet, .application.image-popout, .chat-message) {
  --kmui-paper: #e9e1cb; --kmui-paper-2: #ddd3ba; --kmui-paper-line: #b3a07c; --kmui-card: rgba(236, 228, 208, .97);
  --kmui-ink: #231b16; --kmui-ink-soft: #54463a;
  --kmui-teal-ink: #8a1a1a; --kmui-teal-lo: #6e1212; --kmui-gold: #8f7440;
  --kmui-wood-deep: #1c1511; --kmui-wood-lo: #3a2c22;
}
'''

# colours on dark surfaces (most of the interface)
DARK = [
    (r"rgba\(17, 150, 142, (\.\d+)\)", lambda m: f"rgba(200, 38, 30, {m.group(1)})"),
    (r"rgba\(65, 249, 241, (\.\d+)\)", lambda m: f"rgba(216, 55, 43, {m.group(1)})"),
    (r"rgba\(10, 95, 90, \.6\)", "rgba(110, 16, 16, .7)"),
    (r"rgba\(208, 162, 77, (\.\d+)\)", lambda m: f"rgba(168, 138, 74, {m.group(1)})"),
    (r"rgba\(248, 226, 162, (\.\d+)\)", lambda m: f"rgba(214, 180, 104, {m.group(1)})"),
    (r"rgba\(122, 78, 45, \.94\)", "rgba(44, 36, 30, .95)"),
    (r"rgba\(90, 56, 32, \.94\)", "rgba(26, 21, 18, .95)"),
    (r"rgba\(122, 78, 45, (\.\d+)\)", lambda m: f"rgba(255, 240, 215, {float(m.group(1)) * .6:.2f})".replace("0.", ".")),
    (r"rgba\(74, 46, 27, \.97\)", "rgba(38, 31, 26, .97)"),
    (r"rgba\(52, 31, 17, \.97\)", "rgba(20, 16, 13, .97)"),
    (r"rgba\(255, 250, 238, \.88\)", "rgba(22, 18, 15, .86)"),
    (r"rgba\(205, 180, 138, (\.\d+)\)", lambda m: f"rgba(120, 98, 60, {m.group(1)})"),
    (r"rgba\(255, 230, 190, \.16\)", "rgba(255, 240, 215, .06)"),
    (r"rgba\(255, 235, 200, \.14\)", "rgba(255, 240, 215, .07)"),
    (r"rgba\(255, 235, 190, \.22\)", "rgba(255, 240, 215, .1)"),
    (r"rgba\(255, 230, 180, \.18\)", "rgba(255, 240, 215, .08)"),
    (r"rgba\(255, 230, 180, \.15\)", "rgba(255, 240, 215, .07)"),
    (r"rgba\(240, 210, 140, \.55\)", "rgba(190, 44, 36, .85)"),
    (r"rgba\(20, 12, 6, \.26\)", "rgba(0, 0, 0, .35)"),
    (r"rgba\(60, 35, 10, \.3\)", "rgba(0, 0, 0, .4)"),
    (r"rgba\(255, 255, 255, \.6\)", "rgba(255, 240, 215, .08)"),
    (r"rgba\(255, 252, 244, \.9\)", "rgba(10, 8, 7, .5)"),
    # sidebar ribbons: black cloth in three shades, blood red when open
    (r"#6b2f26, #8a3d30", "#161211, #241e1b"), (r"#2f4a3a, #3e6450", "#1b1614, #2b2421"), (r"#5a4524, #7c5f30", "#131010, #211b19"),
    (r"#0f7d76, #17a89f", "#6e1414, #9b2222"), (r"#4a3020, #6a4a30", "#0e0b0a, #1c1715"),
    (r"#2fc9bf", "#b3261e"), (r"#0f7d75", "#a82222"), (r"#084b47", "#3d0909"),
    (r"#fffaf0, #efe2c4", "#3a312b, #221c18"),
    (r"#fffaf0", "#2e2621"), (r"#3a2a1a", "#ebe2cb"), (r"#9a7646", "#7a6233"),
    (r"#6b5640", "#b9ad94"), (r"#7a6650", "#a89c84"), (r"#8a6d4a", "#b49a6a"), (r"#8a7a66", "#8f846f"),
    (r"#f6ead0", "#efe6cf"), (r"#8a5a0c", "#d9a54a"), (r"#6b2f26", "#b3261e"),
    (r"#7a4e2d", "#2a221d"),
]
# colours on bone paper (journals, chat roll pieces)
PAPER = [
    (r"rgba\(17, 150, 142, (\.\d+)\)", lambda m: f"rgba(142, 27, 27, {m.group(1)})"),
    (r"rgba\(208, 162, 77, (\.\d+)\)", lambda m: f"rgba(150, 120, 62, {m.group(1)})"),
    (r"rgba\(122, 78, 45, (\.\d+)\)", lambda m: f"rgba(60, 45, 35, {m.group(1)})"),
    (r"rgba\(90, 56, 32, (\.\d+)\)", lambda m: f"rgba(40, 30, 22, {m.group(1)})"),
    (r"rgba\(205, 180, 138, (\.\d+)\)", lambda m: f"rgba(150, 132, 100, {m.group(1)})"),
    (r"rgba\(255, 255, 255, \.6\)", "rgba(255, 255, 255, .35)"),
    (r"#fbf6e8", "#f1ead8"), (r"#f1e6cc", "#ddd2b8"), (r"#f3e9d0", "#e6dcc4"),
    (r"rgba\(255, 252, 244, \.9\)", "rgba(244, 237, 219, .95)"),
    (r"#fffaf0, #efe2c4", "#f4eddb, #ddd0b2"), (r"#9a7646", "#8a7448"),
    (r"#fffaf0", "#f4eddb"), (r"#7a4e18", "#6a5220"), (r"#3a2a1a", "#2a201a"),
]

def remap(text, table):
    for pat, rep in table:
        text = re.sub(pat, rep, text, flags=re.I)
    return text

def dark_fixes(text):
    # accent used as a fill behind white text: the red, not the brass "accent ink"
    text = text.replace("background: var(--kmui-teal-ink)", "background: var(--kmui-teal)")
    text = text.replace("var(--kmui-teal-ink) 60%", "var(--kmui-teal) 60%")
    # dark-red text would vanish on tar: active items use brass instead
    text = text.replace("color: var(--kmui-teal-lo)", "color: var(--kmui-gold-hi)")
    text = text.replace("color: var(--kmui-teal-lo) !important", "color: var(--kmui-gold-hi) !important")
    # table headings in windows: brass, not dark plank brown
    text = text.replace("color: var(--kmui-wood-lo)", "color: var(--kmui-gold-hi)")
    return text

body_dark_a = "\n".join(lines[top_bar:j_start])
journal = "\n".join(lines[j_start:j_end])
body_dark_b = "\n".join(lines[j_end:c_start])
chat = "\n".join(lines[c_start:])

out = HEADER + "\n" + TOKENS + "\n" + dark_fixes(remap(body_dark_a, DARK)) + "\n" + remap(journal, PAPER) + "\n" \
    + dark_fixes(remap(body_dark_b, DARK)) + "\n" + remap(chat, PAPER) + "\n"

EXTRAS = r'''
/* =====================================================================
   Black Flag only: shapes and depth on top of the shared looks above
   ===================================================================== */
/* the user's colour dot in the scene row: dark ink on a light mix of the colour (the ink token is bone here) */
body.kmui #scene-navigation .scene-player { color: #231b16; }
/* chat mode buttons and the dice button: tar, brass edge (Foundry's dark scheme draws them flat) */
body.kmui #chat-controls button:not(.active):not([aria-pressed="true"]) { background: rgba(10, 8, 7, .7); border: 1px solid var(--kmui-gold-lo); color: var(--kmui-on-wood); }
/* the title: painted on the boards, slightly worn */
body.kmui #kmui-title .kmui-title-text { color: #efe6cf; text-shadow: 0 1px 0 #000, 0 0 6px rgba(0, 0, 0, .9), 0 -1px 0 rgba(120, 20, 16, .6); }

/* ---------------- sidebar tabs: torn black flags (painted cloth, assets/grim-pirate/flag-*.webp) hanging from a spar */
body.kmui #sidebar-tabs::before { content: ""; position: absolute; left: -8px; right: -6px; top: -6px; height: 9px; z-index: 3; pointer-events: none;
  border-radius: 5px; background: var(--kmui-wood-bg); border: 1px solid #050404;
  box-shadow: inset 0 1px 0 rgba(255, 240, 215, .14), 0 3px 4px rgba(0, 0, 0, .7);
}
body.kmui #sidebar-tabs > menu > li > :is(button, a) {
  color: #e9dfc6; text-shadow: 0 1px 2px #000, 0 0 4px #000;
  background: url("../../assets/grim-pirate/flag-1.webp") 50% 0 / 100% 100% no-repeat;
  clip-path: none; filter: drop-shadow(1px 3px 2px rgba(0, 0, 0, .75));
  transform-origin: 50% 0; rotate: -1deg;
}
body.kmui #sidebar-tabs > menu > li:nth-child(3n+2) > :is(button, a) { background: url("../../assets/grim-pirate/flag-2.webp") 50% 0 / 100% 100% no-repeat; rotate: .8deg; }
body.kmui #sidebar-tabs > menu > li:nth-child(3n) > :is(button, a) { background: url("../../assets/grim-pirate/flag-3.webp") 50% 0 / 100% 100% no-repeat; rotate: -.3deg; }
/* the rope lashing each flag to the spar */
body.kmui #sidebar-tabs > menu > li > :is(button, a)::after { border: 0; inset: 0 2px auto; height: 6px;
  background: repeating-linear-gradient(115deg, #3a2c1a 0 1.4px, #a88c5e 1.4px 3.4px, #5a4528 3.4px 4.4px); box-shadow: 0 2px 2px rgba(0, 0, 0, .7); }
body.kmui #sidebar-tabs > menu > li > :is(button, a):hover { color: #fff; rotate: 0deg; }
body.kmui #sidebar-tabs > menu > li > :is(button, a):is(.active, [aria-pressed="true"], [aria-selected="true"]) { color: #fff6e2; rotate: 0deg;
  background: url("../../assets/grim-pirate/flag-1-red.webp") 50% 0 / 100% 100% no-repeat; }
body.kmui #sidebar-tabs > menu > li:nth-child(3n+2) > :is(button, a):is(.active, [aria-pressed="true"], [aria-selected="true"]) { background: url("../../assets/grim-pirate/flag-2-red.webp") 50% 0 / 100% 100% no-repeat; }
body.kmui #sidebar-tabs > menu > li:nth-child(3n) > :is(button, a):is(.active, [aria-pressed="true"], [aria-selected="true"]) { background: url("../../assets/grim-pirate/flag-3-red.webp") 50% 0 / 100% 100% no-repeat; }
body.kmui #sidebar-tabs > menu > li > :is(button, a)[data-action="toggleState"],
body.kmui #sidebar-tabs > menu > li:last-child > :is(button, a):not([data-tab]) {
  background: linear-gradient(90deg, rgba(0, 0, 0, .5), transparent 30%, transparent 70%, rgba(0, 0, 0, .5)), var(--kmui-wood-bg);
}

/* ---------------- buttons with some weight: bevelled tar, red when on */
body.kmui #scene-controls button.ui-control,
body.kmui #hotbar .hotbar-controls button.ui-control {
  background: linear-gradient(180deg, rgba(255, 240, 215, .1), rgba(0, 0, 0, .35)), var(--kmui-wood-bg);
  border: 1px solid #050404;
  box-shadow: inset 0 1px 0 rgba(255, 240, 215, .16), inset 0 -2px 3px rgba(0, 0, 0, .6), 0 0 0 1px rgba(168, 138, 74, .35), 0 3px 4px rgba(0, 0, 0, .75);
}
body.kmui #scene-controls button.ui-control:is([aria-pressed="true"], .active) {
  background: radial-gradient(ellipse at 50% 25%, rgba(255, 200, 180, .3), transparent 60%), linear-gradient(180deg, #b3261e, #8e1b1b 55%, #4a0b0b);
  box-shadow: inset 0 1px 0 rgba(255, 220, 200, .35), inset 0 -2px 3px rgba(0, 0, 0, .5), 0 0 0 1px #d6b468, 0 0 10px rgba(216, 55, 43, .5), 0 3px 4px rgba(0, 0, 0, .75);
}
body.kmui #action-bar .slot { background: rgba(0, 0, 0, .5); border: 1px solid #050404;
  box-shadow: inset 0 3px 6px rgba(0, 0, 0, .85), inset 0 -1px 0 rgba(255, 240, 215, .08), 0 1px 0 rgba(255, 240, 215, .1); }

/* ---------------- windows: nailed plank header, heavy shadow */
body.kmui .application:has(> .window-header) { border: 1px solid #050404;
  box-shadow: 0 0 0 1px rgba(168, 138, 74, .45), 0 0 0 3px #0b0908, 0 18px 40px rgba(0, 0, 0, .75); }
body.kmui .application > .window-header {
  background: radial-gradient(circle, #b8b0a4 0 .8px, #3f444a 1.2px, #0a0807 2.4px, transparent 2.9px) 8px 50% / 6px 6px no-repeat, radial-gradient(circle, #b8b0a4 0 .8px, #3f444a 1.2px, #0a0807 2.4px, transparent 2.9px) calc(100% - 6px) 50% / 6px 6px no-repeat, var(--kmui-wood-bg);
  border-bottom: 2px solid #050404; box-shadow: 0 1px 0 rgba(168, 138, 74, .4), 0 3px 6px rgba(0, 0, 0, .6);
}
body.kmui .application > .window-header .window-icon { color: var(--kmui-teal-hi); margin-left: 6px; }

@JOURNAL_CHAT_FRAME@

/* ---------------- the rail: a heavy spar the posters are nailed to */
body.kmui #kmui-rail { border-radius: 4px; background: var(--kmui-wood-bg); height: 14px !important;
  box-shadow: inset 0 1px 0 rgba(255, 240, 215, .14), inset 0 -3px 4px rgba(0, 0, 0, .55), inset 0 0 0 1px #050404, 0 5px 9px rgba(0, 0, 0, .8); }
body.kmui #kmui-rail::before, body.kmui #kmui-rail::after { display: none; }

/* ---------------- Party HUD: wanted posters nailed to the spar. The portrait is "printed" on the paper
   (sepia, multiplied into it), the name and bars are ink. */
@layer variables {
  body.kmui #party-monitor-dock #party-container { filter: drop-shadow(1px 4px 3px rgba(0, 0, 0, .65)) drop-shadow(0 1px 1px rgba(0, 0, 0, .5)) !important; }
  body.kmui #party-monitor-dock .party-member-wrapper {
    background: radial-gradient(circle at 45% 40%, #c9c2b6 0 .7px, #6d6a66 1.3px, #232120 2.3px, #0a0807 3px, transparent 3.4px) 50% 2px / 10px 10px no-repeat,
      linear-gradient(180deg, rgba(60, 40, 20, .18), transparent 12%, transparent 85%, rgba(60, 40, 20, .2)),
      url("../../assets/grim-pirate/poster-1.webp") 0 0 / 100% 100% no-repeat !important;
    border: 0 !important; border-radius: 0 !important; box-shadow: none !important; backdrop-filter: none !important;
    padding: 14px 9px 10px !important; clip-path: none !important;
    rotate: -1.4deg !important; translate: 0 -10px !important; transform-origin: 50% 6px !important;
  }
  body.kmui #party-monitor-dock .party-member-wrapper:nth-child(even) { rotate: 1.1deg !important;
    background-image: radial-gradient(circle at 45% 40%, #c9c2b6 0 .7px, #6d6a66 1.3px, #232120 2.3px, #0a0807 3px, transparent 3.4px),
      linear-gradient(180deg, rgba(60, 40, 20, .18), transparent 12%, transparent 85%, rgba(60, 40, 20, .2)), url("../../assets/grim-pirate/poster-2.webp") !important; }
  body.kmui #party-monitor-dock .party-member-wrapper:nth-child(3n) { rotate: -.5deg !important; }
  body.kmui #party-monitor-dock .party-member { border-radius: var(--pmd-portrait-border-radius, 0px) !important; mix-blend-mode: multiply !important;
    filter: sepia(.65) contrast(1.12) brightness(.97) saturate(.8) !important;
    box-shadow: 0 0 0 1px rgba(45, 28, 12, .8), 0 0 0 3px rgba(230, 218, 190, .0), 0 0 0 4px rgba(45, 28, 12, .55) !important; }
  body.kmui #party-monitor-dock .kmui-pm-name { color: #2a1d12 !important; text-shadow: none !important; font-family: var(--kmui-title-font) !important; font-size: 15px !important; letter-spacing: .6px !important; }
  body.kmui #party-monitor-dock .kmui-pm-nums { color: #2a1d12 !important; text-shadow: none !important; font-family: var(--kmui-head-font) !important; }
  body.kmui #party-monitor-dock .kmui-pm-nums i { color: #5a3a1c !important; }
  body.kmui #party-monitor-dock .kmui-pm-bar { border-radius: 0 !important; background: transparent !important; box-shadow: inset 0 0 0 1px rgba(42, 29, 18, .85) !important; }
  body.kmui #party-monitor-dock .kmui-pm-bar > i { background: color-mix(in srgb, var(--kmui-c, #8e1b1b) 55%, #4a3220) !important; mix-blend-mode: multiply !important; }
  body.kmui #party-monitor-dock :is(.kmui-pm-minus, .kmui-pm-plus) {
    background: radial-gradient(circle at 35% 30%, #4a3d30, #1a1512) !important; color: #e9dfc6 !important; border: 1px solid #a88a4a !important; box-shadow: 0 3px 5px rgba(0, 0, 0, .7) !important;
  }
  body.kmui #party-monitor-dock .kmui-pm-badge { border-color: #a88a4a !important; }
  /* the calendar drawer: a short, tight shadow, so it doesn't darken the chat note right under it */
  body.kmui #simple-timekeeping.kmui-cal::before { box-shadow: 0 0 0 2px rgba(0, 0, 0, .22), 0 4px 7px rgba(0, 0, 0, .45) !important; }
  /* the Carousel's button panels: tar boards */
  body.kmui #combat-dock .combat-dock .buttons-container { background: var(--kmui-wood-bg) !important; border: 1px solid #050404 !important; border-radius: 6px !important;
    box-shadow: inset 0 1px 0 rgba(255, 240, 215, .14), 0 0 0 1px rgba(168, 138, 74, .35), 0 5px 10px rgba(0, 0, 0, .7) !important; }
}
'''

# ---------------------------------------------------------------- journals and chat: pirate furniture
# Small pictures drawn here as SVG (original, no image files). Decorations sit in ::before/::after or in
# the border, never as a background picture behind text, so scripts/readable.js can still measure the paper.
def svg(body, w, h):
    s = f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {w} {h}'>{body}</svg>"
    return 'url("data:image/svg+xml;utf8,' + s.replace("#", "%23") + '")'

def skull(ink, holes):
    end = lambda x, y: f"<circle cx='{x}' cy='{y}' r='1.5'/>"
    return svg(f"<g stroke='{ink}' stroke-width='2.2' stroke-linecap='round'><path d='M3.5 16.5 L16.5 4.5 M3.5 4.5 L16.5 16.5'/></g>"
               f"<g fill='{ink}'>{end(2.2,15.4)}{end(4.6,17.8)}{end(17.8,15.4)}{end(15.4,17.8)}{end(2.2,5.6)}{end(4.6,3.2)}{end(17.8,5.6)}{end(15.4,3.2)}"
               "<path d='M10 2 C5.6 2 4 5 4 7.8 C4 9.9 5 11.2 6.3 11.8 L6.3 14.2 L13.7 14.2 L13.7 11.8 C15 11.2 16 9.9 16 7.8 C16 5 14.4 2 10 2Z'/></g>"
               f"<g fill='{holes}'><circle cx='7.8' cy='8' r='1.7'/><circle cx='12.2' cy='8' r='1.7'/><path d='M10 9.7 L9.1 11.4 L10.9 11.4Z'/></g>"
               f"<path d='M8.4 12.3 V14.2 M10 12.3 V14.2 M11.6 12.3 V14.2' stroke='{holes}' stroke-width='.7'/>", 20, 20)

def torn(fill):
    top = "M0 3 L3 1 L6 4 L9 2 L13 5 L16 1.5 L20 3 L24 0.5 L27 4 L31 2 L35 4.5 L38 1 L40 3"
    bot = "L40 21 L37 23 L33 19.5 L30 22 L26 20 L23 23.5 L19 21 L16 23 L12 19.5 L9 22.5 L5 20 L2 23 L0 21 Z"
    return svg(f"<path d='{top} {bot}' fill='{fill}'/>", 40, 24)

KNOT = svg("<ellipse cx='13' cy='7' rx='8.5' ry='5.6' fill='#6b5030' stroke='#24180c' stroke-width='1'/>"
           "<path d='M6.5 4.6 Q13 9.4 19.5 4.6 M6.5 9.4 Q13 4.6 19.5 9.4' stroke='#c9a86e' stroke-width='1.6' fill='none'/>"
           "<path d='M9 2.4 Q12.5 7 9 11.6 M17 2.4 Q13.5 7 17 11.6' stroke='#2e2012' stroke-width='.9' fill='none'/>", 26, 14)
QUILL = svg("<path d='M1 6 Q9 3.2 23 1.5 Q13 5.2 2 7.6 Z' fill='#8a1a1a'/>", 24, 9)
SPOT = svg("<path d='M7 1.2 C10.2 1 13 3.6 12.8 7.2 C12.6 10.6 10 13 6.8 12.8 C3.4 12.6 1 10.2 1.2 6.8 C1.4 3.6 3.9 1.3 7 1.2Z' fill='#0d0b0a'/>"
           "<circle cx='13.2' cy='2.6' r='.9' fill='#0d0b0a'/><circle cx='1.6' cy='12.6' r='.6' fill='#0d0b0a'/>", 14, 14)
LETTER = svg("<rect x='.8' y='2' width='16.4' height='11' rx='1' fill='#f4eddb' stroke='#54463a' stroke-width='1'/>"
             "<path d='M1.2 2.6 L9 8.6 L16.8 2.6' fill='none' stroke='#54463a' stroke-width='1'/>"
             "<circle cx='9' cy='8.6' r='2.6' fill='#9b2020' stroke='#5c0f0f' stroke-width='.6'/>", 18, 15)
SEAL = "radial-gradient(circle closest-side, #c63c30 0, #9b2020 50%, #6a1010 82%, #4a0a0a 92%, transparent 97%)"
NAIL = "radial-gradient(circle at 45% 40%, #d8d0c4 0 .8px, #6d6a66 1.4px, #1b1918 2.6px, #0a0807 3.2px, transparent 3.7px)"
ROPE = "repeating-linear-gradient(115deg, #3a2c1a 0 1.4px, #a88c5e 1.4px 3.4px, #5a4528 3.4px 4.4px)"
CHAT_PAPER, NOTE_PAPER = "#ece5d1", "#f6f0e0"

JOURNAL_CHAT_FRAME = r"""/* ---------------- journal window and page: burnt edges, a water stain, Pirata One titles
   (Themed and Frame only; Off leaves journals alone) */
body.kmui:not(.kmui-journal-off) .sheet.journal-entry .journal-entry-content,
body.kmui:not(.kmui-journal-off) .journal-entry-page.sheet > .window-content {
  background:
    radial-gradient(ellipse 52px 46px at 91% 10%, transparent 0 88%, rgba(120, 85, 40, .07) 92%, rgba(120, 85, 40, .025) 97%, transparent 100%),
    radial-gradient(ellipse at 50% 30%, #f2ecdc 40%, #e3d8bd 85%, #d6c7a2);
  box-shadow: inset 0 0 0 1px rgba(50, 25, 8, .45), inset 0 0 16px rgba(70, 35, 10, .5), inset 0 0 60px rgba(100, 66, 30, .22);
}
body.kmui:not(.kmui-journal-off) .sheet.journal-entry > .window-header .window-title { font: 400 21px/1 "KMUI Pirata One", var(--kmui-title-font); letter-spacing: .6px; }
body.kmui:not(.kmui-journal-off) .sheet.journal-entry .journal-header input.title { font: 400 34px "KMUI Pirata One", var(--kmui-title-font); color: #1c1511; letter-spacing: .6px; }
/* page list: torn paper slips; the open page wears a red wax seal */
body.kmui:not(.kmui-journal-off) .sheet.journal-entry .journal-sidebar .toc li.page {
  margin: 5px 8px 5px 6px; border: 0; background: #efe7d2;
  clip-path: polygon(0 0, 96% 0, 100% 18%, 97% 38%, 100% 58%, 96.5% 78%, 99% 100%, 0 100%);
  box-shadow: inset 0 -2px 0 rgba(90, 66, 36, .18), inset 3px 0 0 rgba(90, 66, 36, .25);
}
body.kmui:not(.kmui-journal-off) .sheet.journal-entry .journal-sidebar .toc li.page:last-child { border: 0; }
body.kmui:not(.kmui-journal-off) .sheet.journal-entry .journal-sidebar .toc li.page.active {
  background: @SEAL_SKULL@ right 12px top 8px / 12px 12px no-repeat, @SEAL@ right 9px top 5px / 18px 18px no-repeat, #f7f0dd;
  box-shadow: inset 0 -2px 0 rgba(90, 66, 36, .18), inset 3px 0 0 #8e1b1b;
}
body.kmui:not(.kmui-journal-off) .sheet.journal-entry .journal-sidebar .toc li.page.active .page-heading { padding-right: 24px; }

/* ---------------- chat cards: torn paper notes, one nail at the top */
body.kmui :is(#chat, #chat-notifications) .chat-message {
  background: @CHAT_PAPER@; background-clip: padding-box;
  border: solid transparent; border-width: 6px 0; border-radius: 0;
  border-image: @TORN_CHAT@ 6 0 / 6px 0 round stretch;
  box-shadow: none; filter: drop-shadow(0 3px 3px rgba(0, 0, 0, .55)) drop-shadow(0 0 1px rgba(0, 0, 0, .7));
}
body.kmui :is(#chat, #chat-notifications) .chat-message::after {
  content: ""; position: absolute; left: 50%; top: -3px; width: 8px; height: 8px; translate: -50% 0; pointer-events: none;
  background: @NAIL@;
}
body.kmui .chat-message .message-header .message-sender { font: 400 15px/1.2 var(--kmui-title-font); letter-spacing: .4px; color: #8a1a1a; }
/* whisper: a sealed letter; GM-only (blind): the black spot */
body.kmui .chat-message:is(.whisper, .blind) .message-header .message-sender::before {
  content: ""; display: inline-block; width: 17px; height: 14px; margin: 0 5px 0 0; vertical-align: -2px;
  background: @LETTER@ center / contain no-repeat;
}
body.kmui .chat-message.blind .message-header .message-sender::before { width: 14px; background-image: @SPOT@; }

/* ---------------- chat message box: a tarred board with a brass rim */
body.kmui :is(#chat .chat-form, #chat-notifications) prose-mirror.chat-input,
body.kmui :is(#chat .chat-form, #chat-notifications) #chat-message {
  border-radius: 4px; background: linear-gradient(180deg, rgba(0, 0, 0, .25), transparent 40%), var(--kmui-wood-bg); color: #efe6cf;
  border: 1px solid #a88a4a; box-shadow: inset 0 0 0 1px #050404, inset 0 2px 6px rgba(0, 0, 0, .7), 0 0 0 3px rgba(10, 8, 7, .85), 0 4px 10px rgba(0, 0, 0, .5);
  --input-placeholder-color: #b9ad94;
}
body.kmui :is(#chat .chat-form, #chat-notifications) #chat-message::placeholder { color: #b9ad94; font-style: italic; }
"""

JOURNAL_CHAT_CONTENT = r"""
/* =====================================================================
   Black Flag only: journal page furniture and chat roll pieces. Same "layouts" layer as the shared look,
   so game systems, modules and authors' own colours still win; colours only on containers and headings.
   ===================================================================== */
@layer layouts {
  body.kmui.kmui-journal-themed .journal-entry-page h1 {
    font: 400 2.4em/1.1 "KMUI Pirata One", var(--kmui-title-font); color: #1c1511; letter-spacing: .6px; background: none; padding-bottom: 16px;
  }
  body.kmui.kmui-journal-themed .journal-entry-page h1::after {
    left: 16%; width: 68%; height: 5px; bottom: 0; transform: none; border-radius: 3px;
    background: @ROPE@; box-shadow: 0 1px 1px rgba(0, 0, 0, .35);
  }
  body.kmui.kmui-journal-themed .journal-entry-page h1::before {
    content: ""; position: absolute; z-index: 1; left: 50%; bottom: -4px; width: 26px; height: 14px; translate: -50% 0; background: @KNOT@ center / contain no-repeat;
  }
  body.kmui.kmui-journal-themed .journal-entry-page h2 { color: #3a2c22; border-bottom: 0; padding-left: 28px; padding-bottom: 6px; }
  body.kmui.kmui-journal-themed .journal-entry-page h2::before {
    left: 0; top: .12em; width: 20px; height: 20px; transform: none; background: @SKULL_INK@ center / contain no-repeat;
  }
  body.kmui.kmui-journal-themed .journal-entry-page h2::after {
    content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 3px; border-radius: 2px; background: @ROPE@;
    mask-image: linear-gradient(90deg, #000 70%, transparent);
  }
  body.kmui.kmui-journal-themed .journal-entry-page h3::before {
    content: ""; display: inline-block; width: 22px; height: 9px; margin-right: 7px; vertical-align: .1em; background: @QUILL@ center / contain no-repeat;
  }
  body.kmui.kmui-journal-themed .journal-entry-page h4 { letter-spacing: 2px; }
  body.kmui.kmui-journal-themed .journal-entry-page hr {
    background: @ROPE@ 0 50% / 100% 4px no-repeat; mask-image: linear-gradient(90deg, transparent, #000 14%, #000 86%, transparent);
  }
  body.kmui.kmui-journal-themed .journal-entry-page hr::after {
    width: 26px; height: 14px; transform: translate(-50%, -50%); box-shadow: none; background: @KNOT@ center / contain no-repeat;
  }
  /* a torn note pinned to the page */
  body.kmui.kmui-journal-themed .journal-entry-page blockquote {
    margin: 14px 24px; color: #2a201a; background: @NOTE_PAPER@; background-clip: padding-box;
    border: solid transparent; border-width: 6px 0; border-radius: 0; border-image: @TORN_NOTE@ 6 0 / 6px 0 round stretch;
    filter: drop-shadow(0 2px 2px rgba(60, 40, 20, .4));
  }
  body.kmui.kmui-journal-themed .journal-entry-page blockquote::before {
    content: ""; position: absolute; left: 50%; top: -4px; width: 8px; height: 8px; translate: -50% 0; background: @NAIL@;
  }
  /* ship's ledger */
  body.kmui.kmui-journal-themed .journal-entry-page table th {
    background: #2a221d; color: #efe6cf; font: 400 14px var(--kmui-title-font); letter-spacing: .8px; border-bottom: 2px solid #a88a4a;
  }
  body.kmui.kmui-journal-themed .journal-entry-page table td { border-bottom: 1px solid rgba(90, 70, 50, .35); }
  body.kmui.kmui-journal-themed .journal-entry-page table tbody tr:nth-child(even) td { background: rgba(90, 66, 36, .07); }
  body.kmui.kmui-journal-themed .journal-entry-page table tr > :first-child { box-shadow: inset -1px 0 0 rgba(142, 27, 27, .4); }
  /* GM secret: sealed with red wax */
  body.kmui.kmui-journal-themed .journal-entry-page section.secret {
    margin: 14px 0; padding: 6px 12px 6px 20px; background: rgba(142, 27, 27, .05); border: 1px dashed rgba(142, 27, 27, .55); border-left: 3px solid #8e1b1b;
  }
  body.kmui.kmui-journal-themed .journal-entry-page section.secret::after {
    content: ""; position: absolute; left: -12px; top: -10px; width: 24px; height: 24px; pointer-events: none;
    border-radius: 50% 46% 52% 48%; background: @SEAL_SKULL@ center / 13px 13px no-repeat, @SEAL@;
    box-shadow: 0 1px 2px rgba(0, 0, 0, .5), inset 0 0 0 2px rgba(60, 5, 5, .35);
  }
  body.kmui.kmui-journal-themed .journal-entry-page section.secret.revealed { border-style: solid; }
  body.kmui.kmui-journal-themed .journal-entry-page section.secret.revealed::after { opacity: .45; filter: grayscale(.4); }
  /* chat roll pieces: formula on the paper, total on a tar plaque with a brass rim */
  body.kmui .chat-message .dice-roll .dice-formula { border-radius: 2px; background: rgba(90, 66, 36, .07); border: 1px dashed rgba(90, 66, 36, .5); }
  body.kmui .chat-message .dice-roll .dice-total {
    border-radius: 3px; background: #221b16; color: #f2e8cf; border: 1px solid #a88a4a; font: 400 24px/1.35 var(--kmui-title-font);
    box-shadow: inset 0 0 0 1px #050404, inset 0 2px 6px rgba(0, 0, 0, .8), 0 2px 3px rgba(0, 0, 0, .35);
  }
  body.kmui .chat-message .dice-roll .dice-total.critical { color: #9be39b; border-color: #4caf50; box-shadow: inset 0 0 0 1px #050404, inset 0 0 10px rgba(76, 175, 80, .35), 0 2px 3px rgba(0, 0, 0, .35); }
  body.kmui .chat-message .dice-roll .dice-total.fumble { color: #ff9384; border-color: #d8372b; box-shadow: inset 0 0 0 1px #050404, inset 0 0 10px rgba(216, 55, 43, .4), 0 2px 3px rgba(0, 0, 0, .35); }
}
"""


# ---------------------------------------------------------------- heavier decoration (chosen 2026-12-03), on top of the base above
COMPASS = svg("<g opacity='.07'><g fill='none' stroke='#3a2410' stroke-width='1.2'><circle cx='50' cy='50' r='44'/><circle cx='50' cy='50' r='38' stroke-dasharray='2 3'/></g>"
              "<g fill='#3a2410'><path d='M50 4 L55 50 L50 96 L45 50Z'/><path d='M4 50 L50 45 L96 50 L50 55Z'/>"
              "<path d='M20 20 L52 48 L80 80 L48 52Z' opacity='.6'/><path d='M80 20 L52 52 L20 80 L48 48Z' opacity='.6'/></g></g>", 100, 100)
QUILL_INK = svg("<path d='M1 6 Q9 3.2 23 1.5 Q13 5.2 2 7.6 Z' fill='#8a1a1a'/><circle cx='26' cy='6.5' r='1.3' fill='#8a1a1a'/><circle cx='29' cy='3.5' r='.7' fill='#8a1a1a'/>", 31, 9)
TAILS = svg("<path d='M3 0 H11 V22 L7 18.5 L3 22Z M13 0 H21 V22 L17 18.5 L13 22Z' fill='#7e1717' stroke='#4a0a0a' stroke-width='.6'/>", 24, 22)
BRASS_RING = "radial-gradient(circle closest-side, transparent 0 66%, #6b5428 70%, #d6b468 78%, #8f7440 88%, #3d2f15 95%, transparent 99%)"

HEAVY = r"""
/* =====================================================================
   Black Flag, heavier decoration
   ===================================================================== */
body.kmui:not(.kmui-journal-off) .sheet.journal-entry .journal-entry-content,
body.kmui:not(.kmui-journal-off) .journal-entry-page.sheet > .window-content {
  background:
    @COMPASS@ right 18px bottom 18px / 170px 170px no-repeat,
    radial-gradient(ellipse 58px 50px at 90% 9%, transparent 0 86%, rgba(110, 75, 35, .075) 90%, rgba(110, 75, 35, .03) 96%, transparent 100%),
    radial-gradient(ellipse 40px 46px at 86% 13%, transparent 0 86%, rgba(110, 75, 35, .05) 91%, transparent 98%),
    radial-gradient(circle at 0 100%, rgba(45, 20, 5, .32), transparent 120px),
    radial-gradient(circle at 100% 0, rgba(45, 20, 5, .22), transparent 90px),
    radial-gradient(ellipse at 50% 30%, #f2ecdc 35%, #e0d3b4 80%, #cdb98d);
  box-shadow: inset 0 0 0 2px rgba(40, 18, 5, .55), inset 0 0 24px rgba(60, 28, 6, .6), inset 0 0 90px rgba(100, 60, 25, .28);
}
body.kmui:not(.kmui-journal-off) .sheet.journal-entry > .window-header {
  background: @ROPE@ 0 100% / 100% 4px no-repeat,
    @NAIL@ 8px 45% / 8px 8px no-repeat, @NAIL@ calc(100% - 6px) 45% / 8px 8px no-repeat, var(--kmui-wood-bg);
}
body.kmui:not(.kmui-journal-off) .sheet.journal-entry .journal-sidebar .toc li.page {
  background: @NAIL@ 3px 12px / 8px 8px no-repeat, #efe7d2; padding-left: 8px;
  clip-path: polygon(0 0, 94% 0, 100% 14%, 95% 32%, 99% 50%, 94.5% 68%, 100% 86%, 96% 100%, 0 100%);
}
body.kmui:not(.kmui-journal-off) .sheet.journal-entry .journal-sidebar .toc li.page.active {
  background: @SEAL_SKULL@ right 13px top 7px / 14px 14px no-repeat, @SEAL@ right 9px top 3px / 22px 22px no-repeat, @NAIL@ 3px 12px / 8px 8px no-repeat, #f7f0dd;
}

body.kmui :is(#chat, #chat-notifications) .chat-message {
  background: linear-gradient(90deg, #e0d5ba, #ece5d1 6%, #ece5d1 94%, #e0d5ba); background-clip: padding-box;
  border-width: 9px 0; border-image: @TORN_CHAT@ 6 0 / 9px 0 round stretch;
  filter: drop-shadow(0 4px 4px rgba(0, 0, 0, .65)) drop-shadow(0 0 1px rgba(0, 0, 0, .8));
  margin-bottom: 1px;   /* the torn edges already leave a gap between notes */
}
body.kmui :is(#chat, #chat-notifications) .chat-message::after { top: -4px; width: 11px; height: 11px; background: @NAIL_BIG@; }
body.kmui .chat-message .message-header :is(.message-metadata, time) { color: #44372b; }
body.kmui .chat-message .message-header { border-bottom: 1px dashed rgba(90, 66, 36, .45); padding-bottom: 2px; margin-bottom: 4px; }
body.kmui :is(#chat .chat-form, #chat-notifications) prose-mirror.chat-input,
body.kmui :is(#chat .chat-form, #chat-notifications) #chat-message {
  border: 4px solid #6b5030; border-image: @ROPE@ 4; border-radius: 0;
  box-shadow: inset 0 0 0 1px #050404, inset 0 2px 8px rgba(0, 0, 0, .75), 0 4px 10px rgba(0, 0, 0, .55);
}

@layer layouts {
  body.kmui.kmui-journal-themed .journal-entry-page h1 { font-size: 2.6em; padding-bottom: 24px; text-shadow: 0 1px 0 rgba(255, 250, 235, .6); }
  body.kmui.kmui-journal-themed .journal-entry-page h1::after { left: 10%; width: 80%; height: 7px; bottom: 6px; border-radius: 4px;
    mask-image: linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent); }
  body.kmui.kmui-journal-themed .journal-entry-page h1::before { width: 32px; height: 32px; bottom: -6px;
    background: @SKULL_BRASS@ center / 19px 19px no-repeat, @BRASS_RING@, #2a221d; border-radius: 50%; box-shadow: 0 1px 3px rgba(0, 0, 0, .5); }
  body.kmui.kmui-journal-themed .journal-entry-page h2 { padding-left: 34px; padding-bottom: 9px; }
  body.kmui.kmui-journal-themed .journal-entry-page h2::before { width: 26px; height: 26px; top: -.05em; }
  body.kmui.kmui-journal-themed .journal-entry-page h2::after { height: 12px; bottom: -4px; mask-image: none;
    background: @KNOT@ right 0 center / 22px 12px no-repeat, @ROPE@ 0 50% / calc(100% - 16px) 4px no-repeat; }
  body.kmui.kmui-journal-themed .journal-entry-page h3::before { width: 31px; background-image: @QUILL_INK@; }
  body.kmui.kmui-journal-themed .journal-entry-page h4 { letter-spacing: 2.5px; border-bottom: 1px dotted rgba(106, 82, 32, .6); display: inline-block; }
  body.kmui.kmui-journal-themed .journal-entry-page hr { height: 18px;
    background: @KNOT@ 22% 50% / 20px 11px no-repeat, @KNOT@ 78% 50% / 20px 11px no-repeat, @ROPE@ 0 50% / 100% 6px no-repeat; }
  body.kmui.kmui-journal-themed .journal-entry-page hr::after { width: 32px; height: 17px; }
  body.kmui.kmui-journal-themed .journal-entry-page blockquote { border-width: 9px 0; border-image: @TORN_NOTE@ 6 0 / 9px 0 round stretch;
    box-shadow: inset 12px 0 10px -10px rgba(120, 85, 40, .35), inset -12px 0 10px -10px rgba(120, 85, 40, .35);
    filter: drop-shadow(0 3px 3px rgba(50, 30, 12, .5)); }
  body.kmui.kmui-journal-themed .journal-entry-page blockquote::before { left: 14px; right: 14px; width: auto; height: 9px; top: -5px; translate: none;
    background: @NAIL@ 0 0 / 9px 9px no-repeat, @NAIL@ 100% 0 / 9px 9px no-repeat; }
  body.kmui.kmui-journal-themed .journal-entry-page table { border: 2px solid #2a221d; box-shadow: 0 2px 4px rgba(50, 30, 12, .3); }
  body.kmui.kmui-journal-themed .journal-entry-page table th:first-child { background: @NAIL@ 3px 50% / 8px 8px no-repeat, #2a221d; padding-left: 14px; }
  body.kmui.kmui-journal-themed .journal-entry-page table th:last-child { background: @NAIL@ calc(100% - 3px) 50% / 8px 8px no-repeat, #2a221d; padding-right: 14px; }
  body.kmui.kmui-journal-themed .journal-entry-page table td { border-bottom-color: rgba(90, 70, 50, .5); }
  body.kmui.kmui-journal-themed .journal-entry-page table tr > :first-child { box-shadow: inset -2px 0 0 rgba(142, 27, 27, .5); }
  body.kmui.kmui-journal-themed .journal-entry-page section.secret { padding-left: 26px; background: rgba(142, 27, 27, .08); border: 2px dashed rgba(142, 27, 27, .6); border-left: 4px solid #8e1b1b; }
  body.kmui.kmui-journal-themed .journal-entry-page section.secret::after { left: -16px; top: -12px; width: 32px; height: 50px; border-radius: 0; box-shadow: none;
    background: @SEAL_SKULL@ center 9px / 16px 16px no-repeat, @SEAL@ center 0 / 32px 32px no-repeat, @TAILS@ center 26px / 24px 22px no-repeat;
    filter: drop-shadow(0 1px 2px rgba(0, 0, 0, .5)); }
  body.kmui .chat-message .dice-roll .dice-total { background: @NAIL@ 5px 50% / 8px 8px no-repeat, @NAIL@ calc(100% - 5px) 50% / 8px 8px no-repeat, #221b16; border-width: 2px; }
}
"""

LINKS = r'''
/* ---------------- links in journals and chat: classic links, italic and underlined in oxblood ink.
   Outside the cascade layers on purpose: game systems often draw links as grey boxes in their own layer,
   and links are part of our look (project rule). No !important, so scripts/readable.js can still fix one
   that lands on a dark author box. */
body.kmui.kmui-journal-themed .journal-entry-page :is(a.content-link, a.inline-roll, a[href]:where(:not(.content-link, .inline-roll))),
body.kmui .chat-message .message-content :is(a.content-link, a.inline-roll, a[href]:where(:not(.content-link, .inline-roll))) {
  display: inline; padding: 0; margin: 0; background: none; border: 0; border-radius: 0; box-shadow: none;
  color: #8a1a1a; font-family: "KMUI IM Fell English", Georgia, serif; font-style: italic; font-weight: 400; font-size: 1.08em; white-space: normal;
  text-decoration: underline 1px rgba(138, 26, 26, .6); text-underline-offset: 2px;
}
body.kmui.kmui-journal-themed .journal-entry-page :is(a.content-link, a.inline-roll, a[href]):hover,
body.kmui .chat-message .message-content :is(a.content-link, a.inline-roll, a[href]):hover {
  color: #b3261e; text-decoration-color: currentColor; text-decoration-thickness: 2px; text-shadow: none;
}
/* dice formulas keep the body font: IM Fell's old-style numbers make "1d20" hard to read */
body.kmui.kmui-journal-themed .journal-entry-page a.inline-roll,
body.kmui .chat-message .message-content a.inline-roll { font-family: var(--kmui-body-font); font-size: 1em; }
body.kmui.kmui-journal-themed .journal-entry-page :is(a.content-link, a.inline-roll) i,
body.kmui .chat-message .message-content :is(a.content-link, a.inline-roll) i { color: inherit; font-size: .8em; margin-right: 3px; }
/* a link to something deleted or missing: faded, dotted */
body.kmui.kmui-journal-themed .journal-entry-page a.content-link.broken,
body.kmui .chat-message .message-content a.content-link.broken { color: #6b5c4d; text-decoration-style: dotted; }
'''

def fill_marks(text):
    for k, v in {"@SEAL_SKULL@": skull("rgba(50,0,0,.5)", "#b8332a"), "@SKULL_INK@": skull("#2a1d14", "#ebe3cd"),
                 "@SEAL@": SEAL, "@NAIL@": NAIL, "@ROPE@": ROPE, "@KNOT@": KNOT, "@QUILL@": QUILL, "@SPOT@": SPOT, "@LETTER@": LETTER,
                 "@TORN_CHAT@": torn(CHAT_PAPER), "@TORN_NOTE@": torn(NOTE_PAPER), "@CHAT_PAPER@": CHAT_PAPER, "@NOTE_PAPER@": NOTE_PAPER,
                 "@COMPASS@": COMPASS, "@QUILL_INK@": QUILL_INK, "@TAILS@": TAILS, "@BRASS_RING@": BRASS_RING,
                 "@SKULL_BRASS@": skull("#d6b468", "#2a221d"),
                 "@NAIL_BIG@": "radial-gradient(circle at 45% 40%, #e0d8cc 0 1px, #77736e 1.8px, #1b1918 3.6px, #0a0807 4.6px, transparent 5.2px)"}.items():
        text = text.replace(k, v)
    return text

out += fill_marks(EXTRAS.replace("@JOURNAL_CHAT_FRAME@", JOURNAL_CHAT_FRAME)) + fill_marks(JOURNAL_CHAT_CONTENT)
out += fill_marks(HEAVY)
out += LINKS
out += '''\n/* chat: Foundry's delete button, small and quiet, red on hover */\nbody.kmui .chat-message .message-header :is(.message-delete, [data-action="deleteMessage"]) { color: #5a4a3c; font-size: 12px; background: none; border: 0; box-shadow: none; }\nbody.kmui .chat-message .message-header :is(.message-delete, [data-action="deleteMessage"]):hover { color: #b3261e; text-shadow: none; }\n'''
out = out.replace("Wood & Parchment", "Black Flag")
# the copied Wood & Parchment lines that a Black Flag rule above always replaces are dropped (see tools/css_prune.py)
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from css_prune import prune
out, n_decl, n_rules = prune(out)
(root / "styles/themes/grim-pirate.css").write_text(out)
print(f"dropped {n_decl} replaced declarations ({n_rules} whole rules)")
left = sorted(set(re.findall(r"#[0-9a-f]{6}\b|rgba\([^)]*\)", out, flags=re.I)))
print("written", len(out.splitlines()), "lines; distinct colours:", len(left))
