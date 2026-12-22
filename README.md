# Khitan's Multiverse UI

A growing collection of themed interfaces for **Foundry VTT v14**, one look per genre. It works in any world and with any game system, with or without other modules.

The GM picks the theme for the whole world. Every theme keeps the same layout and changes only the look. More genre themes are on the way.

### Wood & Parchment

* A thin carved-wood frame with a gold line that wraps around the interface (logo, scene menu, players, title, scene controls, calendar, macro bar) and reshapes itself when the interface changes.
* Your own logo top-left (optional), the world title top-centre.
* Foundry's scene navigation as a dropdown (works with Monk's Scene Navigation too). Foundry's players list is a second dropdown.
* Sidebar tabs as bookmark ribbons, with a see-through sidebar and parchment panels. You choose which tabs the GM and the players see.
* Parchment windows, dialogs, journals, chat cards, tooltips, context menus and notifications. Folder colours show as a tint over the wood.
* Compact layout for laptop screens.

### Black Flag
* A grim pirate frame built from separate tarred boards of different lengths, nailed together around the interface.
* The world title painted on a board nailed over the top edge.
* Sidebar tabs as torn black flags (the open one blood red), Party HUD portraits as wanted posters nailed to a spar.
* Dark windows with bone-white text; journals and chat cards on plain bone paper.
* A skull in a tricorne, a rum bottle and coins in the bottom-left corner.

It is purely visual. It restyles Foundry's own interface and never touches your game system's character sheets or data, so every roll, sheet and automation keeps working. System sheets keep their own look. They only share Foundry's window frame.

## Works with (all optional)
Carousel Combat Tracker · Party HUD · Simple Timekeeping & Calendar · Boss Bar · Atmosphere Switcher · DFreds Effects Panel · Monk's Scene Navigation. Each one is only touched while it is active, and keeps its own options: this UI only decides where it sits (for example the Party HUD and the docked Carousel hang under the title).

## Install
Install it in Foundry with the manifest URL or the zip from the release post, then enable it in your world. Foundry v14 only.

## Settings
* **Theme** (world, GM): the look for everyone in the world: Wood & Parchment or Black Flag. Changing it reloads the page.
* **Use Khitan's Multiverse UI** (each user): on by default. While it is on, that user's Foundry colour scheme follows the theme (light for Wood & Parchment, dark for Black Flag); turning it off reloads the page and puts the previous colour scheme back. The token HUD keeps the user's previous scheme.
* **Compact layout** (each user): Automatic (below 1600×900), Always, Never.
* **Logo image** (world): pick an image; empty = no logo.
* **Title in the top bar** (world): empty = the world's name.
* **Hidden sidebar tabs** (world, GM): a window with two lists, one for the GM and one for players. The GM can't hide Settings.
* **Party HUD bars and badges** (world, GM, only with Party HUD): up to 2 bars and 2 badges under each portrait. For each one you pick a path inside the actor's data from a list of the paths your actors really have (or type one), plus a label and a colour; badges also take a Font Awesome icon. A bar left empty shows the actor's own token bar 1 or 2, so it works in any system without setup. A badge left empty is not shown.
* **Journal style** (world): Themed (pages, headings and links in the theme's look), Frame only (themed window, page content as the system draws it) or Off. In every mode the game system's and the journal author's own colours win, and any text that would be hard to read is fixed automatically.
* **Calendar element** (world): where the calendar module's widget is. Leave the default.

## Support
In the browser console (F12): `game.modules.get("khitans-multiverse-ui").api.report()` saves `kmui-report.txt` with the layout of your interface. Send it with any bug report.

## Made with AI assistance
This module was designed, tested and published by FGiorgi. The code was written with the help of an AI assistant (Claude). Every release is tested by hand in real Foundry worlds before it is published.

We avoid AI-generated images, but one picture in the Black Flag theme is one: the skull, rum bottle and coins in the corner (`assets/grim-pirate/skull-and-rum.webp`). All other Black Flag images come from public-domain (CC0) museum photos and textures; see `assets/grim-pirate/CREDITS.md`.

## Credits and licence
Alegreya and Alegreya SC fonts by Huerta Tipográfica (SIL Open Font License, see `fonts/OFL.txt`). IM Fell English and IM Fell English SC by Igino Marini (SIL Open Font License, see `fonts/OFL-IMFellEnglish.txt`). Pirata One by Rodrigo Fuenzalida and Nicolás Massi (SIL Open Font License, see `fonts/OFL-PirataOne.txt`). Black Flag images: see `assets/grim-pirate/CREDITS.md`. Everything else © FGiorgi, all rights reserved; see `LICENSE`.
