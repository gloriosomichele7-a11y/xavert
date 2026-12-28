# XAVERT · Fase 3B · Prestazioni, memoria e file grandi

27 dicembre 2026 · Base `a7c2c5a` · Branch locale `quality/xavert-phase3`

## Risultato misurato

Nel campione sintetico da 100 MiB, il tempo mediano della fusione è sceso di 125,56 ms e il picco RSS mediano di 49,32 MiB. La riduzione più evidente si osserva subito dopo la copia delle pagine. Il salvataggio e la creazione del Blob restano costosi.

| Input totale | Tempo prima → dopo, ms | Riduzione | Picco RSS prima → dopo, MiB | Riduzione | RSS dopo copia prima → dopo, MiB | Riduzione |
|---|---:|---:|---:|---:|---:|---:|
| 10 MiB | 75,36 → 72,82 | 3,37% | 124,66 → 104,70 | 16,01% | 103,47 → 83,75 | 19,06% |
| 50 MiB | 252,37 → 235,80 | 6,57% | 344,75 → 244,68 | 29,03% | 244,12 → 163,52 | 33,02% |
| 100 MiB | 508,85 → 383,29 | 24,68% | 544,27 → 494,95 | 9,06% | 443,80 → 326,18 | 26,50% |

Le percentuali sono calcolate sulle mediane della stessa serie alternata, con la formula 100 × (prima − dopo) / prima. In ogni cella della tabella seguente l'ordine è prima → dopo. Le ultime tre colonne riportano le mediane dei massimi **campionati**, in MiB.

| Input | RSS iniziale | Heap JS usato | External | ArrayBuffer |
|---|---:|---:|---:|---:|
| 10 MiB | 62,19 → 62,56 | 8,52 → 8,80 | 63,05 → 43,05 | 81,14 → 61,13 |
| 50 MiB | 142,63 → 142,65 | 7,46 → 7,43 | 203,03 → 103,03 | 301,12 → 201,12 |
| 100 MiB | 192,96 → 193,12 | 7,48 → 7,52 | 402,95 → 252,98 | 501,01 → 451,03 |

RSS misura la memoria residente del processo. Heap JS misura la parte usata dell'heap V8. External e ArrayBuffer sono contatori di Node relativi alle allocazioni esterne e ai buffer. Hanno perimetri e aggiornamenti differenti, con possibili sovrapposizioni. Non vanno sommati alla RSS o tra loro. Il guadagno osservato riguarda soprattutto i buffer. L'heap JS varia poco e in due taglie cresce leggermente.

| Input | Intervallo tempo prima → dopo, ms | Intervallo picco RSS prima → dopo, MiB |
|---|---:|---:|
| 10 MiB | 74,15–95,01 → 64,15–83,95 | 124,55–124,86 → 104,63–104,76 |
| 50 MiB | 250,90–450,41 → 215,38–277,81 | 244,91–345,19 → 244,38–244,82 |
| 100 MiB | 459,54–701,34 → 372,45–475,23 | 443,91–644,59 → 444,10–495,03 |

### Metodo e confronto con l'audit

- `node scripts/bench-merge.cjs` su Windows con Node 24.21.0 e la stessa pdf-lib locale. Tre processi nuovi per taglia e versione, 18 in totale, alternati prima/dopo. La versione di riferimento riproduce il ciclo di fusione di `a7c2c5a`. La versione nuova invoca la funzione effettiva del worker. La generazione dei PDF avviene nel processo padre.
- Come nell'audit, ogni prova usa due File identici, una pagina ciascuno, con un'immagine RGB non compressa di lato 1.322, 2.956 o 4.180 pixel. Il contenuto sintetico è uniforme. Si misura dalla creazione del documento fino al Blob, esclusa la verifica. Tutte le 18 uscite sono state riaperte e controllate per numero di pagine, dimensione del flusso RGB e valori dei byte.
- [Dati grezzi della serie alternata](benchmarks/phase3b-merge.jsonl). Ogni riga contiene versione, byte in ingresso e uscita, tempo in ms, picco RSS in MiB e cinque campioni. I campioni sono raccolti dopo la preparazione, dopo ciascuna delle due copie, dopo save e dopo il Blob. Ogni campione contiene RSS, heapUsed, external e arrayBuffers. Il picco è il massimo di processo fino al Blob, inclusa la preparazione, rilevato con process.resourceUsage().maxRSS.
- L'audit storico su `424c7dd` riportava 81, 507 e 702 ms e 124,2, 269,1 e 493,4 MiB. Rispetto a quel dato storico, il nuovo picco a 100 MiB è leggermente superiore (+1,55 MiB). La dispersione dei picchi impone cautela. Tre prove non dimostrano un miglioramento su ogni macchina. La prima variante sperimentale, con la sola condivisione durante la copia, ha anche mostrato una regressione a 100 MiB ed è stata scartata.
- Queste misure isolano il motore. Non misurano avvio del worker, DOM, GPU, WASM, RAM complessiva di Edge, salvataggio su disco o dispositivi mobili. I risultati non sono estrapolabili a PDF multipagina molto compressi. Per gli altri strumenti le prove verificano funzionalità e rilascio delle risorse, senza attribuire percentuali di memoria non misurate.

## Interventi e compromessi

- **Merge** elabora i File in sequenza in un worker locale terminabile. Il buffer finale viene trasferito al thread principale. Il worker condivide i payload grezzi da 64 KiB mantenendo distinti i dizionari. Per input da 1 MiB usa viste sui flussi che coprono almeno l'80% del file. La modifica di slice e clone è limitata a istanze private usate in lettura. Nessuna modifica ai prototipi o ai bundle. Questo dipende dal comportamento della versione inclusa di pdf-lib e richiede di ripetere le prove a ogni aggiornamento.
- **Compose** richiede la codifica PNG di una pagina solo quando serve il ripiego esistente. Rilascia il riferimento al documento e al copiatore dopo l'ultima pagina utilizzata. Conserva il conteggio dei ripieghi e interrompe l'esportazione su errori di memoria riconosciuti.
- **Workspace** usa Blob immutabili per anteprima, download e annullamento. Elimina una copia del risultato di save e memorizza la lunghezza della cronologia. Rimangono fino a quattro annullamenti, uno per la versione precedente sopra 20 MiB.
- **Compress, Convert, Redact e Split** caricano jsPDF solo quando serve, liberano canvas e documenti prima delle fasi successive e gestiscono la cancellazione dei rendering. Lo ZIP viene generato per voci. Le soglie di avviso dipendono dall'indicazione approssimativa deviceMemory. La risoluzione di esportazione oltre il limite del canvas produce un errore esplicito. Le anteprime possono essere ridimensionate. I file grandi rimandano il conteggio pagine all'elaborazione.
- **Immagini** libera i canvas temporanei dopo la codifica, conserva quello interattivo di redazione, elabora il grigio a strisce e passa il JPEG al PDF come byte. Evita una ricodifica se il formato coincide. Il limite è di 24 MP con indicazione fino a 2 GiB e 48 MP fino a 4 GiB. Negli altri casi resta il tetto di 100 MP. I limiti sono precauzioni e non garanzie di memoria disponibile.
- **Rimozione sfondo e ingrandimento** riutilizzano pixel e maschere, eliminano la seconda decodifica dell'anteprima finale dell'ingrandimento e revocano gli URL temporanei. Invariati modelli, impostazioni di qualità e modalità esistenti di acquisizione dei modelli. Nessun servizio o costo aggiunto.
- **Storage, ZIP e fogli** riutilizzano lo spazio per la verifica a blocchi, preservano il confronto byte per byte, generano ZIP in parti e verificano progressivamente lunghezza e CRC in decompressione. L'anteprima Excel legge una finestra di otto righe e otto colonne. La ricerca conserva solo gli indici mostrati e conta tutti i risultati. Il confronto esporta CSV a blocchi con le stesse protezioni della fase 3A.
- **OCR** rende direttamente sul canvas di anteprima, scarta i worker avviati dopo l'annullamento e riduce l'attesa prima del rilascio sui profili con meno memoria. Le immagini intermedie vengono liberate al termine del riconoscimento.
- **Limiti residui**. Il browser può chiudere una scheda prima di segnalare l'esaurimento della memoria. Alcune chiamate sincrone di pdf-lib, jsPDF, SheetJS e delle API canvas possono ancora occupare il thread principale. Il worker migliora la possibilità di interrompere Merge ma comporta costi di avvio. Il salvataggio finale richiede ancora il risultato completo. ZIP mantiene gli input per la generazione. La verifica di sessioni ripetute non dimostra l'assenza di perdite per sessioni illimitate.

## Regressioni

- `node --test` ha superato 65 test su 65. I quattro nuovi test coprono condivisione dei flussi, riuso dopo un fallimento, fusioni da oltre 10 MiB con immagini distinguibili, blocco finale parziale di Storage e decompressione ripetuta con lunghezza o CRC errati.
- `node tests/compose-browser.cjs` ha superato le modalità base, editor, compare, productivity, id, navigation, data e resources. Confermati i 52 controlli della fase 3A. Verificati anche la cancellazione e il riavvio di Merge, l'assenza del caricamento jsPDF in fusione e il ripiego su pagina vuota.
- `--resources` verifica 20 cicli modifica/annulla con un solo URL di anteprima corrente e rilascio al reset, avvio tardivo di un worker OCR dopo annullamento, 6 cicli OCR, 4 rimozioni sfondo e 6 ingrandimenti. Inferenza simulata per riproducibilità, con RawImage locale reale e controlli sull'alfa. Queste prove non misurano il consumo dei modelli né l'accuratezza del riconoscimento.
- `node tests/site-audit.cjs` e la variante `--cdn` hanno superato 96 pagine, 98 azioni e 2.742 collegamenti ciascuna. Sei inclusioni statiche di jsPDF sono state sostituite dal caricamento locale su richiesta. Audit locale con 56 download intercettati, 16 verifiche registrate e zero errori JS rilevati.
- `node scripts/screenshots.cjs --check` superato nelle modalità base, storage, search, contact, landing, headers, international, app, navigation, editor, operations, mobile e footer. La prova Storage usa 64 MiB di old-space V8 e un file sintetico da 12 MiB. Le immagini di riferimento sono rimaste invariate.
- `node scripts/actions.cjs --check` superato. Cache PWA v38 con il nuovo worker Merge, encoder locale mantenuto nella cache e aggiornamento da v37 verificato. Nessuna nuova dipendenza. Il precedente report tecnico resta fuori dal commit, con lo stesso SHA-256.
