# XAVERT · Fase 3D · Sicurezza, privacy e dipendenze

Base `7c54523`, branch `quality/xavert-phase3`, cache PWA v40.
Verifiche locali del 27 dicembre 2026. Non sono stati pubblicati file né
effettuati test sul sito in produzione.

## Riscontri

| Componente | Evidenza | Intervento |
|---|---|---|
| Word, JSZip incorporato | 3.7.1, avviso [GHSA-36fh-84j7-cv5h](https://github.com/advisories/GHSA-36fh-84j7-cv5h) sui percorsi ZIP | Rimossa la copia incorporata. Word condivide JSZip 3.10.2 con gli altri strumenti. La copia autonoma 3.10.1 era già oltre la versione corretta 3.8.0. |
| Word, Underscore incorporato | 1.13.1, ricorsione non limitata in alcune funzioni, [GHSA-qpx9-hpmf-5gmw](https://github.com/advisories/GHSA-qpx9-hpmf-5gmw) | Rimossa la copia e caricato il modulo ufficiale 1.13.9 solo con Word. |
| HEIC | heic-to 1.5.2 usava libheif 1.22.2, interessato da [GHSA-jvmp-j3cw-84mh](https://github.com/strukturag/libheif/security/advisories/GHSA-jvmp-j3cw-84mh) sul consumo di memoria | heic-to 1.6.7 locale, distribuzione CSP. La [tabella del progetto](https://github.com/hoppergee/heic-to) indica libheif 1.23.7, il riepilogo del README indica 1.23.6. Entrambe successive alla correzione in 1.23.0. |
| DOMPurify | Disponibile una patch di sicurezza e robustezza per il sanitizzatore | Da 3.5.1 a [3.5.2](https://github.com/cure53/DOMPurify/releases/tag/3.5.2) per Markdown e SVG. Non è stato dimostrato un bypass nell'applicazione. |
| Generatore Open Graph | L'anteprima avviava una richiesta all'indirizzo immagine inserito. La prova CSP ha rilevato la richiesta con l'esempio predefinito. | Nessun recupero automatico dell'URL. I metadati preservano l'indirizzo. Si può scegliere un'immagine locale per l'anteprima. |
| Intestazioni | La configurazione Vercel non definiva una CSP. Le precedenti regole di prova non erano applicate dal sito. | CSP applicativa, referrer solo sulla stessa origine, prefetch DNS disattivato, ulteriori limiti sui permessi. |

Le versioni vulnerabili sono confermate dai file o dalla documentazione dei
distributori. Gli avvisi non dimostrano che un attacco sia riuscito su XAVERT.
Non sono state usate informazioni personali per i test.

## Dipendenze e integrità

[DEPENDENCIES.json](DEPENDENCIES.json) elenca 29 componenti distribuiti,
298 file di terzi inclusi avvisi e licenze, 95 file applicativi, worker
anche generati da Blob, font PDF, CMap, profili colore, modelli e moduli WASM.
I font delle interfacce usano le famiglie del sistema. Le impronte SHA-256
dei 393 file locali corrispondono ai contenuti preparati per Git. Il codice
applicativo viene normalizzato in LF. Gli artefatti vendor conservano i byte
originali, salvo il lettore Word adattato e identificato come tale.

Sono stati consultati i metadati e i pacchetti del [registro npm](https://registry.npmjs.org/),
le segnalazioni npm e [OSV](https://osv.dev/), le licenze incluse e gli avvisi
dei progetti. Per i tarball si è verificato il digest di distribuzione del
registro prima di confrontare i file. Il registro e il relativo digest
appartengono allo stesso canale di fiducia. Non è un'attestazione indipendente
della build. Le verifiche non coprono necessariamente ogni libreria transitiva
minificata o ogni codec incorporato in WASM.

- Il vecchio Mammoth non coincideva con il bundle npm 1.13.1. La sua versione
  esatta non è stata attribuita. Anche il bundle ufficiale 1.13.1 conteneva
  le due copie obsolete. [prepare-mammoth.cjs](scripts/prepare-mammoth.cjs)
  verifica il digest dell'originale e modifica moduli identificati del bundle.
  Sostituisce anche il parser XML incorporato con quello del browser, con
  rifiuto di DTD, entità dichiarate e XML non valido. La distribuzione
  risultante richiede il caricatore locale. Per riprodurla eseguire
  `node scripts/prepare-mammoth.cjs <file-ufficiale>` sul file
  `mammoth.browser.min.js` estratto dal pacchetto npm 1.13.1.
- I due risultati OSV per SheetJS sono stati verificati manualmente.
  [CVE-2023-30533](https://github.com/advisories/GHSA-4r6h-8v6p-xvw6)
  riguarda versioni precedenti alla 0.19.3 e
  [CVE-2024-22363](https://github.com/advisories/GHSA-5pgg-2g8v-p4x9)
  precedenti alla 0.20.2. XAVERT usa la 0.20.3 distribuita da SheetJS.
  Il checksum rispetta il record esistente. Il nuovo confronto diretto con
  il CDN SheetJS è rimasto impedito da HTTP 403.
- QRCode 1.5.1 e js-beautify sono stati confrontati con le rispettive
  distribuzioni jsDelivr e cdnjs. QRCode 1.5.4 non presenta lo stesso
  bundle browser nel tarball npm. Sono stati mantenuti PDF.js 6.2.108,
  jsPDF 4.2.1, js-yaml 4.3.3, Transformers.js 3.7.6 e gli altri componenti
  senza motivi verificati per cambiare API o motori in questa fase.
- I pesi ESRGAN Slim e Medium 2×, 3× e 4× provengono dai pacchetti 1.0.0.
  Il runtime ONNX corrisponde byte per byte ai file distribuiti con
  Transformers.js e alla sua dipendenza onnxruntime-web. Per
  [ORMBG q8](https://huggingface.co/onnx-community/ormbg-ONNX/tree/034e2d884afbab897e10e78fc5bb566b29533fd6)
  è stato verificato il digest LFS dei pesi di 44.315.205 byte.
- Le licenze restano distinte. HEIC è distribuito come modulo separato
  sostituibile, con testi LGPL e GPL e collegamento al pacchetto sorgente.
  Le licenze di tutte le dipendenze native e gli eventuali obblighi di
  redistribuzione dei codec meritano verifica prima della pubblicazione.
  L'inventario non costituisce un parere legale.

## Dati, rete e permessi

- I motori e i modelli IA, HEIC, i worker OCR, il core LSTM e l'italiano
  sono serviti dalla stessa origine. Per altre selezioni OCR il worker può
  richiedere pacchetti linguistici al percorso jsDelivr indicato nella CSP.
  Il fornitore può vedere IP e lingua richiesta. Questi file dinamici non
  hanno un checksum locale e possono richiedere la prima connessione.
- La CSP consente script locali, il solo script di riprova offline tramite
  hash e compilazione WASM. Niente wildcard, handler inline o eval JavaScript.
  Restano necessari gli stili inline, i worker Blob e la visualizzazione PDF
  in frame Blob. HSTS, nosniff e protezione dall'incorporamento restano attivi.
  Le intestazioni sono configurate in [vercel.json](vercel.json). Verificare
  il comportamento HTTP effettivo in occasione del rilascio autorizzato.
- La cache applicativa accetta risorse statiche, esclude input personali
  e non memorizza le esportazioni. Restano nel browser tema, preferiti,
  strumenti recenti, palette salvate e, quando applicabile, risorse OCR.
  Le azioni esplicite possono richiedere fotocamera per QR, clipboard o
  cartella di destinazione. Microfono, geolocalizzazione, pagamenti, USB
  e cattura schermo sono negati. Aggiornate la privacy generale e le
  descrizioni degli strumenti interessati.
- Word filtra il markup in un template inerte. Per DOCX, XLSX e ODS si
  verificano struttura ZIP, conflitti, percorsi, dati espansi e CRC prima
  del parser. I limiti sono 4.096 voci, 128 MiB espansi per fogli ordinari,
  80–280 MiB per Word secondo il dispositivo. Il confronto mantiene 500
  voci e 16 MiB. Gli archivi ZIP64 e i nomi incompatibili sono rifiutati.
  La verifica può aumentare il tempo di lettura. I vecchi XLS binari
  seguono il controllo di firma e il parser dedicato.
- Mantenuti controlli JSON, chiavi speciali, URL, formule CSV, limiti
  di file, annullamento e risultati obsoleti. La scansione euristica di
  credenziali sui file di lavoro non ha individuato segreti confermati.
  Due corrispondenze parziali nel WASM codificato di Tesseract erano
  sequenze interne al payload ufficiale. Nessuna scansione dell'intera
  cronologia Git o di configurazioni esterne.

## Verifiche e limiti

Sono passati 74 test Node su 74, i controlli delle pagine generate, le
suite browser Compose, editor, confronto, produttività, ID, navigazione,
dati e risorse, e i 12 gruppi di verifica responsive e offline.
Entrambe le varianti hanno superato la verifica di 96 pagine, 98 azioni
e 2.727 collegamenti. L'audit usa la CSP applicativa con due sole eccezioni riservate al test,
il frame locale di prova e l'hash del suo osservatore. La variante locale
rimuove anche l'origine OCR esterna.

`node scripts/bench-pwa.cjs --security` usa la CSP senza eccezioni di test
e immagini sintetiche per elaborazioni reali di ingrandimento e rimozione
sfondo. Il controllo CDP rifiuta richieste HTTP di pagina esterne, metodi
diversi da GET e URL contenenti il nome sintetico. Entrambe le elaborazioni
sono riuscite. Nessun trasferimento involontario osservato nei flussi
provati. Non è una cattura di tutti i processi del browser né una garanzia
per qualunque combinazione di file e periferiche. Il decoder HEIC è stato
caricato e provato sul riconoscimento di dati non HEIC. Non è stata
verificata la conversione di una fotografia HEIC reale.

La directory vendor occupa circa 99,2 MB. Le risorse IA aggiuntive sono
caricate al bisogno. Il precache obbligatorio ha 43 risorse e circa 495 kB.
Il pacchetto offline facoltativo ne ha 79 per circa 12,26 MB. Una prova
di controllo ha misurato 680.220 byte iniziali e zero richieste al server
alla riapertura della Home. La cache può essere eliminata dal browser.
L'aggiornamento di una cache che include modelli richiede spazio temporaneo
e può comportare nuovi download.

Per la manutenzione usare `node scripts/dependencies.cjs`. Dopo una verifica
indipendente delle fonti, rigenerare con `--write`, controllare le differenze
e aggiornare la versione della cache. Gli spazi finali presenti nei file
originali ONNX e nelle licenze JsBarcode e QRCode sono conservati per
mantenere invariati gli artefatti verificati.
