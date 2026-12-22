# Progetto
Obiettivo: moduli Foundry VTT v14 (ora: khitans-multiverse-ui, temi grafici) da distribuire ai patron.
Il proprietario non programma, usa Windows: parla in italiano semplice, non chiedergli di leggere o correggere codice.
Finito quando: controlli automatici passati, prova mostrata, piano di prova per Sqyre consegnato.
Verifica: `bash tools/check.sh` (Git Bash). Se su Windows non parte, dillo: non dichiarare superato nulla.
Parti critiche (usa l'agente revisore a lavoro finito): danni a mondi o dati; licenze e diritti; grafica illeggibile o brutta; modulo rotto presso i patron.

# Regole di lavoro
- Leggi STATO.md all'inizio; a fine attività aggiornalo (max 20 righe).
- Prima di progettare o revisionare leggi docs/GUIDA.md; prima di correggere, docs/TRAPPOLE.md.
- Solo codice originale; segnala ogni codice o risorsa altrui con la licenza prima di usarla.
- Il tema cambia solo l'aspetto. Mai toccare schede dei personaggi o dati di gioco.
- Nessuna cancellazione o modifica in blocco di dati senza conferma.
- Testi visibili nei file di lingua (inglese e italiano).
- Immagini AI: solo come ultima risorsa e sempre dichiarate in crediti e README.
- Diagnostica per il proprietario: macro Foundry di sola lettura che salva un .txt, mai comandi in console.
- Proposte grafiche: sempre le 4 immagini standard (`tools/mockup.mjs`), poi aspetta l'ok.
- Richiesta importante e vaga o lunga: riscrivila (obiettivo, file, vincoli, finito quando), chiedi solo ciò che manca e aspetta l'ok. Richieste semplici: esegui.
- Compiti grandi: piano e ok prima di eseguire.
- Il proprietario pubblica le release su GitHub. Il codice sorgente va sempre salvato (commit) e inviato prima della release.
- Testi Patreon, business e decisioni aziendali restano nel Project di claude.ai.
- Argomento nuovo: aggiorna STATO.md e consiglia /clear.
- Risposte brevi.

# Quando suggerire Opus
Solo per: architettura o sistema nuovo da zero; scelta costosa da cambiare; due tentativi falliti. Spiega perché. Se accetta: scrivi PASSAGGIO.md (obiettivo, contesto, file, domande); Opus scrive SPEC.md, si esegue poi con Sonnet.

# Manutenzione
- Se in STATO.md il controllo /usage manca da 7 giorni, chiedi di scrivere /usage e incollare il risultato.
- Chiedi /doctor se manca da 30 giorni o dopo aver aggiunto skill, agenti o plugin.
- Al massimo 3 modifiche proposte per volta, solo dopo l'ok.

# Compact instructions
Conserva obiettivo, decisioni, file modificati, prossimo passo.
