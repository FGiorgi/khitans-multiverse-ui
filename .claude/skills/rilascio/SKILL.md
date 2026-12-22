---
name: rilascio
description: Prepara il rilascio di un modulo Foundry. Solo quando il proprietario la avvia.
disable-model-invocation: true
---
1. Controlla che le modifiche siano quelle approvate e scegli la versione x.y.z (z correzioni, y funzioni).
2. Aggiorna CHANGELOG.md e, se serve, README.md (nota sull'uso dell'AI e crediti inclusi).
3. `bash tools/check.sh`: se fallisce, fermati.
4. Fai controllare le modifiche all'agente revisore.
5. `bash tools/release.sh . <versione>`.
6. Mostra il riepilogo, poi commit e push del sorgente (con conferma). Senza questo passo non si rilascia.
7. Il proprietario crea la release su GitHub (tag = versione, senza "v", sull'ultimo commit) con module.json e module.zip da dist/. Guidalo passo passo.
8. Verifica che il manifest "latest" mostri la nuova versione.
9. Consegna il piano di prova: aggiorna in Sqyre, Ctrl+F5, 3-6 controlli (come GM e come giocatore).
