# tools/ — automated checks (not shipped in the module zip)

Generic Foundry v14 test kit, copied from the earlier devkit and made system-agnostic.
Setup once: `cd tools && npm i` (jsdom). Playwright + Chromium are expected at `/opt/npm-tools/node_modules/playwright`.

| Command | What it does |
|---|---|
| `tools/check.sh` | Runs everything below in order. `tools/check.sh --update-baseline` accepts new screenshots as the baseline. |
| `node tools/agnostic-audit.mjs .` | Game-system ids, fixed `system.…` data paths, system checks, old theme names in the shipped files → must be 0. |
| `node tools/theme-audit.mjs .` | The shared layout (`styles/core.css`) has no colours, pictures, fonts, borders or shadows; every theme in `scripts/themes/index.js` has its fields, its stylesheet, a name in every language, and sets the same `--kmui-…` properties as the others. |
| `node tools/smoke.mjs . [--system id] [--full] [--player] [--lang it] [--off]` | Loads the module into the Foundry stand-in, fires init → ready, runs `smoke-checks.mjs`. `--full` = optional modules present, otherwise a bare world. Two fake systems with different data shapes: `test-system-alpha`, `test-system-beta`. `--off` = theme turned off. `--theme id` = the GM's theme setting (an unknown id must fall back to the default). |
| `node tools/i18n-audit.mjs . --prefix KMUI` | Italian file complete, nothing identical to English, every key used in code exists in every language. |
| `node tools/visual.mjs . [--update] [--only a,b]` | Real browser: stand-in pages (`pages/game.html`) for each view → `shots/*.png`; contrast of every text against the real pixels behind it; compare with `baseline/*.png`. |
| `python3 -I tools/css_prune.py --check <css…>` | Lines that can never win (a later rule with the same selector, in the same layer, sets the same property) → must be 0. `--fix` removes them; `make-black-flag.py` does it for Black Flag. |
| `node tools/snapshot.mjs . <out-dir>` | Real browser: runs `macros/kmui-snapshot-macro.js` (the same read-only macro the owner runs in real Foundry) on every view in every theme → one snapshot per view. |
| `node tools/snapshot-diff.mjs <old> <new> [-v]` | Every element's box and computed styles, old vs new (two snapshot folders, or two files from real Foundry). Use it to prove a cleanup changes nothing. |
| `tools/release.sh . <version>` | Bumps version + download URL, syntax checks, zips (no tools/), verifies → `dist/<id>-<version>/`. |
| `tools/fetch.sh <owner/repo>` | Downloads the latest released zip (the source of truth). |

`lib/standin-dom.mjs` is the shared stand-in of Foundry's interface DOM and the optional modules. It is approximate.
When code passes here but fails in real Foundry, the stand-in was wrong. Fix it in the same batch, so the same bug can't come back.
