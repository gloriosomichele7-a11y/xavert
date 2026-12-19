# XAVERT - Verifica della candidata al rilascio

## Productivity Tools | 19 dicembre 2026

**Esito locale positivo** sul branch `release/productivity-tools`, creato dal commit `67eb215` con working tree pulito. La candidata conserva Smart Spreadsheet Compare. Il catalogo conta 59 schede. Le 73 azioni di ricerca sono collegamenti interni agli strumenti.

| Commit | Funzione | Verifica principale |
| --- | --- | --- |
| `e0b83ad` | Image Redact & Annotate | Maschera opaca prima e dopo gli effetti, undo e redo, zoom, esportazione PNG, JPG e WebP, eliminazione del commento JPEG sintetico |
| `2c61736` | Bulk Rename | Anteprima, numerazione, sostituzioni letterali, estensioni, conflitti, conservazione dei byte |
| `fbb9d91` | ZIP Manager | Creazione, estrazione selettiva e completa, cartelle, annullamento, verifica CRC e limiti di espansione |

La cache PWA v12 include i collegamenti diretti e gli script dei nuovi strumenti. Il browser elabora i dati localmente. Non sono state aggiunte dipendenze esterne. I file e gli archivi di prova erano sintetici.

### Verifica cumulativa

Una singola esecuzione generale ha completato in sequenza i seguenti controlli.

| Comando | Esito |
| --- | --- |
| `node --test tests/*.test.cjs` | 31 superati, 0 falliti, 0 saltati |
| `node tests/compose-browser.cjs --productivity` | Superato, inclusi controlli su pixel e metadati, percorsi ostili, tema scuro, layout mobile e ZIP offline |
| `node tests/compose-browser.cjs --compare` | Superato, inclusi editor e formule senza risultati memorizzati |
| `node tests/compose-browser.cjs` | Superato, inclusi i 18 pannelli PDF e le prove PWA |
| `node tests/site-audit.cjs` | 67 pagine, 73 azioni, 1.772 collegamenti e 51 download rilevati |

L'audit non ha segnalato errori JavaScript, collegamenti interrotti, risorse mancanti, problemi SEO, di ricerca o di collegamento diretto. Nessuna anomalia nei controlli automatici su etichette, contrasto scuro e larghezze da 320 a 1.366 px. Nel test Node, il confronto di 25.000 coppie ha richiesto 276 ms e il percorso CSV da 10.000 righe ha richiesto 487 ms. Sono misure locali su dati sintetici.

### Limiti e rischi residui

- Edge Chromium headless su Windows, con viewport mobile simulata. Nessuna prova fisica su iOS o Android e nessuna certificazione WCAG. Scrittura su cartella verificata con un selettore simulato.
- Solo la maschera nera sostituisce i pixel sensibili nell'area selezionata. Controllare margini e anteprima. Le altre operazioni di Image Toolkit ripartono dalla sorgente. Per continuare a lavorare sulla copia oscurata occorre esportarla e riaprirla.
- File Toolkit limita il lavoro a 500 voci, 64 MiB espansi, 65 MiB di archivio in ingresso e 60 secondi per operazione nel worker. Crea ZIP senza compressione ed estrae STORE e DEFLATE. ZIP64, cifratura, percorsi non validi, collegamenti simbolici e archivi multivolume vengono esclusi. La verifica CRC riguarda le voci selezionate e non certifica la provenienza dei file.
- Il salvataggio della struttura richiede il selettore di cartelle del browser. Altrimenti sono disponibili download individuali. Una scrittura su disco interrotta potrebbe lasciare file parziali.
- La [guida operativa](README.md#productivity-tools) descrive i limiti ulteriori e le funzioni che dipendono dal browser.

Nessun push, merge, intervento sulle protezioni GitHub o pubblicazione.

---

## Verifica precedente alla candidata Productivity Tools

Il catalogo rimane a 58 schede. PDF Workspace conserva il noindex. Il collegamento dal PDF Toolkit distingue il lavoro su un documento con cronologia dalle singole operazioni specializzate. Cambiando pagina occorre selezionare di nuovo il documento. Nessun file viene trasferito automaticamente.

## Distribuzioni e rete

Le cartelle versionate in assets/js/vendor contengono i bundle originali, LICENSE.txt e record SOURCE.txt con URL, identificatore di licenza e SHA-256 dei byte scaricati. Gli hash rilevano modifiche successive. Non sono firme del produttore. Markdown Editor e SVG Toolkit condividono DOMPurify 3.5.1. PDF Toolkit, Image Toolkit e QR Generator condividono jsPDF 4.2.1. Il convertitore YAML usa js-yaml 4.3.3 e il worker JavaScript usa Terser 5.51.4. Per SheetJS CE 0.20.3, xlsx-SOURCE.txt e LICENSE-xlsx.txt documentano il bundle confrontato con il CDN ufficiale. Per ExifReader 4.44.0, distribuito senza modifiche, il [sorgente della versione MPL 2.0](https://registry.npmjs.org/exifreader/-/exifreader-4.44.0.tgz) è disponibile nel pacchetto upstream.

Il runtime HEIC heic-to 1.5.2 resta su jsDelivr. Prima di distribuirne una copia occorre verificare le condizioni LGPL-3.0 per il bundle con codec e sorgenti corrispondenti. Sono esterni anche i dati e i worker OCR, risorse ONNX, modelli Hugging Face e pesi ESRGAN. I sei script di configurazione ESRGAN usano i file UMD pubblicati per x2, x3 e x4. Il vecchio percorso 2x.min.js restituiva 404. La cache PWA non precarica tutti i bundle.

## Dati

CSV Viewer, Spreadsheet, Data Converter e Password Toolkit proteggono i campi potenzialmente interpretabili come formule con un apostrofo iniziale. I decimali con segno restano invariati. Gli UUID generati iniziano con una cifra esadecimale. [OWASP CSV Injection](https://owasp.org/www-community/attacks/CSV_Injection) descrive i limiti di interoperabilità di questi accorgimenti. Scegliere il separatore corretto e importare come testo i dati non fidati. Un successivo salvataggio in un foglio elettronico può rimuovere le protezioni.

Usare TXT per le password esatte. La copia negli appunti del CSV Viewer conserva i valori originali. Spreadsheet importa il CSV come testo. Le formule XLSX restano nei fogli originali, mentre per CSV si usano i valori memorizzati, anche se obsoleti, oppure campi vuoti se assenti. Non si eseguono ricalcoli.

## Verifiche ripetibili

- node --test controlla catalogo, categorie, Agenda, PWA, geometria PDF, esportazioni CSV e integrità delle nuove distribuzioni.
- node tests/site-audit.cjs blocca le origini esterne. Con --cdn consente anche gli host CDN per gli script. Entrambi usano dati sintetici e una CSP di prova. I controlli includono cambio tema, testi ispezionabili su sfondi uniformi, layout da 320 a 1366 px, 69 azioni, caricamento dei runtime AI e analisi di Blob prodotti dal browser prima della scrittura su disco.
- node tests/compose-browser.cjs verifica i 18 pannelli PDF, gli archivi ZIP, la composizione e l'esportazione offline.

Il controllo di contrasto automatico esclude gradienti e immagini e non certifica WCAG. Restano da provare lettori di schermo, dispositivi reali, i modelli completi, OCR su scansioni e gli header effettivi dell'hosting. Nessuna pubblicazione fa parte delle prove.

## Esito locale del 19 dicembre 2026

Superati 17 test Node e la suite Edge PDF. Entrambi i profili Edge hanno completato 66 pagine, 69 azioni e 1.733 riferimenti. In ciascun profilo si contano 51 richieste di download, di cui 14 con controlli sul contenuto dei Blob. Le prove PDF dedicate sono aggiuntive. I test su PNG, JSON e XLSX verificano decodifica o struttura. I test CSV controllano anche valori campione e il PDF Workspace viene riaperto per controllare pagina e rotazione.
