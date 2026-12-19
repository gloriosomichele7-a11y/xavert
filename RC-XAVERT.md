# XAVERT - Verifica della candidata al rilascio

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
