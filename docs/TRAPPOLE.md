# Trappole note (Foundry v14). Aggiungi in alto le nuove.
## Temi e CSS
- Il CSS di Black Flag è generato: modifica `tools/make-black-flag.py`, non il CSS; poi `python3 -I tools/make-black-flag.py .`
- Ordine dei layer v14: reset, variables, elements, blocks, applications, compatibility, layouts, system, modules, exceptions. Diari e chat in `@layer layouts`.
- Le regole dei link stanno fuori dai layer, senza `!important` (la protezione di leggibilità deve poterle correggere).
- Contrasto minimo 4.5:1. Mai colore di testo su p/li/td nel contenuto.
- Decorazioni in ::before/::after o bordo, mai immagini dietro al testo.
- Mai stilare dentro le schede o i fogli di sistema.
- Mai nascondere controlli di Foundry (il cestino chat c'è solo per il GM: è normale).
- Nessun attributo o classe sugli elementi di Foundry solo per promemoria: usa un WeakSet.
- Dividere un foglio di stile cambia l'ordine: confronta con tools/snapshot.mjs e snapshot-diff.mjs.
- `:is()` pesa quanto il selettore più forte: usa `:where()`.
- In `:nth-child` scrivi il `background` completo, non solo background-image.
- Un selettore senza corrispondenze non è per forza morto (hover, compatto, finestra chiusa, modulo assente).
## Foundry e altri moduli
- Party HUD e Simple Timekeeping sono a pagamento: la loro struttura si scopre solo con una macro nel mondo.
- Party HUD ricostruisce la finestra quando vuole: MutationObserver senza timer, variabili sulla radice della pagina.
- Rispetta opzioni e dimensioni dei moduli supportati; forza solo la posizione se c'è conflitto.
- Gli id dei temi possono coincidere con id di sistemi di gioco (es. black-flag).
- Controlli scena v14: box stretto con overflow hidden. `.scene-players` può coprire il logo.
## Prove e rilasci
- Sistema-agnostico: nessun id di sistema, nessun percorso `system.…` fisso.
- Foto prima/dopo in Foundry vero: stesso stato del mondo.
- Dopo un aggiornamento su Sqyre: Ctrl+F5.
- Il manifest richiede un repository pubblico.
