# XAVERT · fase 3E

Base `2e1acab` su `quality/xavert-phase3`. Prove locali su Windows con dati sintetici. Cache shell v41. Nessuna nuova dipendenza distribuita, nessuna modifica a CSP, URL o servizi.

## Compatibilità e accessibilità

- Edge Chromium 159.0.4402.78, Firefox 162.0.1 e WebKit Playwright 27.2 hanno superato la suite mirata immagini, unità, calendario, reflow e ricerca. Tutti espongono dialog, bitmap, WebP, clipboard.write e decompressione raw. La disponibilità di un metodo non garantisce il permesso. Solo Edge espone showDirectoryPicker, altrove restano i download individuali. Il service worker ora usa AbortController e timer di 90 secondi fino al salvataggio, con test in assenza di AbortSignal.timeout.
- Emulazione touch Pixel 7 su Edge e iPhone 13 su WebKit con ar-EG e RTL forzato. Menu aperto e chiuso su home, Documenti e unità. Larghezze contenuto e viewport coincidenti a 412 e 390 CSS px. La suite app simula standalone. Verificati anche preparazione offline, errore e ripresa, categorie, Excel e Word con service worker in Edge. Mancano Safari iOS e Chrome Android fisici, installazione reale, aggiornamento da sistema operativo e memoria sotto pressione su telefono.
- Ricerca da tastiera con Invio ed Esc, ruolo dialog nell'albero accessibile e ritorno del focus al pulsante in tutti i motori. Nessun overflow orizzontale globale a 320 px con dimensione radice 200% su home, unità e conversione immagini. È una simulazione del testo ingrandito. Verificati anche anno bisestile, ora inesistente e ora ambigua di New York nel 2024. Le prove internazionali simulano traduzioni e direzione, senza revisione linguistica.
- axe-core 4.14.1 su Edge, tag WCAG A e AA fino a 2.2, stato iniziale di 96 pagine. Da 9 rilievi a 0 dopo aver lasciato che il testo visibile dia il nome alle aree di caricamento, sincronizzato il nome dell'anteprima Open Graph e assegnato ruoli a variabili aggiuntive e anteprima scorrevole. La suite ora fallisce per nuove violazioni. Audit sito locale e con configurazione CDN superati, ciascuno con 96 pagine, 98 azioni e 2730 collegamenti. Include controlli di contrasto sui colori calcolabili nei due temi.
- Restano 22 esiti axe inconcludenti su 17 pagine. Riesaminare work, ai, agenda-assistiti, bulk-rename, compose-pdf, compress-image, convert-image, cron-expression-generator, diff-checker, format-json, image-redact-annotate, image-to-text-ocr, meta-tag-generator, regex-tester, resize-image, sql-formatter e zip-manager. Revisione manuale limitata a sorgenti e risultati. Servono ascolto con screen reader, verifica visiva di focus, contrasto su sfondi complessi, zoom reale, gesti e flussi dinamici. Nessuna attestazione di conformità [WCAG 2.2](https://www.w3.org/TR/WCAG22/).

## Precisione

- Compose PDF in Edge, due fogli A4 da 210 × 297 mm con tolleranza 0,001 pt, testo vettoriale estraibile, ritaglio da 380 pt e rotazione 90°. Differenze sulla maschera rossa tra anteprima ed esportazione di 1188/247316 pixel (0,480%) e 1118/247475 (0,452%) in modalità editor. Il dato misura l'allineamento sul campione, senza certificare fedeltà tipografica, stampa o tutti i PDF.
- File sintetici reali in tests/fixtures-3e, generati con Pillow e pillow-heif. HEIC singolo e HEIF con due immagini condividono HEVC e marca heic. Decodifica 96 × 64 sui tre motori, JPEG EXIF 6 orientato a 64 × 96. Campioni RGB rosso e blu con errore massimo di 3 livelli includendo semitrasparenza. Alpha 128 e 0 conservati anche a 48 × 32. Nessuna prova esaustiva ICC, HDR, altre marche HEIF o tutte le orientazioni.
- GIF, WebP animato, APNG e contenitori potenzialmente multipli vengono indicati come uscita a fotogramma singolo prima della conversione. L'avviso prudenziale dipende dal formato. Nessuna conservazione dell'animazione. Esportazione canvas condivisa fra strumenti immagini, IA, metadati e PDF con rifiuto di Blob vuoto, nullo o MIME inatteso. In Edge entrambi i modelli locali hanno completato rimozione sfondo e ingrandimento sotto CSP di produzione. Qualità dei contorni e ricostruzione dei dettagli non misurate.
- Pulizia spazio, lotto sintetico di otto file con copia, rotazione, modifica, omonimi, HEIC non valido e video. Rilevati una coppia identica e un gruppo di tre simili, escluso il riferimento uniforme. Servono raccolte più ampie per stimare falsi positivi e negativi.
- Prima, 123456789012345 metri diventava 1.23456789e+14 nella stessa unità. Ora gli interi compatibili usano BigInt anche nello storico, 9007199254740993 byte danno 72057594037927944 bit. Verificati miglio, KiB, Fahrenheit e blocco della copia in caso di underflow. Rapporti non interi, temperature e decimali restano in virgola mobile con formattazione fino a 15 cifre significative per le frazioni. Gli interi fuori intervallo senza percorso esatto vengono rifiutati. Le regressioni dati coprono anche CSV, Excel, JSON e XML, inclusi Unicode, input ambigui e limiti numerici. Non è stato svolto un confronto con Excel desktop.

### OCR

Errori di Levenshtein su tre righe per lingua, normalizzazione NFC e spazi uniformati, mantenendo maiuscole e punteggiatura. Tesseract reale con italiano incluso e pacchetti inglese e francese serviti su loopback. Arial a 36 px in PNG e a 13 px in JPEG qualità 0,45 con sfocatura di 0,65 px. Avviso ita.special-words mancante, riconoscimento completato.

| Motore | PNG | JPEG IT | JPEG EN | JPEG FR | CER JPEG |
|---|---:|---:|---:|---:|---:|
| Edge | 0/211 | 2/72 | 1/72 | 1/67 | 1,90% |
| Firefox | 0/211 | 1/72 | 3/72 | 1/67 | 2,37% |
| WebKit | 0/211 | 1/72 | 0/72 | 1/67 | 0,95% |

Il rendering varia tra motori. Il campione breve non consente stime generali su scansioni, colonne o scrittura a mano.

## Redistribuzione prima del rilascio

Inventario e checksum aggiornati in [DEPENDENCIES.json](DEPENDENCIES.json), insieme alla [verifica precedente](FASE-3D-SICUREZZA.md). Conservare copyright e testi MIT, BSD e OFL anche per font e componenti incorporati in PDF.js. Per [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0) includere licenza, avvisi applicabili e modifiche dichiarate. Controllare separatamente dati OCR e NOTICE. Per ExifReader verificare l'accesso al sorgente della versione distribuita secondo la [FAQ MPL](https://www.mozilla.org/en-US/MPL/2.0/FAQ/).

**Verifica legale richiesta prima della distribuzione.** Per [heic-to](https://github.com/hoppergee/heic-to) 1.6.7, confermare versione nativa effettiva di libheif (riferimenti upstream 1.23.6 e 1.23.7), codec inclusi, disponibilità del sorgente corrispondente e istruzioni di compilazione, sostituzione o ricollegamento e debugging secondo [LGPL v3 §4](https://spdx.org/licenses/LGPL-3.0.html). Valutare brevetti HEVC per territorio e uso. Verificare i diritti sui pesi e la provenienza dei dati per ESRGAN Slim/Medium e [ORMBG q8](https://huggingface.co/onnx-community/ormbg-ONNX), separatamente dalle licenze dei pacchetti MIT e Apache. Nessuna autorizzazione legale implicita.

## Riproduzione

76/76 test Node, otto modalità compose-browser incluse data e resources, dodici gruppi screenshots di regressione, site-audit nelle due configurazioni, bench-pwa --verify e --security, controllo azioni e inventario. Le suite Edge e Node sono distinte dai controlli Playwright. Questi ultimi bloccano service worker e traffico esterno e servono le pagine localmente con le intestazioni del progetto.

Per ripetere i controlli aggiuntivi usare Edge installato e NODE_PATH verso una directory QA esterna con playwright 1.66.1, axe-core 4.14.1 e @tesseract.js-data/eng e fra 1.0.0. Installare Firefox e WebKit con la CLI Playwright nella stessa configurazione. Da radice eseguire

```sh
node --test
node tests/compatibility.cjs
node tests/compatibility.cjs chromium,webkit --mobile
node tests/compatibility.cjs chromium --axe --full
node tests/compatibility.cjs chromium,firefox,webkit --ocr
```
