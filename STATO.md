# Stato (2026-12-22)
Fatto: primo avvio completato. Release 0.3.11 pubblicata su GitHub, storia collegata.
Strumenti tools/ adattati a Windows (Playwright, `py` al posto di python3). `bash tools/check.sh` PASSATO.
Nota: il confronto grafico segnala tutte le schermate "cambiate" (3-17%): immagini di riferimento nate su Linux, probabilmente solo differenza di caratteri. Non aggiornate (da decidere: `--update`).
Pillow non installato: serve solo a tools/mockup.mjs (proposte grafiche).
Impostazioni: autoCompactWindow 200000 già presente per Sonnet 5.5.
Skill aggiunte 2026-12-23 in .claude/skills (Addy Osmani, MIT): accessibility-engineering, frontend-ui-engineering, debugging-and-error-recovery. /doctor fatto il 23-12 (prossimo entro 30 giorni); 8 plugin inutilizzati spenti in .claude/settings.local.json (verificato in sessione nuova il 23-12).
Da fare:
1. Le 6 correzioni risultano già nel CHANGELOG 0.3.9/0.3.10. Prova nel Foundry locale (mondo "Agnostic Test Bench", sistema generico, per tutti i moduli system-agnostic): calendario con clic OK, clic destro diario OK. Da provare: menu scene/logo, link Wood & Parchment, testo scene, schede, tema Black Flag.
1a. Provati dal vivo in entrambi i temi: menu scene, link diario/chat (corsivo, sottolineati, teal/oxblood), icone ricerca. Corretto e PUBBLICATO in 0.3.12 il 2026-12-22 (icone ricerca vuote in grim-pirate). Provato anche il testo delle schede scena (barra Scenes): leggibile in entrambi i temi, nessuna correzione necessaria.
1b. Corretto e rilasciato in 0.3.11: schede della barra laterale larghe 300px in un contenitore da 280px, tagliate a sinistra (core.css). Verificato dal vivo in Wood & Parchment e grim-pirate (il nome "Black Flag" non è un tema a sé); poi release 0.3.11 solo dopo "pubblica".
2. Decidere se aggiornare le immagini di riferimento su Windows.
Controlli: /usage 2026-12-22 (limite settimanale al 92%, si azzera il 23/12 alle 13:00 UTC) · /doctor 2026-12-23 (prossimo entro 30 giorni o dopo nuovi agenti/skill; /usage entro 2026-12-29)
