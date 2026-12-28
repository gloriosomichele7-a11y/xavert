# XAVERT · Fase 3F · Architettura e riuso

Base `1e35272`, branch `quality/xavert-phase3`. La base indipendente è [portable/](portable/). Per un progetto nuovo bastano gli otto file di quella cartella. Per modificare XAVERT si usano anche gli adattatori e le procedure seguenti.

## Confini e risultati

Le pagine statiche condividono script classici e moduli caricati su richiesta. Il tema deve essere disponibile durante il parsing. Ricerca e navigazione devono convivere con editor, scorciatoie, preferiti, cronologia e file non salvati. Il catalogo è già pubblicato in HTML e serve anche offline. Per questo la base offre funzioni piccole mentre gli adattatori decidono struttura della pagina, criteri di ricerca, contenuti e conservazione dello stato.

| Responsabilità | Parte comune | Specificità di XAVERT |
|---|---|---|
| Tema, accessibilità e identità | AppShell, data-theme, preferenza locale, focus, etichette | theme.js compone l'header e aggiorna Compose, homeTheme e navigazione di ritorno |
| Design system | Attributi e stati nativi, colori della barra in configurazione | assets/css/global.css, components.css, theme.css e variabili --ui-* rimangono i riferimenti per la grafica. Il demo usa un foglio proprio |
| Footer e Contact | Identità testuale, indirizzo configurabile, apertura dialog | scripts/standardize-site-footer.cjs, contact.js con copia, selezione manuale e ritorno al menu mobile |
| Ricerca e lingua | Normalizzazione Unicode condivisa, etichette di navigazione configurate, brand escluso dalla traduzione | index.js conserva ranking e sinonimi, header-search.js carica la directory e protegge il lavoro in corso. hub-i18n.js e mobile.js gestiscono contesti e direzione |
| Navigazione e PWA | Preferenze, dialog, catalogo locale e demo offline | mobile.js, pwa-install.js e sw.js conservano dock, preferiti, installazione, preparazione selettiva e ripresa |
| Messaggi ed errori | utils.js applica lo stato testuale e inoltra al gestore esistente | Validazione, annullamento, pulizia e blocco dei risultati obsoleti rimangono negli strumenti |
| Import, export e risorse | AppFiles, indicatore determinato o indeterminato, rilascio del link e dell'URL temporaneo | I parser possiedono i limiti e i controlli di formato. Il proprietario di worker, anteprime e documenti resta responsabile del rilascio |

Confronto dei **40 file JavaScript applicativi modificati** in assets/js rispetto alla base, normalizzati UTF-8 LF e inclusi i blocchi generati. Da 24.421 a 23.919 righe, **502 in meno** (2,06%). Da 670.615 a 660.229 byte, **10.386 in meno** (1,55%). Il conteggio esclude template, documentazione, generatori, HTML, inventario e test. Non rappresenta il traffico di una pagina. theme.js cresce di 2.162 byte e utils.js di 2.003 byte prima della compressione. Nessuna nuova richiesta bloccante aggiunta alla home. Non sono stati misurati nuovi tempi di caricamento.

| Comportamento | Implementazioni sostituite | Dove intervenire |
|---|---:|---|
| Messaggi inline | 29 | setXavertInlineMessage in utils.js |
| Inoltro delle notifiche | 20 | notifyXavertMessage in utils.js |
| Formato dimensione | 5 | AppFiles.formatBytes |
| Avanzamento | 3 coppie mostra/nascondi | AppFiles.progress |
| Download Blob | 4 funzioni e un ramo di riserva, più il percorso generale | AppFiles.downloadBlob |

I conteggi sono per responsabilità e si sovrappongono. Restano adattatori locali per firme diverse, notifiche speciali e controlli specifici. I sorgenti comuni sono incorporati negli script già distribuiti per evitare un nuovo caricamento sincrono. Sono quindi presenti copie generate, verificate con confronto esatto.

## API della base

Gli script classici espongono binding lessicali di pagina. Includere config.js, shell.js, files.js e app.js in quest'ordine con defer, una volta per pagina. Nessun bundler, framework, font o servizio esterno. Sono necessari browser moderni con dialog, Blob, URL, Intl, Unicode e matchMedia. Per il service worker usare HTTPS o loopback.

| Interfaccia | Contratto |
|---|---|
| AppShell.theme(config, onChange?) | Una chiamata per documento. Applica la preferenza o quella del sistema e restituisce una funzione da chiamare una volta con il pulsante. onChange riceve un booleano. LocalStorage non disponibile lascia la preferenza in sessione |
| AppShell.identify(root, config) | Scrive testo in [data-site-brand] e [data-site-contact], assegna mailto. Usare nodi dedicati senza icone figlie |
| AppShell.openDialog(dialog, origin) | Apre una modale nativa e ripristina il focus se il controllo esiste ancora. Il chiamante gestisce chiusura, nome, scorciatoie e stato |
| AppShell.normalizeSearch(value) | Restituisce una stringa NFKD minuscola con parole separate da spazi. Solo per ricerca, mai per identificatori, chiavi o confronto di file |
| AppFiles.formatBytes(bytes, maxUnit = 3) | Quantità in base 1024, con etichette storiche B, KB, MB, GB. Usare 2 per fermarsi ai MB. Solo visualizzazione |
| AppFiles.progress(wrap, label, bar, value?) | Restituisce showProgress(text, percent?) e hideProgress(). Usare progress con max 100. Valori finiti limitati tra 0 e 100, altrimenti stato indeterminato |
| AppFiles.downloadBlob(blob, filename) | Avvia il download, rimuove il link anche in caso di errore e programma la revoca dopo un secondo. Propaga le eccezioni. Il browser non certifica il salvataggio su disco |

In XAVERT downloadFile(filename, content, mimeType) mantiene firma e ritorno booleano. setXavertInlineMessage(element, text, type) usa textContent e ammette info, success ed error. notifyXavertMessage(setter, text, type) aggiorna il controllo locale e chiama showMessage. Le funzioni applicative dipendono dall'ordine di caricamento di utils.js. Non trasferire queste convenzioni CSS nella base senza un'esigenza concreta.

## Configurazione e manutenzione di XAVERT

1. Modificare [scripts/site.json](scripts/site.json) per marchio della shell, contatto, chiave del tema, colori della barra, terminologia comune, prefisso e versione della cache. Mantenere il prefisso stabile e avanzare release a ogni aggiornamento. In scripts/international.cjs usare la versione uscente come fixture. Per un nuovo campo aggiornare anche il consumatore. Le chiavi esistenti dei preferiti e i dati salvati restano invariati.
2. Modificare [scripts/catalog.json](scripts/catalog.json) per il catalogo XAVERT. Verificare anche alias, directory e operazioni dirette con gli strumenti esistenti. Testi legali, metadati SEO, titolo, dominio, manifest, icone, stili e indirizzi editoriali restano espliciti. Cambiare site.json da solo non rimarchia tutte le pagine.
3. Modificare i sorgenti portable/shell.js e portable/files.js per logica universale. Nei due script distribuiti cambiare soltanto le sezioni esterne a BEGIN ed END. Rigenerare dalla radice con i comandi sotto. Dopo modifiche a email o footer eseguire anche `node scripts/standardize-site-footer.cjs` e verificare il diff delle pagine.

```sh
node scripts/platform.cjs --write
node scripts/actions.cjs
node scripts/dependencies.cjs --write
node scripts/platform.cjs
node scripts/actions.cjs --check
node scripts/dependencies.cjs
node --test
```

4. Eseguire anche le suite browser elencate sotto. Pubblicare eventuali aggiornamenti futuri come insieme coerente dopo i controlli. Tenere sorgenti, artefatti e checksum nello stesso commit. In caso di rollback preparare una release successiva con il codice precedente verificato, senza riutilizzare il nome di cache di una versione diversa.
5. Cache v42. Le 40 pagine che richiedono le nuove API indicano `utils.js?api=2`. Il worker v41 ignora questa query, così una pagina nuova può ottenere il codice aggiornato dalla rete. Il v42 associa esclusivamente questa variante alla chiave senza query. Le query arbitrarie rimangono escluse. Per future incompatibilità avanzare il numero API e il test insieme. Non forzare l'attivazione su editor aperti. In una vecchia scheda con cache parziale può essere necessario terminare il lavoro, chiudere le schede e riaprire online.

## Nuovo progetto indipendente

1. Copiare esclusivamente gli otto file di portable/ in una cartella vuota sotto il proprio controllo, su un'origine dedicata. Mantenere come riferimento la revisione di partenza. Il demo non richiede npm.
2. Cambiare Project in config.js. Usare brand ed email fittizi nei test, themeKey univoca, colori light/dark, labels e catalog di oggetti con title e id di sezioni locali. Allineare il manifest, i colori di style.css, lang, testi e policy. Il demo è noindex. Se si intende distribuire un'app installabile, preparare icone proprie, intestazioni HTTP, informative e test di installazione.
3. Da radice eseguire `python -m http.server 8765 --bind 127.0.0.1 --directory portable` e aprire `http://127.0.0.1:8765/`. Provare la ricerca di cafe, il tema, la modale e un file sintetico UTF-8. Il limite di 1 MiB è del demo. Il salvataggio restituisce i byte originali. Se un secondo file è invalido, il primo non è più esportabile.
4. La registrazione del worker del demo è limitata a localhost e 127.0.0.1. Per un progetto autonomo abilitare solo l'origine HTTPS prevista. In sw.js aggiornare prefisso, versione e lista statica. L'installazione richiede l'intera lista, la pulizia è circoscritta al prefisso e allo scope. Non aggiungere input, risultati, URL personali o servizi dinamici. Un'installazione parziale del demo non ha le funzioni avanzate di ripresa di XAVERT.
5. Per aggiornare un progetto derivato confrontare le revisioni di shell.js e files.js, applicare le sole modifiche compatibili, mantenere configurazione, stili e dati separati e incrementare la cache. Adeguare le asserzioni di tests/portable-browser.cjs ai nuovi contenuti. Controllare anche locale, tastiera, focus, errori, esportazione, seconda visita offline e passaggio tra versioni.

## Motori e terze parti

- **PDF e immagini** condividono DocumentMedia per caricamento, distruzione e controllo dell'output canvas. Compose, Workspace e worker mantengono proprietà dei buffer e semantica vettoriale. AppFiles gestisce soltanto l'uscita e gli indicatori comuni.
- **CSV, Excel e JSON** usano csv-safe.js, data-integrity.js e gli adattatori dei fogli. Worker e pagina possono avere ambienti diversi. Conservare controlli su duplicati, precisione, formule, codifica e dimensioni. Il lettore UTF-8 del demo non è un importatore di fogli.
- **ZIP** mantiene file-core.js e zip-core.js vicino agli importatori Office e agli strumenti archivio. Non separare i controlli di percorso, volume espanso e formato dai flussi che li richiedono.
- Il template contiene solo codice e testo di prima parte, senza asset XAVERT, pacchetti vendor, WASM, font scaricati, pesi IA, dati OCR o codec. L'esempio non concede nuove licenze. Valutare i diritti del proprio progetto prima della redistribuzione. Per gli strumenti completi restano le verifiche di [fase 3E](FASE-3E-COMPATIBILITA.md) e l'[inventario](DEPENDENCIES.json).

## Regressioni e riproducibilità

Su Windows con dati sintetici e server locali. Per gli strumenti QA opzionali usare l'ambiente Playwright documentato in fase 3E, fuori dalla cartella portable.

| Comando | Risultato osservato |
|---|---|
| node --test | 80/80, inclusi quattro nuovi test in tests/platform.test.cjs |
| node tests/portable-browser.cjs | Edge, viewport 360 × 720, identità indipendente, ricerca con accenti, tema persistente, focus, copia byte per byte, rifiuto di UTF-8 invalido, otto risorse in cache e ricarica offline |
| node tests/site-audit.cjs anche con --cdn | 96 pagine, 98 azioni e 2.730 collegamenti in ciascuna configurazione |
| node tests/compose-browser.cjs | Base e opzioni --editor, --compare, --productivity, --id, --navigation, --resources, --data. Inclusi 54 controlli dati e 20 cicli modifica/annullamento |
| node scripts/screenshots.cjs --check | Eseguite singolarmente --headers, --contact, --search, --international, --app, --navigation, --editor, --operations, --mobile, --footer, --landing e --storage |
| node scripts/bench-pwa.cjs | Superati --verify e --security, inclusi recupero download, Office e i due modelli IA locali con CSP di produzione |
| node tests/compatibility.cjs | Edge, Firefox e WebKit. Anche chromium,webkit --mobile e chromium,firefox,webkit --ocr. Permane l'avviso ita.special-words già osservato nella fase 3E |
| node tests/compatibility.cjs chromium --axe --full | 96 pagine, zero violazioni automatiche e 22 esiti inconcludenti. Restano le limitazioni manuali di fase 3E |

Durante l'integrazione, esecuzioni su file parzialmente rigenerati hanno fallito su ricerca e messaggi. Ora i test controllano corrispondenza dei sorgenti, ordine degli script e chiave di cache. La fixture di ricerca usa lo stesso modulo del browser. Il server di test Compose consente il solo URL aggiuntivo previsto. I gruppi interessati sono stati ripetuti. Per riprodurre le prove, completare la generazione prima di avviare i browser e non modificare gli asset durante le esecuzioni.

I risultati riguardano il desktop e l'emulazione. Nessuna prova fisica su iOS o Android, nessuna nuova certificazione di accessibilità, nessuna misura completa di aggiornamento di una PWA installata da uno store. La cache precedente è simulata con risorse selezionate. Il demo prova l'indipendenza della base su un'origine locale dedicata.
