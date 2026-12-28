# XAVERT · Fase 3G · Release candidate

**NOT READY FOR PRODUCTION** · branch `quality/xavert-phase3` · base `2405fb7` · cache `xavert-shell-20261227-v43`

La candidata è destinata alle prove locali. Tre condizioni di rilascio sono aperte. Non sono stati pubblicati file o modificati servizi remoti.

| Priorità | Decisione e prova richiesta per chiudere |
|---|---|
| Bloccante · redistribuzione | Documentare la catena dei diritti per HEIC/HEVC e pesi IA. Ottenere verifica legale di licenze, obblighi sul sorgente e brevetti per i mercati previsti. In caso di esito negativo predisporre una nuova candidata con alternative autorizzate e ripetere i test interessati |
| Bloccante · distribuzione | Verificare piano, metodo Vercel ed elenco reale dell'artefatto. Il solo perimetro statico stimato supera 100 MB. Occorre provare la fattibilità nel piano disponibile e assicurare che materiale di sviluppo e rapporti locali restino esclusi |
| Bloccante per la validazione mobile | Eseguire la checklist iPhone su Safari e app installata in ambiente autorizzato. Registrare esiti di aggiornamento, apertura offline, esportazione e VoiceOver. L'emulazione desktop non verifica queste condizioni |
| Non bloccante, monitorare | Tempi variabili in laboratorio, sovrapposizione di testo fra pagine PDF, otto esiti axe da interpretare, misure sul campo assenti, accuratezza OCR su input degradati, avviso ita.special-words e pacchetti linguistici scaricati su richiesta. Un errore di accesso, perdita di dati o fuga di informazioni riscontrati in prova impongono lo stop |

## Note di rilascio cumulative

- [3A](FASE-3A-INTEGRITA.md) · Controlli prima della costruzione degli oggetti JSON, chiavi equivalenti e annidate, conservazione dei numeri, importazioni tabellari rigorose e invalidazione di risultati obsoleti. Verificate regressioni anche per XML, YAML, CSV, Excel ed esportazioni.
- [3B](FASE-3B-PRESTAZIONI.md) · Fusione PDF in worker, operazioni sequenziali e rilascio risorse, cancellazione e limiti adattivi. La quantità di RAM disponibile su un telefono rimane ignota.
- [3C](FASE-3C-PWA.md) · Shell separata da strumenti, motori differiti, preparazione offline esplicita, tentativi ripetibili dopo un errore e riuso della cache.
- [3D](FASE-3D-SICUREZZA.md) · CSP e permessi limitati, modelli e decoder locali, inventario, controlli archivi e importazioni Office. Conservato il divieto di caricare automaticamente l'URL immagine nelle anteprime Open Graph.
- [3E](FASE-3E-COMPATIBILITA.md) · Conversioni intere esatte dove supportate, indicazione di fotogramma singolo, controlli delle esportazioni, tastiera e prove sui tre motori.
- [3F](FASE-3F-ARCHITETTURA.md) · Componenti comuni integrati negli entry point originari, configurazione separata e demo [portable](portable/). Verificati sincronismo del generatore, ordine degli script e percorso locale della guida. Rieseguito il demo su loopback con ricerca, focus, tema, UTF-8, download e otto risorse offline. Per un progetto autonomo cambiare identità, prefisso, origine autorizzata, manifest e icone. Il demo resta escluso dal perimetro statico proposto.
- **3G** · Aggiunti tipo e immagine Open Graph alle sette categorie e al generatore. Corretti semantica dei gruppi, etichette di importazione e contrasto. L'assenza dell'header poteva interrompere l'inizializzazione durante l'accesso diretto al convertitore dati. Ora il collegamento al contenuto viene inserito a inizio body se manca l'header. Aggiunta prova con script del tema bloccato. Versionati cache e inventario. Invariati percorsi pubblici, motori, dipendenze e CSP.

## SEO e URL

- Sitemap XML analizzata con parser XML. 92 URL unici, stessi 92 della v36, tutti con canonical autoreferenziale, un H1, title e descrizione univoci, nessun noindex nel documento indicizzabile. Robots consente la scansione e rimanda alla sitemap. 404, offline e fixture sono esclusi dall'indice. Work e AI sono inclusi. Agenda Assistiti e PDF Workspace restano fuori sitemap.
- Verificati og:title, og:description, og:type, og:url e presenza locale di og:image. Prima della correzione mancavano tipo e immagine su sette categorie. 90 pagine con JSON-LD su 92, assente sulle due informative. Controllati parsing e URL dichiarati. Nessun test di idoneità ai risultati avanzati e nessuna conferma di indicizzazione da parte dei motori.
- Nessun corpo statico esattamente duplicato fra le pagine in sitemap dopo rimozione di script, stili e tag e normalizzazione degli spazi. Su 4.186 coppie, sei hanno similarità Jaccard almeno 0,85 fra insiemi di sequenze di cinque parole. Sono le combinazioni di Merge, Split, Compress e PDF to JPG, con template comune e operazioni distinte. La similarità include pannelli nascosti. Verificare le query in Search Console se disponibile prima di cambiare i contenuti.
- Verifiche pubbliche di sola lettura su [worker](https://xavert.com/sw.js), [robots](https://xavert.com/robots.txt) e [sitemap](https://xavert.com/sitemap.xml). Risposta 200 e corrispondenza testuale con `424c7dd` dopo normalizzazione LF. Quattro HEAD senza seguire redirect hanno confermato 308 con destinazione attesa, sotto /tools/ e con estensione .html, per url-encoder-decoder → url-toolkit, color-converter → color-toolkit, schema-markup-generator → markup-generator e cron-generator → cron-expression-generator. Nessuna cancellazione di pagine HTML rispetto a v36. Provati anche collegamenti storici a operazioni con query e frammento negli audit locali.

## Accessibilità

Edge desktop e axe-core 4.14.1 con tag A e AA fino a WCAG 2.2. Da 22 esiti inconcludenti su 17 pagine a 8 su 7 pagine e zero violazioni automatiche su 96 pagine. Analizzati tutti i 22 gruppi iniziali.

| Gruppi iniziali | Intervento o approfondimento |
|---:|---|
| 9 | Nomi su div generici di Work, AI, Rename, ZIP, Cron, Diff, Meta, Regex e SQL. Assegnato role=group. Nessun esito inconcludente residuo per questa regola |
| 5 | Etichette multiple su quattro operazioni immagine e Format JSON. Un'unica label include la zona di rilascio, con mantenimento del controllo da tastiera |
| 2 | Intestazioni di tabelle senza dati allo stato iniziale. Ripetuto th-has-data-cells con un file sintetico in ZIP e Rename. Un passaggio positivo per ciascuna tabella, zero inconcludenti e zero violazioni nello stato popolato |
| 1 | Pulsanti simbolici − e +. Verificate associazioni Zoom out e Zoom in. Da ascoltare con VoiceOver |
| 5 | Contrasto su gradienti e simboli. In Work e AI il minimo campionato sul rosso chiaro era 4,406 e 4,376. Dopo il ritocco supera 4,5. Su Compose la prova scura supplementare ha evidenziato testo chiaro sulla pagina chiara, circa 1,08 per il titolo. Ripristinati colore e fondo del riquadro di caricamento |

Metodo aggiuntivo in [release-browser.cjs](tests/release-browser.cjs) con viewport 1366 × 900. Campionamento ogni quattro pixel sul fondo renderizzato con riempimento del testo trasparente, confronto con il colore CSS in base alla dimensione e al peso. Minimi rilevati sui nodi riesaminati in chiaro/scuro, Work e AI 4,829/7,119, Agenda 4,18/5,63, zoom Compose 13,983/13,687 e OCR 5,928/9,369. Per il minimo di Agenda si applica la soglia 3. Dopo la correzione il riquadro Compose non figura più fra i casi incerti del tema scuro. Le misure di campionamento e la revisione del markup hanno limiti su gradienti, trasparenze, stati dinamici e dispositivi. Nessuna attestazione di conformità [WCAG 2.2](https://www.w3.org/TR/WCAG22/).

## Prestazioni e Web Vitals

[Misure grezze](benchmarks/phase3g-pwa.json). Confronto contemporaneo fra `7c54523` e la candidata v43 con lo stesso scripts/bench-pwa.cjs --prepare, copie statiche con LF Git, Edge headless, server HTTP locale e profili nuovi. Tre coppie alternate e una coppia aggiuntiva con --slow. Nel JSON i primi tre risultati sono ordinari, il quarto ha latenza fin dall'avvio. Ogni terna indica ms, risposte del server e byte di corpo non compressi. ready è un tempo approssimato tramite polling. loadEventEnd non coincide con la fine del rendering. Le mediane del nuovo riferimento possono differire dai valori storici pubblicati in 3C.

| Indicatore | 3C | 3G |
|---|---:|---:|
| Precache obbligatorio | 43 file, 493.213 B | 43 file, 496.673 B |
| Pacchetto strumenti completo | 78 file, 12.631.814 B | 79 file, 12.241.098 B |
| Totale teorico | 13.125.027 B | 12.737.771 B |

| Operazione | ms 3C → 3G | Δ tempo | Richieste | Byte |
|---|---:|---:|---:|---:|
| Home iniziale | 545 → 506 | -7,2% | 61 → 61 | 676.969 → 683.312 |
| Home controllata dal worker | 1182 → 1014 | -14,2% | incluse | inclusi |
| Ritorno Home | 135 → 121 | -10,4% | 0 → 0 | 0 → 0 |
| Merge PDF | 198 → 176 | -11,1% | 7 → 7 | 192.436 → 194.780 |
| Word | 146 → 162 | 11,0% | 2 → 4 | 79.041 → 87.949 |
| OCR | 170 → 148 | -12,9% | 2 → 2 | 73.616 → 72.813 |
| Convertitore | 131 → 127 | -3,1% | 4 → 4 | 90.709 → 90.775 |
| Primo JSON → XLSX | 179 → 183 | 2,2% | 1 → 1 | 951.904 → 951.904 |
| Riapertura convertitore | 103 → 114 | 10,7% | 0 → 0 | 0 → 0 |
| Seconda esportazione | 155 → 160 | 3,2% | 0 → 0 | 0 → 0 |
| Home in cache con latenza | 96 → 104 | 8,3% | 0 → 0 | 0 → 0 |
| Convertitore in cache con latenza | 109 → 115 | 5,5% | 0 → 0 | 0 → 0 |
| Esportazione con latenza | 117 → 101 | -13,7% | 0 → 0 | 0 → 0 |
| Completamento pacchetto dopo le visite | 383 → 388 | 1,3% | 62 → 61 | 11.244.108 → 10.842.877 |
| Home offline | 121 → 89 | -26,4% | 0 → 0 | 0 → 0 |
| Merge offline | 153 → 156 | 2,0% | 0 → 0 | 0 → 0 |
| Convertitore offline | 113 → 106 | -6,2% | 0 → 0 | 0 → 0 |
| Esportazione offline | 129 → 102 | -20,9% | 0 → 0 | 0 → 0 |

Apertura più prima conversione, sommando per prova, 308 → 312 ms. Home a freddo tra 384 e 634 ms nella 3C e tra 362 e 692 ms nella candidata. Una coppia separata con 150 ms di ritardo per risposta fin dalla prima visita ha dato Home 839 → 982 ms, controllo worker 3657 → 3773 ms e apertura più conversione 971 → 959 ms. Nessuna limitazione di banda. Tre profili non stabiliscono significatività statistica. Word richiede due risposte aggiuntive rispetto a 3C. Con latenza fin dal primo accesso la Home è risultata più lenta di 143 ms in questa singola coppia. Una serie preliminare prima della correzione di global.js aveva anche invertito il segno del confronto Home locale (343 e 442 ms). Evitare conclusioni su accelerazioni stabili. La Home richiede gli stessi accessi e circa 1% in più di byte. L’avvio di uno strumento non misura la lavorazione del file.

### Core Web Vitals in laboratorio

Home in Edge desktop locale con profilo nuovo per ciascuna visita. Tre prove per larghezza. Attivazione del tema su desktop o ricerca touch nel viewport stretto, digitazione di pdf e chiusura. PerformanceObserver per largest-contentful-paint, finestre CLS escludendo interazioni recenti e Event Timing raggruppato per interactionId con soglia di osservazione 16 ms. Il massimo per breve sessione è un indicatore sintetico della latenza, **non un INP sul campo**.

| Viewport | LCP ms | CLS | Massimi interazione ms |
|---|---:|---:|---:|
| 1366 × 844 | 572 / 180 / 156 | 0,0000 / 0,0038 / 0,0000 | 40 / 40 / 56 |
| 390 × 844 | 208 / 188 / 188 | 0,0000 / 0,0000 / 0,0000 | 40 / 32 / 40 |

I riferimenti di buona esperienza sono LCP ≤ 2.500 ms, INP ≤ 200 ms e CLS ≤ 0,1 al 75° percentile delle visite reali per classe di dispositivo, secondo [Web Vitals](https://web.dev/articles/vitals). Nessun dato CrUX, Search Console o RUM acquisito. Nessun giudizio di superamento sul campo, nessun servizio di tracciamento aggiunto.

## Aggiornamento e disponibilità offline

Prova con Edge e due versioni sullo stesso server di loopback. Il worker e le pagine iniziali provengono dall'archivio Git di `424c7dd`. Dopo l'attivazione della v36 sono stati inseriti dati sintetici nelle quattro chiavi effettive di localStorage e la pagina è stata ricaricata. Passaggio alla candidata con registration.update(), verifica dello stato installed in attesa, chiusura del client precedente, attivazione, controllo delle chiavi e riapertura offline.

- v36 con 115 richieste in cache. v43 con 112 chiavi, tre varianti di URL con parametro tool consolidate. **Zero risorse iniziali mancanti** considerando le chiavi canoniche. Le due cache convivono fino all'attivazione. La vecchia viene poi rimossa. Una prima misurazione prematura aveva letto la cache mentre il worker era ancora installing. Il test definitivo attende esplicitamente lo stato e verifica ogni percorso.
- Preferito Merge PDF e recente Format JSON presenti nella UI. Tema scuro applicato. Confronto esatto dei valori per xavert-favs-v1, xavert-recent-v1, xavert-home-theme-v1 e xavert-color-toolkit-palettes. Per la palette è verificata la persistenza del valore. Nessuna promessa di recupero per input, sessioni o dati eliminati dal sistema operativo.
- Home e Merge PDF riaperti offline. La suite PWA separata verifica tutte le categorie dopo preparazione, Excel, Word, interruzione e nuovo tentativo. I test Node simulano anche quota esaurita, MIME errato e aggiornamento fallito. Non è stato esaurito lo spazio di un dispositivo reale.
- La preparazione è ancora richiesta per l'intero pacchetto facoltativo. Modelli IA, lingue OCR supplementari e alcune risorse PDF richiedono disponibilità specifica. Il caching della shell non garantisce il primo uso di tutti gli strumenti. Resta necessario spazio per due versioni durante la migrazione.

## Sicurezza e privacy

- [Inventario](DEPENDENCIES.json) rigenerato e verificato, 29 componenti, 298 file vendor e 95 file applicativi con SHA-256. Nessuna dipendenza aggiornata in questa fase. Il checksum rileva variazioni rispetto al riferimento locale. Non prova da solo l'autenticità del produttore.
- Richiesta al servizio advisories/bulk del registro npm con i soli 27 nomi e versioni pubbliche applicabili. Risposta HTTP 200 senza segnalazioni per le versioni inviate. Esclusi pesi ORMBG e SheetJS fuori registro. SheetJS 0.20.3 è successivo agli intervalli dei due avvisi [CVE-2023-30533](https://github.com/advisories/GHSA-4r6h-8v6p-xvw6) e [CVE-2024-22363](https://github.com/advisories/GHSA-5pgg-2g8v-p4x9). Restano fuori dalla copertura completa le copie transitive incorporate, i codec compilati e i problemi non segnalati.
- Verificati hash CSP, script locali, restrizioni per oggetti, form, embedding e worker, referrer e permessi in vercel.json. Restano wasm-unsafe-eval per WASM e stili inline. Le sole connessioni HTTPS esterne consentite da connect-src sono limitate al percorso jsDelivr dei dati OCR. I pacchetti linguistici dinamici non hanno checksum applicativo fissato e la richiesta esterna rivela almeno metadati di rete e lingua. Nessun caricamento di documenti o foto osservato nei flussi provati.
- I due audit locali del sito usano eccezioni riservate alla fixture per iframe e osservatore. La prova IA usa la CSP di produzione senza quelle eccezioni, con input sintetici e controllo CDP delle richieste. Il controllo delle credenziali non ha trovato corrispondenze ad alta confidenza nei file testuali del checkout. Non copre la cronologia completa, segreti del provider, file binari o permessi fisici.

## Licenze e diritti da verificare

Ricognizione dell'intero inventario distribuito e dei testi disponibili. Le versioni, fonti e impronte per singolo file sono in [DEPENDENCIES.json](DEPENDENCIES.json). Controllati anche i metadati npm per entrambe le varianti ESRGAN, heic-to, wrapper italiano, core OCR e ONNX. Nessuna autorizzazione legale è dedotta dalle sole etichette del registro.

| Famiglia | Risorse e obblighi operativi |
|---|---|
| MIT | js-beautify, js-yaml, jsPDF, Marked, sql-formatter, SVGO, Upscaler, pdf-lib, JsBarcode, QRCode, Underscore e onnxruntime-web. Conservare testi e titolari anche nei bundle |
| BSD-2-Clause | Terser e Mammoth. Conservare condizioni e avvisi. Mammoth è adattato dal progetto, con procedura di ricostruzione documentata in 3D |
| [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0) | Transformers.js, TensorFlow.js, jsQR, Tesseract.js e core, dati italiani, SheetJS, PDF.js. Conservare licenza, attribuzioni e NOTICE applicabili e indicare le modifiche. I dati OCR italiani sono distinti dal wrapper MIT, con riferimenti in tesseract.js@7.0.0/SOURCE.txt |
| MPL e doppie licenze | ExifReader 4.44.0, rendere reperibile il sorgente corrispondente secondo la [guida MPL](https://www.mozilla.org/en-US/MPL/2.0/FAQ/). DOMPurify offre MPL o Apache. JSZip offre MIT o GPL. Documentare la scelta e mantenere gli avvisi |
| Risorse incluse in PDF.js | CMap Adobe, ICC CC0, Foxit/PDFium BSD, Liberation OFL, jbig2 BSD e wrapper Apache, openjpeg BSD e wrapper Apache, qcms MIT e wrapper Apache, QuickJS MIT. Verificare che gli avvisi dei sottopercorsi accompagnino il deploy |
| Dati e grafica | ANPR adattato con attribuzione [alla fonte](https://github.com/italia/anpr) e indicazione CC BY 4.0. Icone, logo, SVG, screenshot, testi, stili e codice proprietario sono esterni al censimento npm. Confermare i diritti interni sul materiale editoriale e sulle immagini prima della pubblicazione |

### Risorse con diritti insufficientemente dimostrati

1. **HEIC e HEVC**. [heic-to 1.6.7](https://github.com/hoppergee/heic-to) in versione CSP contiene WASM. Registro LGPL-3.0, testo locale v3 o successiva. Sono presenti COPYING e LICENSE e collegamento al pacchetto sorgente. I riferimenti a libheif 1.23.6 e 1.23.7 non bastano a provare la build precisa. Richiedere elenco e licenze dei codec compilati, sorgenti corrispondenti, istruzioni di ricompilazione, sostituzione o ricollegamento e diritti di debug secondo [LGPL §4](https://spdx.org/licenses/LGPL-3.0.html). Verificare separatamente i brevetti HEVC per territorio, uso e distribuzione.
2. **ESRGAN Slim e Medium**. [Slim](https://registry.npmjs.org/@upscalerjs/esrgan-slim/1.0.0) e [Medium](https://registry.npmjs.org/@upscalerjs/esrgan-medium/1.0.0) 1.0.0 dichiarano MIT e includono testi locali. Conservare per 2×, 3× e 4× prova della provenienza dei pesi, autorizzazione a redistribuire i binari e condizioni di modelli e dati di origine.
3. **ORMBG q8**. La [scheda ONNX](https://huggingface.co/onnx-community/ormbg-ONNX) dichiara Apache-2.0. Versione 034e2d884afbab897e10e78fc5bb566b29533fd6, peso da 44.315.205 byte. Confermare diritti del modello di partenza e della variante quantizzata, attribuzioni, NOTICE e disponibilità del testo Apache per gli utenti. La licenza del runtime non determina quella dei pesi.

## Dimensioni e Vercel

- Alla base 3F, 977 file tracciati per 129.223.507 byte di blob. La candidata comprende 980 file per circa 129,27 MB. Directory .git circa 165 MB alla misurazione. Gli screenshot di sviluppo da soli pesano circa 23 MB. Evitare di distribuire la radice indiscriminatamente.
- Stima statica finale **521 file e 105.611.355 byte** a fine riga Git, inclusi assets, tools, categorie, ai, work, pagine radice, manifest, icone, robots, sitemap, worker e vercel.json. Di questi 99.190.557 byte in vendor. File maggiore ORMBG da 44.315.205 byte. La stima include la configurazione ed esclude documentazione, test, screenshot di sviluppo, portable, script e benchmark. Non misura un upload o una build reale.
- I [limiti Vercel](https://vercel.com/docs/limits) indicano per CLI Hobby 100 MB di sorgenti e 15.000 file. La stima supera perfino 100 MiB. Il limite CLI non dimostra l'esito di un'integrazione Git. Nessun accesso al piano, al metodo effettivo o all'output di build. Nessun acquisto proposto. Prima del via libera verificare il flusso esistente su piano disponibile e il perimetro di pubblicazione. Non rimuovere licenze, dataset necessari o motori per rientrare nella soglia.
- /sw.js mantiene no-cache, max-age=0, must-revalidate. Conservare la gestione delle risorse statiche per versione. Non impostare immutable su URL applicativi stabili. L'inventario dei file da distribuire va controllato anche per evitare che report tecnici, script e fixture diventino pubblici.

## Regressioni e riproduzione

- Node 24 su Windows, `node --test` con 81 test superati su 81. Controlli `node scripts/platform.cjs`, `node scripts/actions.cjs --check`, `node scripts/dependencies.cjs` e `git diff --check`. `node scripts/bench-merge.cjs` ha riaperto e validato 18 risultati da coppie di PDF sintetici delle tre taglie 10, 50 e 100 MiB. La prova in parallelo con altre suite serve qui solo a verificare l'integrità, senza confronto di tempi o RAM.
- `node tests/site-audit.cjs` locale e con --cdn. 96 pagine, 98 azioni, 2.730 collegamenti ciascuno. L'anomalia sull'header è emersa nella prima variante CDN. Entrambe le varianti sono state ripetute dopo la correzione.
- `node tests/compose-browser.cjs` base, --compare, --editor, --productivity, --id, --navigation, --data e --resources. `node scripts/screenshots.cjs --check` con --headers, --contact, --search, --international, --app, --navigation, --editor, --operations, --mobile, --footer, --landing e --storage. `node scripts/bench-pwa.cjs` con --verify e --security.
- `node tests/portable-browser.cjs` e `node tests/compatibility.cjs` su Edge 159.0.4402.78, Firefox 162.0.1 e WebKit 27.2 per le prove mirate. Il demo usa solo Edge. Varianti aggiuntive `chromium,webkit --mobile`, `chromium,firefox,webkit --ocr` e `chromium --axe --full --details`. L'ambiente QA esterno è descritto in [3E](FASE-3E-COMPATIBILITA.md). Pagine servite localmente. Nessuna prova fisica su iOS o Android.
- Per riprodurre la transizione estrarre una copia Git di `424c7dd` in una cartella temporanea vuota, senza cambiare branch. Dalla radice corrente eseguire `node tests/release-browser.cjs upgrade <cartella-v36>`, `node tests/release-browser.cjs review` e `node tests/release-browser.cjs vitals`. Il server è limitato a loopback. La modalità review richiede anche axe-core. Per un confronto prestazionale chiudere altri processi intensivi.

## Checklist fisica iPhone

Usare un'origine di prova autorizzata, stabile tra le due versioni. Non disinstallare l'app né eliminare i dati durante la prova di aggiornamento. Annotare modello, versione iOS, spazio libero ed esito per Safari e app Home.

- [ ] In v36 salvare un preferito, aprire uno strumento, scegliere il tema scuro, salvare una palette e aggiungere alla schermata Home.
- [ ] Passare alla candidata sulla stessa origine, attendere online, chiudere tutte le schede e l'app e riaprire. Verificare tema, preferito, recente e palette. Verificare v43 con Web Inspector se disponibile.
- [ ] Preparare gli strumenti offline, interrompere la rete e riprovare. Dopo conferma attivare modalità aereo e riaprire Home, ricerca, categorie, Merge e una conversione CSV.
- [ ] Importare due PDF sintetici e una foto HEIC di prova. Ruotare, esportare, riaprire da File e controllare orientamento, pagine e testo. Interrompere un'operazione e verificare che il risultato precedente non sia esportabile.
- [ ] Con VoiceOver e testo ingrandito provare caricamento immagine/JSON, ricerca, chiusura dialogo, zoom PDF e Contact. Controllare focus, tastiera, rotazione, pulsanti e area sicura in entrambi i temi.
- [ ] Passare in background durante un lavoro, tornare, verificare ripresa o messaggio chiaro. Segnalare ricaricamenti inattesi, perdita di stato e operazioni impossibili.

## Pubblicazione futura e rollback

1. **Prima del via libera** chiudere i tre blocchi, conservare evidenze, rifare inventario e test se cambia un asset. Registrare ID e URL dell'ultimo deployment funzionante, commit, versione worker, configurazione e modalità di rollback disponibili. Separare documentazione interna e test dal pacchetto pubblico.
2. **Solo con autorizzazione distinta**, provare l'esatto artefatto in anteprima. Confrontare header, CSP, MIME WASM, redirect, canonical, sitemap e checksum, poi validare l'aggiornamento sullo stesso origin di prova. Preview e dominio produttivo hanno storage distinti.
3. **Promozione futura** dello stesso artefatto dopo approvazione, senza modifiche manuali agli asset. Verificare subito HOME, URL storici, controllo worker, preferiti, offline, export e flussi IA. Raccogliere solo riscontri consentiti e privi di contenuti utente.
4. **Stop immediato** per perdita dati, esportazioni corrotte, richieste esterne inattese, blocco di startup o mancata migrazione. Sospendere la promozione. Se già pubblicato e autorizzato, ripristinare il deployment noto tramite [rollback Vercel](https://vercel.com/docs/deployments/instant-rollback) o procedura equivalente disponibile. Valutare i rischi delle correzioni di sicurezza perse tornando a v36.
5. Il rollback del server non revoca worker già installati. Verificare /sw.js e il controllo dopo riconnessione e chiusura dei client. Se necessario preparare un rilascio correttivo con codice validato e nome cache mai usato, mantenere chiavi localStorage, migrare solo URL compatibili, verificare su profili v36 e v43 e ripetere il ciclo offline. Non cancellare indiscriminatamente cache o preferenze. I dispositivi offline riceveranno la correzione solo tornando online.

Nessun push, merge, acquisto, modifica di altri progetti o pubblicazione eseguita.
