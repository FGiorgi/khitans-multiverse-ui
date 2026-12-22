# Changelog

## 0.3.12
- Wood & Parchment and grim-pirate: the sidebar's small icon buttons (search mode, sort, collapse folders) show their icons again; the theme font had turned them into empty boxes in grim-pirate.

## 0.3.11
- Sidebar: tab panels no longer overflow their container (content was cut off on the left).

## 0.3.10
- Black Flag: the scene bar's boards now tuck in behind the logo's boards instead of being drawn over them.

## 0.3.9
- Calendar (Simple Timekeeping): the drawer no longer pops open when the mouse passes over it. A small cog on the plaque opens it; a click anywhere else (or Esc) closes it. A click on the plaque itself still pauses and starts time, as the calendar does.
- Character and item sheets are left entirely to the game system in every theme: no colours, buttons or text fields restyled inside them, and they keep your own light or dark setting (Black Flag no longer turns them dark). Only the window's title bar wears the theme.
- Logo: any size and shape of picture keeps its proportions (at most 240 px wide and as tall as the top bar allows); the scene button always stays about 2 cm away from it (1.5 cm on small screens), and the scene tools start right under it.
- Wood & Parchment: links in journals and chat are classic links, italic and underlined in teal ink (dice formulas keep the plain font). Every theme now follows the same rule.
- Black Flag: right-clicking a page in a journal's page list opens its menu again (the torn paper shape was hiding it).
- Scenes sidebar: scene names on scene pictures are white with a dark halo, readable on light and dark pictures.

## 0.3.8
- Cleanup release: both themes look and work exactly as before, with slimmer, tidier code.
  - Black Flag's stylesheet is about 13% smaller: it no longer carries lines that a later Black Flag rule always replaced.
  - Shared layout and Wood & Parchment: duplicated or always-replaced rules removed; the forced rules sit in one block per file.
  - The module no longer writes its own markers on Foundry's interface pieces, and a few unused leftovers are gone.
- Party HUD bars and badges window: the "Start from" row (a list with a single choice) is replaced by a **Reset** button next to Save. It empties every field; nothing is saved until you press Save.

## 0.3.7
- Every chat message keeps Foundry's small delete button (trash icon) in its top-right corner, in both themes. It only shows for users allowed to delete that message.

## 0.3.6
- Black Flag: links in journals and chat are classic links again, italic and underlined in oxblood red (dice formulas stay in the plain text font so the numbers read well). Game systems that draw links as small grey boxes no longer win over the theme.

## 0.3.5
- Black Flag: journals and chat get a real pirate look; the text stays as easy to read as before.
  - Journals: burnt page edges, a water stain and a faint compass rose; the page list is torn paper slips nailed down, the open page sealed with red wax.
  - Big titles in Pirata One over a thick rope with a skull medallion; section headings with a skull and crossbones and a knotted rope; sub-headings with a quill stroke.
  - Dividers are knotted rope, quotes are torn notes nailed to the page, tables are a ship's ledger, GM secrets carry a wax seal with ribbons, links are little brass tags.
  - Chat messages are torn notes nailed up, close together; roll totals sit on a tar plaque with brass nails (green for a critical, red for a fumble). Whispers show a sealed letter, GM-only rolls the black spot. The message box has a rope frame.
  - "Journal style: Frame only" keeps just the window, page edges and page list; "Off" leaves journals alone. Game systems', modules' and authors' own colours still win.
- New font Pirata One (SIL Open Font License), only for big journal titles.
- Module description updated (the cutlass and pistol were removed in 0.3.2).

## 0.3.4
- Fixed for real: when the Party HUD redraws itself, it is moved back under the title in the same instant, before anything is drawn on screen, so it never shows on the side.

## 0.3.3
- Fixed: the Party HUD no longer jumps to the side for a moment when you click sidebar buttons. Its place under the title now survives the module redrawing itself.
- The macro bar keeps its centring the same way when Foundry redraws it.

## 0.3.2
- Scene tool buttons are no longer cut off on the right (both themes): Foundry's box for the tools was narrower than the two columns.
- Black Flag: the title sits at the top again, on a board nailed over the top edge; the cutlass and the pistol are gone.

## 0.3.1
- Supported modules keep their own options. Only where a module sits is decided by this UI; everything else follows the module (both themes):
  - Party HUD: its size buttons and Portrait Size, Portrait Aspect Ratio, Roundness and Portrait Background now work. With "Hide in Combat" off, it stays visible in combat, under the Carousel.
  - Carousel Combat Tracker: it hangs under the title only in its docked position; the floating positions are its own again.
  - Simple Timekeeping: its monospace, wide letter spacing and "no pills" options win over the theme's fonts.
- The current scene's player badges stay inside the scene button (Foundry hung them below it, over the logo).
- Black Flag: every board behind the scene tools reaches well past the buttons, so no button looks cut.

## 0.3.0
- New theme **Black Flag**, a grim pirate look (pick it in the world setting **Theme**):
  - The frame is built from separate tarred boards of different lengths, nailed together: one board per row of scene tools, boards under the logo, the scene bar and the macro bar, and runs of boards along the edges.
  - The title hangs on its own sign on two iron straps, with a cutlass and a flintlock pistol crossed on top of it.
  - Sidebar tabs are torn black flags hanging from a spar; the open tab is blood red.
  - Party HUD portraits are wanted posters printed on old paper, nailed to a spar.
  - Dark windows with bone-white text; journal pages and chat cards on plain bone paper.
  - A skull in a tricorne with a rum bottle and coins sits in the bottom-left corner.
  - Fonts: IM Fell English and IM Fell English SC (SIL Open Font License).
- Both themes: the title and the macro bar are centred on the screen, and the title moves aside if a long scene name would run into it.
- Image credits for Black Flag in `assets/grim-pirate/CREDITS.md`.

## 0.2.0
- New setting **Theme** (world, GM): the look for everyone in the world. Wood & Parchment is the first theme; more genres will follow.
- Behind the scenes, the module is now built for many themes: the layout is shared by every theme, and each theme's look (colours, textures, fonts, frame art) lives in its own files. Only the chosen theme is loaded.
- Wood & Parchment looks exactly as before.
- Tested with Foundry 14.371.

## 0.1.2
- Top bar: the logo has its own wood block; the scene and players buttons sit on a thin bar. The wood no longer grows with the logo.
- Scene list: a parchment dropdown under the scene button (about 320px wide, scrolls when long). Long names end in "…" and show in full on hover. The players button sits right after the scene button again.
- Journals: our look now yields to the game system's and the author's own colours, and a readability check fixes any text below 4.5:1 (keeping its colour where possible). New setting "Journal style": Themed / Frame only / Off.
- Chat: Foundry's own roll pieces (formula, total, dice breakdown, flavour, inline rolls) get the parchment look; cards drawn by a game system keep theirs, with the same readability check.
- Party HUD bars and badges: the path fields suggest the paths your actors really have, with a sample value; a value-and-max path fills the Max field by itself.

## 0.1.1
- New description: Khitan's Multiverse UI is a collection of genre themes; Wood & Parchment is the first.

## 0.1.0
First release of Khitan's Multiverse UI: the wood & parchment interface, now for any game system.
- Wood frame, top bar, scene and players dropdowns, bookmark-ribbon sidebar, parchment windows and journals, folder tints, compact layout.
- Optional-module support: Carousel Combat Tracker, Party HUD, Simple Timekeeping & Calendar, Boss Bar, Atmosphere Switcher, DFreds Effects Panel, Monk's Scene Navigation.
- New settings: logo image (empty = no logo), Party HUD bars and badges (paths chosen by the GM; empty bars use the actor's token bars).
- Character and item sheets of game systems are no longer restyled; only Foundry's own interface is.
- English and Italian.
