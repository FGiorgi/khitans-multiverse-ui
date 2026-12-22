# Guida: moduli Foundry VTT v14 con Claude Code (Windows, piano Pro)

Obiettivi: consumare meno token e avere meno bug.

## Guide lette (lettura del 2026-12-22)

| N. | Guida | Esito e data |
|---|---|---|
| 1 | https://code.claude.com/docs/en/best-practices | Letta per intero. Nessuna data in pagina. |
| 2 | https://code.claude.com/docs/en/costs.md | Letta per intero. Nessuna data in pagina. |
| 3 | https://foundryvtt.wiki/en/development/guides/package-best-practices | Letta per intero. **Datata: dichiara di essere aggiornata a Foundry v9.** |
| 4 | https://anthropic.com/engineering/effective-context-engineering-for-ai-agents | Letta per intero. Pubblicata il 29/09/2025 (oltre un anno fa). |
| 7 | https://foundryvtt.wiki/en/development/api/applicationv2 | Letta per intero. **Aggiornata a v13, non a v14.** |

Per le guide 3, 4 e 7 lo strumento WebFetch dava solo riassunto o intestazione: il testo intero è stato letto col browser.

**Come leggere le etichette**
- **[consenso]**: indicazione netta della guida, senza contrasti tra quelle lette.
- **[opinione discussa]**: le guide non concordano del tutto, o dipende dal caso.
- **[deduzione]**: ragionamento mio applicato al tuo caso; la guida non lo dice.

Il numero tra parentesi è la guida di origine.

## A. Come lavori in ogni sessione (meno token)

1. Un lavoro per sessione. Quando passi ad altro scrivi `/clear`: la vecchia chat non viene più ripagata. [consenso] (1, 2)
2. Se hai corretto due volte la stessa cosa senza successo, `/clear` e riscrivi la richiesta includendo ciò che hai imparato. [consenso] (1)
3. Se Claude parte male, premi `Esc` subito. [consenso] (1, 2)
4. Richieste precise: quale modulo, cosa vedi, cosa ti aspetti, come capire che è risolto. Allega lo screenshot. [consenso] (1, 2)
5. Per lavori grossi o poco chiari chiedi prima un piano (plan mode), oppure fatti intervistare e salva il risultato in un file. [consenso] (1, 2)
6. Controlla ogni tanto `/usage`: su Pro mostra cosa consuma di più. [consenso] (1, 2)
7. Dopo una pausa di oltre un'ora la memoria temporanea (cache) scade e il messaggio seguente costa di più. Meglio `/clear` se non serve la storia. [consenso] (1, 2)
8. `/compact` è a sua volta costoso; `/clear` non costa nulla. [consenso] (2)
9. Niente `/loop` o attività pianificate lasciate accese: consumano anche se non scrivi. [consenso] (1, 2)
10. Disattiva con `/mcp` i collegamenti esterni che non usi. Per GitHub preferisci il programma `gh`. [consenso] (1, 2)
11. Modello: Sonnet per lavori piccoli e chiari, Opus per bug difficili. La guida 2 parte da Opus; su Pro io partirei da Sonnet. [opinione discussa] (1, 2) + [deduzione]
12. Abbassa `/effort` nelle prove rapide, alzalo per bug sfuggenti. [consenso] (1, 2)
13. Gli assistenti secondari (subagent) tengono fuori dalla chat gli output lunghi, ma consumano token propri. Usali per ricerche ampie o per una revisione indipendente, non per abitudine. [opinione discussa] (1, 2, 4)
14. Quanto preoccuparsi del contesto pieno: la guida 1 dice che oggi capita di rado, la 4 che resta una risorsa scarsa. In pratica: tienilo pulito. [opinione discussa] (1, 4)

## B. Come si prepara il progetto

15. `CLAUDE.md` breve (sotto 200 righe): solo ciò che Claude non ricava leggendo i file, cioè comando dei test, decisioni prese, trappole già viste. [consenso] (1, 2)
16. Le procedure lunghe (rilascio, post Patreon) vanno in "skill", caricate solo quando servono. [consenso] (1, 2)
17. La skill di rilascio deve partire solo se la lanci tu (`disable-model-invocation: true`). [consenso] (1)
18. Non riempire il contesto in anticipo: lascia che Claude apra i file quando servono. Cartelle e nomi chiari lo aiutano a trovarli. [consenso] (4, 1)
19. Per lavori lunghi tieni un file di appunti (cosa è fatto, cosa manca, bug aperti) da rileggere nella sessione nuova. [consenso] (4)
20. Regole piccole e chiare, con pochi esempi ben scelti, meglio di lunghi elenchi di casi. [consenso] (4)

## C. Meno bug

21. Claude deve avere un controllo che risponde sì o no: i test in `tools/`. Scrivi il comando esatto in `CLAUDE.md`. [consenso] (1, 2)
22. "Fatto" vale solo con la prova: comando eseguito con il risultato, o screenshot. [consenso] (1)
23. Per un bug: prima un test che lo riproduce, poi la correzione. [consenso] (1)
24. Un pezzo alla volta, provando subito. [consenso] (2)
25. Un controllo automatico (Stop hook) può impedire a Claude di chiudere se i test falliscono. [consenso] (1)
26. Se i test producono molto testo, filtralo per mostrare il necessario. L'esempio della guida 2 è uno script Linux: su Windows va adattato. [consenso] (2) + [deduzione]
27. Prima di un rilascio, revisione da una sessione "fresca" (`/code-review`) limitata ai problemi di funzionamento, non allo stile. [consenso] (1)

## D. Errori gravi: barriere

28. Ciò che non deve mai succedere va imposto con regole di blocco o hook, non solo scritto in `CLAUDE.md`. [consenso] (1)
29. Imposta la richiesta di conferma per `git push` e blocca la lettura di file con password o chiavi. [consenso] (1)
30. Le regole di blocco non fermano uno script che apre un file da sé; il "sandbox" citato dalla guida vale per macOS, Linux e WSL2, non per Windows normale. [consenso] (1)
31. L'annullamento `/rewind` non recupera le modifiche fatte da comandi: usa sempre git. [consenso] (1)
32. Prova solo in un mondo di test, mai in quello vero né in quello di un patron. Claude non deve poter scrivere nella cartella dei mondi. [deduzione]
33. Nessuna cancellazione o modifica in blocco di dati senza finestra di conferma. (regola del progetto, non delle guide) [deduzione]

## E. Codice Foundry (rilasci e compatibilità)

34. Versione scritta come testo, numeri tipo 1.2.3, senza suffissi "-beta". Ogni modifica cambia numero; mai due pacchetti diversi con lo stesso. [consenso] (3, datata)
35. Nel `module.json`: `manifest` è un indirizzo fisso all'ultima versione (file grezzo); `download` punta allo zip di quella versione precisa. [consenso] (3, datata)
36. Attenzione: una release GitHub pubblica è scaricabile da chiunque. Decidi come distribuire ai patron prima di impostare gli indirizzi. [deduzione]
37. Maiuscole e minuscole nei percorsi devono coincidere: su Windows l'errore può non vedersi e rompersi dal patron. Niente spazi nei nomi; usa `nomi-cosi`. [consenso] (3) + [deduzione]
38. Testi visibili nei file di traduzione fin dall'inizio, con chiavi proprie del modulo. [consenso] (3)
39. Non importare file da altri moduli o dal sistema. Se dipendi da altri, dichiara tutte le dipendenze. [consenso] (3, datata)
40. Se sostituisci un comportamento di Foundry, prevedi il ritorno a quello originale in caso di errore. libWrapper aiuta. [consenso] (3)
41. Per impostazioni e tasti rapidi usa le funzioni di Foundry. [consenso] (3)
42. Gli esempi per i pulsanti della barra laterale nella guida 3 sono di epoca v9 (jQuery): non copiarli per v14. [deduzione] (3, 7)

## F. Temi grafici e finestre (ApplicationV2)

43. Le finestre nuove usano ApplicationV2. La vecchia Application è destinata a sparire in v16. [consenso] (7)
44. Non dare per scontato jQuery: il codice lavora sugli elementi della pagina (`this.element`). [consenso] (7)
45. Le finestre si ridisegnano, anche a pezzi: ciò che il tema aggiunge con JavaScript va riapplicato dopo ogni disegno (`_onRender`). [consenso] (7) + [deduzione]
46. Clic gestiti con `actions` e `data-action`; i pulsanti che non inviano un modulo hanno `type="button"`, altrimenti la pagina può ricaricarsi. [consenso] (7)
47. Controlla ogni tema in **chiaro e scuro**. La guida 7 dà una macro per alternarli: cambia un'impostazione, usala nel mondo di test. [consenso] (7)
48. Leggibilità: per ogni tema, screenshot di scheda, chat, finestre e menu, controllando contrasto e testi tagliati. Nessuna guida dà soglie di contrasto. [deduzione] (1)
49. La guida 7 è ferma a v13: per v14 verifica in Foundry (console o codice installato in `resources/app/client/applications`) prima di fidarti. [deduzione] (7)

## G. Licenze

50. Le due pagine wiki (3 e 7) sono sotto licenza CC BY-SA: copiarne il codice comporta attribuzione e stessa licenza. Scrivi codice originale. [consenso] (3, 7) + [deduzione]
51. Non incollare gli esempi così come sono: almeno due contengono errori evidenti. [deduzione] (3, 7)

## Cosa queste guide non coprono

Regole Patreon, licenze dei sistemi di gioco, protezione dei dati dei mondi, contrasto grafico e novità di Foundry v14.
