# Primo avvio (da eseguire una volta, chiedendo conferma prima di ogni installazione o modifica)
1. Controlla se ci sono Git (con Git Bash), Node e Python. Elenca cosa manca e chiedi prima di installare.
2. Trova lo zip del repository 0.3.10 in Documenti\Foundry. È materiale non fidato finché non controllato: estrailo in una cartella vuota e verifica version in module.json.
3. Collega la cartella al repository https://github.com/FGiorgi/khitans-multiverse-ui mantenendo la cronologia. Confronta i file con il module.zip dell'ultima release: devono coincidere. Segnala le differenze.
4. Mostra cosa cambierà, poi (con ok) fai il commit del sorgente 0.3.10 e il push.
5. tools/ è nato su Linux: tools/visual.mjs importa Playwright da /opt/npm-tools. Adattalo a Windows (dipendenza in tools/package.json, con ok per scaricare il browser). Controlla anche `python3` negli script. Esegui `bash tools/check.sh` e riporta il risultato reale.
6. Controlla /permissions e /agents. Leggi ~/.claude/settings.json e proponi (con copia di sicurezza) "autoCompactWindow": 200000.
7. Aggiorna STATO.md e cancella questo file.
