# Khitan's Multiverse UI

A growing collection of themed interfaces for **Foundry VTT v14**, one look per genre. It works in any world and with any game system, with or without other modules.

More genre themes are planned. The first one is **Wood & Parchment**:

* A thin carved-wood frame with a gold line that wraps around the interface (logo, scene menu, players, title, scene controls, calendar, macro bar) and reshapes itself when the interface changes.
* Your own logo top-left (optional), the world title top-centre.
* Foundry's scene navigation as a dropdown (works with Monk's Scene Navigation too). Foundry's players list is a second dropdown.
* Sidebar tabs as bookmark ribbons, with a see-through sidebar and parchment panels. You choose which tabs the GM and the players see.
* Parchment windows, dialogs, journals, chat cards, tooltips, context menus and notifications. Folder colours show as a tint over the wood.
* Compact layout for laptop screens.

It is purely visual. It restyles Foundry's own interface and never touches your game system's character sheets or data, so every roll, sheet and automation keeps working. System sheets keep their own look. They only share Foundry's window frame.

## Works with (all optional)
Carousel Combat Tracker · Party HUD · Simple Timekeeping & Calendar · Boss Bar · Atmosphere Switcher · DFreds Effects Panel · Monk's Scene Navigation. Each one is only touched while it is active.

## Install
Install it in Foundry with the manifest URL or the zip from the release post, then enable it in your world. Foundry v14 only.

## Settings
* **Use Khitan's Multiverse UI** (each user): on by default. While it is on, that user's Foundry colour scheme is set to light; turning it off reloads the page and puts the previous colour scheme back. The token HUD keeps the user's previous scheme.
* **Compact layout** (each user): Automatic (below 1600×900), Always, Never.
* **Logo image** (world): pick an image; empty = no logo.
* **Title in the top bar** (world): empty = the world's name.
* **Hidden sidebar tabs** (world, GM): a window with two lists, one for the GM and one for players. The GM can't hide Settings.
* **Party HUD bars and badges** (world, GM, only with Party HUD): up to 2 bars and 2 badges under each portrait. For each one you pick a path inside the actor's data from a list of the paths your actors really have (or type one), plus a label and a colour; badges also take a Font Awesome icon. A bar left empty shows the actor's own token bar 1 or 2, so it works in any system without setup. A badge left empty is not shown.
* **Journal style** (world): Themed (parchment pages with our headings and links), Frame only (parchment window, page content as the system draws it) or Off. In every mode the game system's and the journal author's own colours win, and any text that would be hard to read is fixed automatically.
* **Calendar element** (world): where the calendar module's widget is. Leave the default.

## Support
In the browser console (F12): `game.modules.get("khitans-multiverse-ui").api.report()` saves `kmui-report.txt` with the layout of your interface. Send it with any bug report.

## Made with AI assistance
This module was designed, tested and published by FGiorgi. The code was written with the help of an AI assistant (Claude). Every release is tested by hand in real Foundry worlds before it is published.

## Credits and licence
Alegreya and Alegreya SC fonts by Huerta Tipográfica (SIL Open Font License, see `fonts/OFL.txt`). Everything else © FGiorgi, all rights reserved; see `LICENSE`.
