# XAVERT · Fase 3A · Integrità dei dati e gestione degli errori

27 dicembre 2026 · Base `424c7dd` · Branch locale `quality/xavert-phase3`

Il report di partenza `FASE-3-AUDIT-424c7dd.md` resta nella cartella di lavoro, fuori dal commit come in origine. SHA-256 verificato prima e dopo le modifiche `AA430F0CA15288A4F63572B406CC84463AC478582D48AE09DD1DA9431E112134`.

## Problemi confermati e correzioni

| Percorso | Rischio osservato | Comportamento introdotto |
|---|---|---|
| JSON | Il parser conservava solo l'ultimo valore delle chiavi ripetute. Anche il confronto poteva dichiarare equivalenti documenti ambigui. | Controllo prima della costruzione degli oggetti, con un insieme per ogni livello. Il messaggio indica chiave e posizione. Sono coperti anche JSON-LD, JWT e importazione di sessioni. |
| Precisione | La riscrittura passava per Number, alterava la rappresentazione o bloccava valori validi. | Formattazione e minificazione modificano solo gli spazi esterni alle stringhe. Confronto sui valori decimali originali. Le conversioni bloccano arrotondamenti, interi non sicuri, perdita del segno di zero e valori non finiti. |
| CSV | Intestazioni generate in conflitto, celle oltre la larghezza della prima riga, chiavi speciali e righe vuote potevano scomparire. | Lettura UTF-8 rigorosa, controlli delle virgolette e della forma tabellare, proprietà proprie anche per `__proto__`. Il convertitore rifiuta separatori a pari merito. |
| Excel | Identità del file dedotta dai metadati, valori annidati scartati, colonne omonime sovrascritte durante l'unione e risultati di formule assenti o obsoleti. | Cache legata al File, controllo del contenitore e delle celle, limiti Excel, blocco delle esportazioni ambigue. Il formato XLSX conserva le formule. I numeri JSON sicuri oltre la precisione di Excel vengono scritti come testo quando necessario. |
| XML | La scorciatoia per `#text` poteva omettere un figlio. Le sostituzioni globali cambiavano spazi nei valori. | Conversione condivisa, conservazione di testo e attributi, formattazione sul DOM. Blocco del contenuto misto non rappresentabile in ordine e di array vuoti o annidati. |
| YAML | I decimali potevano essere arrotondati prima dei controlli. Alcuni esponenti diventavano stringhe. | Controllo dei token della libreria locale, errore per numeri non convertibili esattamente e chiavi duplicate. |
| Risultati | Una lettura tardiva, un nuovo file non valido o un errore potevano lasciare esportabile un risultato precedente. | Invalidazione su modifica o sostituzione, controlli di versione delle operazioni asincrone, blocco di copia e download e gestione degli errori di avvio del download. |

Il controllo distingue le chiavi dopo la decodifica degli escape Unicode. Per esempio `"é"` e `"\u00e9"` sono la stessa chiave. Sequenze Unicode distinte, anche se visivamente simili, restano distinte. La stessa chiave in oggetti diversi è ammessa.

## Verifiche ripetibili

Prove con Node 24.21.0 ed Edge headless su Windows, profili temporanei e dati sintetici. Nessuna nuova dipendenza. La cache PWA passa da v36 a v37 e include il modulo condiviso.

- `node --test` ha superato 61 test su 61, compresi i sei nuovi test in `tests/data-integrity.test.cjs`.
- `node tests/compose-browser.cjs --data` ha superato 52 controlli. La fixture verifica il contenuto di copie e Blob, riapre XLSX, simula letture tardive ed errori di esportazione e prova i percorsi JSON diretti e integrati.
- `node tests/compose-browser.cjs` ha superato le modalità base, `--editor`, `--compare`, `--productivity`, `--id` e `--navigation`. La navigazione comprende 2.340 controlli su 15 selettori.
- `node tests/site-audit.cjs` ha superato le varianti locale e `--cdn`. Ogni variante ha controllato 96 pagine, 98 azioni e 2.748 collegamenti. Zero errori JS rilevati. I 56 download intercettati e le 16 verifiche di contenuto sono conteggi separati.
- `node scripts/screenshots.cjs --check` ha superato le modalità base, storage, search, contact, landing, headers, international, app, navigation, editor, operations, mobile e footer. Verificati aggiornamento cache e uso offline. Le immagini di riferimento restano invariate.
- `node scripts/actions.cjs --check` ha verificato l'allineamento delle pagine generate.

## Limiti residui

- I browser senza accesso al token originale tramite il reviver JSON bloccano il confronto dei numeri a rischio. Restano limiti di memoria, profondità e dimensione. L'output JSON indentato è limitato a 32 milioni di unità UTF-16.
- CSV, XML e fogli elettronici non conservano tutti i tipi JSON. Le conversioni tabellari richiedono colonne univoche e righe coerenti. Per identificativi lunghi usare stringhe. Resta attiva la protezione dei prefissi formula nei CSV. Il rilevamento del delimitatore è euristico.
- I controlli sui fogli lavorano sui valori restituiti da SheetJS. Non recuperano cifre già arrotondate dal programma di origine o dal lettore. Non è previsto il ricalcolo locale delle formule, né la conservazione completa di stili, macro e metadati. I file XLS storici privi di contenitore OLE non superano il controllo.
- La rappresentazione XML in oggetti non conserva ogni dettaglio lessicale o la posizione originale dei commenti. Il rientro presume che le interruzioni tra elementi siano di presentazione salvo contenuto misto o `xml:space="preserve"`. YAML mantiene le regole di tipizzazione della libreria inclusa.
- Il browser consente di verificare la creazione del file e l'avvio del download. Il salvataggio finale su disco, l'annullamento nella finestra del sistema e il comportamento nativo su altri browser e dispositivi restano fuori dalla prova.
- Le prove internazionali verificano layout e compatibilità dei messaggi. Non certificano la qualità delle traduzioni automatiche. Nessuna pubblicazione o verifica sul sito di produzione.
