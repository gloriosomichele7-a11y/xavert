# Xavert v57 · Rapporto di consegna

30 dicembre 2026 · branch feature/international-tax-toolkit · base 0fda17c. Il controllo iniziale con git status non ha rilevato modifiche locali tracciate o file nuovi. Lavoro locale senza push, merge o deploy. La build precedente nella cartella dist è stata conservata in .release/dist-before-v57.

## Risultato misurato

| Misura | v56 | v57 |
|---|---:|---:|
| Card principali | 7 categorie | 8 workspace |
| Selezioni dalla home alla prima operazione PDF | 3 | 1 |
| URL attivi nel catalogo | 80 | 80 |
| Funzioni immagine sospese | 2 | 2 |
| File pubblici | 483 | 485 |
| Byte pubblici | 21.208.816 | 21.074.859 |
| Cache iniziale osservata nel test di migrazione | 50 | 52 |

La dimensione della distribuzione è scesa di 133.957 byte, circa lo 0,63%. I due nuovi file pubblici sono il modulo workspace e il relativo CSS. L’inventario comprende anche vercel.json, per un totale di 486 file e 21.077.080 byte. La produzione esclude quel file dalla cartella pubblica. Il comando node scripts/production.cjs ha verificato dimensioni e SHA-256 per ciascun file su Windows e in un contenitore Linux Node 24 Alpine senza rete. Nessuna modifica alla CSP, ai redirect o alla sitemap. Nessun nuovo pacchetto di runtime.

## Navigazione e continuità del lavoro

| Workspace | Prima operazione | Altre funzioni |
|---|---|---|
| PDF | Unione | Divisione, pagine, immagini, compressione, OCR, composizione, firma grafica, editor con annullamento |
| Documents and text | Anteprima Word | Conversioni, OCR, Markdown, confronto, conteggio, modifica e documenti amministrativi |
| Images and graphics | Ridimensionamento | Annotazione, oscuramento, metadati, compressione, formati, palette, SVG e favicon |
| Files and storage | Rinomina massiva | Archivi ZIP, duplicati, spazio, controllo file e Base64 |
| Excel and data | Modifica del foglio | Confronto, CSV, conversioni, JSON, XML, YAML e SQL |
| Everyday tools | Intervallo tra date | Tax ID, unità, età, fusi orari, QR e codici a barre |
| Privacy and security | Generazione password | Passphrase, hash, verifica file, metadati, oscuramento, token e intestazioni |
| Development | Formattazione JSON | Formati dati, web, regex, SEO, configurazioni, preparazione di prompt e revisione manuale |

Le vecchie categorie, le pagine dedicate e gli URL con parametro tool restano utilizzabili. La ricerca mantiene alias e sinonimi. La nuova mappa in scripts/workspaces.json si aggiunge al catalogo e verifica la copertura degli URL al momento della generazione. La firma visiva non certifica il documento. I controlli specialistici continuano a usare i motori delle singole pagine.

Nel medesimo motore i pannelli rimangono montati quando possibile. Il riuso è esplicito per testo, PDF singolo e risultato immagine compatibile. Le operazioni che cancellano un risultato hanno una richiesta di conferma nei casi previsti dall’adattatore. Il passaggio a un altro motore apre la sua pagina e chiede conferma in presenza di modifiche rilevate. Non esiste un trasferimento automatico universale fra motori, né un salvataggio persistente dei documenti. Le impostazioni avanzate dipendono dal motore. I collegamenti correlati rimasti sono raccolti sotto i controlli.

## Collaudo

- 89 test Node superati su 89. Verifiche di catalogo, SEO, sicurezza, privacy, formati, precisione, PWA, inventario, piattaforma e integrità.
- Audit locale su 96 pagine, 98 azioni e 4.516 collegamenti. Zero errori di collegamento, SEO, ricerca o apertura diretta. La matrice contiene 3.072 combinazioni di pagina, tema, lunghezza delle etichette e larghezza. Larghezze di 320, 375, 390, 430, 768, 1024, 1366 e 1920 px. La [matrice per URL](MATRIX-V57.md) distingue azioni esercitate, convalide e verifiche dei file. Le 54 richieste di download intercettate includono 14 file con controllo automatico del contenuto nell’ultima esecuzione generale. La prova precedente ne aveva verificati 15, compreso l’XLSX del convertitore dati. Le prove specialistiche sono aggiuntive.
- Tutti gli otto percorsi dalla home sono stati aperti in Chromium, Firefox e WebKit a 320 e 1366 px. In Chromium sono stati inoltre percorsi gli 80 URL, inclusi i collegamenti alle operazioni dedicate.
- 2.340 verifiche di navigazione su 15 selettori. Ulteriori prove di importazione, esportazione, annullamento e ripristino con i test PDF, dati, fogli, immagini, archivi, documenti amministrativi e spazio locale. Nel test separato di riuso Chromium, Firefox e WebKit hanno conservato il testo, trasferito il PDF e riletto l’immagine elaborata a 60 px. Altri casi verificano differenze JSON, sostituzione regex e riga CSV esportata.
- Test Tax ID con calcolo, verifica, decodifica, cambio paese, CSV e XLSX nei tre motori. Test delle lingue OCR su immagini sintetiche con modelli locali di prova. 9 campioni su 9 a 36 px senza errori, 1 su 9 a 13 px senza errori. Il riconoscimento su caratteri piccoli richiede revisione.
- Axe in Chromium su 96 pagine senza violazioni automatiche. Su 67 pagine restano controlli incompleti segnalati da axe. Verifiche mirate di contrasto in entrambi i temi e controlli di tastiera e focus. Nessuna certificazione WCAG. Il test di zoom CSS al 200% è distinto dallo zoom nativo del browser. I test RTL, le stringhe estese e le emulazioni mobili non costituiscono una traduzione automatica reale o una prova su telefoni fisici.
- L’audit generale usa strumentazione di laboratorio per osservare richieste e download. Le prove di compatibilità e migrazione usano gli header del repository. I test sono stati eseguiti durante l’iterazione. I problemi individuati sono stati verificati con nuove esecuzioni mirate. Non sono state provate tutte le combinazioni di formato, input, operazione e dispositivo.

## Installazione e aggiornamento

Il service worker pubblico letto da https://xavert.com/sw.js corrispondeva a v47-saved. Il suo SHA-256 222FC86CE3B46C9344678F4F299FC2558D4BC1EE7AF9E26950E786197DED3496 coincide con quello della copia b95e9cc. La migrazione è stata riprodotta su loopback con quella copia e con una copia della v56 iniziale. In entrambi i casi 50 voci iniziali, 52 finali, nessuna voce persa e quattro impostazioni preservate. Verificati tema, preferiti, cronologia, palette e apertura offline. Verificate anche le migrazioni locali da v36 e v55.

Un profilo Edge persistente e temporaneo ha letto Xavert per name, short_name e titolo Apple. Nessun errore di installabilità tramite DevTools. Identificativo, scope e start_url restano /. Non è stata effettuata un’installazione nel sistema operativo dell’utente. Il nome e l’icona delle installazioni esistenti possono rimanere quelli precedenti fino all’aggiornamento dei metadati da parte del browser. Le prove non certificano la sincronizzazione delle icone sui singoli dispositivi.

## AI, evidenze e riproducibilità

Nessuna nona card. I due modelli immagine restano sospesi. Le due utility testuali funzionano localmente con modelli di testo predefiniti e regole euristiche. Non generano risposte e non verificano i fatti. Il [rapporto AI](AUDIT-AI-V57.md) distingue i dati storici dalle prove v57 e documenta le verifiche di licenza, memoria e qualità ancora aperte.

- [Galleria dei 38 screenshot](screenshots/v57/README.md)
- [Design system e rigenerazione](DESIGN-SYSTEM.md)
- [Inventario SHA-256](scripts/inventory.json) e [dipendenze](DEPENDENCIES.json)

Comandi principali da eseguire dalla radice con gli strumenti QA già presenti nell’ambiente di test.

```text
node --test tests/*.test.cjs
node tests/site-audit.cjs
node tests/workspace-browser.cjs
node tests/workspace-browser.cjs chromium --shots
node tests/workspace-browser.cjs chromium,firefox,webkit --reuse
node tests/workspace-browser.cjs chromium --extra
node tests/compose-browser.cjs --navigation
node tests/compatibility.cjs chromium --axe --full
node tests/tax-browser.cjs
node tests/release-browser.cjs manifest
node tests/release-browser.cjs review
node tests/release-browser.cjs saved --check
node tests/release-browser.cjs upgrade .release/base57
node tests/release-browser.cjs upgrade .release/b95e9cc
```

Le copie di migrazione, i log di laboratorio e dist rimangono locali e sono esclusi da Git.
