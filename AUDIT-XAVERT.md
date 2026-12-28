# XAVERT · Audit tecnico, funzionale e di usabilità

19 dicembre 2026 · Branch locale `quality/xavert-audit` · Base `d6364c5`

> Questa sezione documenta la situazione prima del consolidamento. Per lo stato successivo consultare [la verifica della candidata al rilascio](RC-XAVERT.md).

## Sintesi per chi decide il rilascio

Il catalogo presenta 58 strumenti. PDF Workspace è una pagina aggiuntiva raggiungibile per URL, con `noindex`, priva di scheda e di correlati. Le 69 azioni dei selettori interni comprendono Compose PDF. Sommarle alle schede gonfierebbe il conteggio. Le prove hanno coperto tutte le 59 pagine strumento e 7 pagine di servizio o navigazione. La pagina di test `tests/compose.html` è esclusa dal conteggio e viene eseguita separatamente.

Ho corretto 16 gruppi di problemi. Le priorità prima di ampliare il catalogo sono rendere espliciti i requisiti di rete, completare i test su dispositivi reali e ridurre la sovrapposizione tra percorsi che portano allo stesso risultato. Nessuna nuova funzione di catalogo è stata aggiunta.

## Metodo e copertura

- Windows, Node.js ed Edge headless, server su loopback, profilo temporaneo, esempi integrati e file sintetici. Nessun dato di clienti, nessuna pubblicazione. Il runner serve le pagine in iframe con osservazione degli errori. I controlli riguardano il repository locale. Non verificano gli header effettivi dell'hosting o la disponibilità del sito pubblico.
- 66 pagine aperte a 1366, 768, 375 e 320 pixel CSS. Verificati titolo, lingua, viewport, presenza di un solo main e H1, ID duplicati, associazione delle etichette, asset locali e larghezza del documento. Ripetuto il controllo dell'ingombro dopo le azioni principali a 375 px. Nessuno sforamento della pagina rilevato nei casi verificati. Rimangono possibili troncamenti interni o sovrapposizioni visive.
- 1.592 riferimenti locali esaminati nel DOM, incluse ripetizioni, risorse e 261 schede correlate. Nessuna destinazione interna o ancora mancante rilevata. Il controllo riguarda gli URL generati nei percorsi visitati. Non certifica tutti i link esterni.
- 58 ricerche per titolo e 69 per nome azione, filtri per categoria, espansione, tastiera e apertura dei 69 URL con parametro `tool`. Verificata la selezione del modo corretto. Operazioni aggiuntive per le 10 modalità immagini, 9 testo e 4 URL. Le altre modalità hanno profondità di prova variabile.
- Nel giro principale su tutto il sito sono stati azionati 54 comandi principali e 43 pulsanti di esempio. Con CDN abilitate il runner ha intercettato 51 richieste di download da 50 pagine. Con le CDN bloccate ne ha intercettate 47 da 46 pagine. Sono esclusi da questi totali i test aggiuntivi per modalità e la suite PDF. Il runner osserva nome e dimensione del Blob o lunghezza dell'URL, senza salvare i file sul disco. Una richiesta di download non prova la correttezza semantica del contenuto.
- Test PDF separati per tutti i 18 pannelli. Verificati anche dati dei PDF e ZIP generati, pagine ruotate, CropBox, testo vettoriale, errori, cambio strumento, worker, memoria, annullamento, tema e funzionamento offline dopo l'attivazione della PWA. L'OCR è stato provato in modalità testo incorporato. Il trascinamento touch è simulato.
- Due profili di rete. Il primo blocca le origini esterne. Il secondo permette librerie da jsDelivr e cdnjs per i test con dati sintetici. I vincoli CSP del runner non sono una modifica agli header di produzione. Le 14 richieste HEAD agli URL statici CDN individuati hanno restituito HTTP 200. Questo controllo puntuale non include gli URL generati dinamicamente per tutti i modelli.
- Controlli statici sui file HTML, riferimenti CSS, risorse e manifest. Verifica sintattica Node di 75 file JS/CJS applicativi e di test, service worker incluso. Non è stata eseguita una validazione W3C completa delle grammatiche HTML e CSS.

## Registro dei 16 interventi

| ID | Problema e intervento | Riscontro |
|---|---|---|
| 01 | Il bundle UMD di js-beautify non pubblicava la funzione nel worker. Durante l'importazione il worker ora espone un oggetto exports temporaneo e lo rimuove subito. | Formattazione e minificazione del campione, download JS con CDN attive. |
| 02 | Il filtro delle ricerche generiche scartava anche i titoli esatti Image to PDF e Images to PDF. La corrispondenza esatta precede il filtro. | Entrambe le destinazioni trovate, tutte le 127 ricerche per titolo superate. |
| 03 | A ogni tasto la ricerca ricostruiva l'indice interrogando ripetutamente il DOM. L'indice viene preparato all'avvio e aggiornato al cambio lingua. | Ricerca, filtri e apertura delle azioni. |
| 04 | Stato della combobox sul contenitore e gestione fragile di Escape. Ruolo e stato ora seguono l'input che riceve il focus. | Freccia giù, selezione di Compose ed Escape. |
| 05 | Smart Start identificava solo righe CSV a due colonne. Ora confronta il numero di campi delle prime due righe. | CSV semplice a tre colonne. È una classificazione euristica, con limiti per separatori diversi e campi fra virgolette. |
| 06 | Estensioni come constructor potevano selezionare un metodo ereditato invece di una lista di strumenti. | File di prova indirizzato al controllo hash. |
| 07 | L'accesso a localStorage nei due hub poteva interrompere l'inizializzazione se bloccato. Lettura opzionale protetta. | Ispezione del codice e avvio dei due hub. |
| 08 | In Compose, Invio nei campi numerici poteva richiamare l'export prima dell'applicazione del valore. Ora conferma l'input e la scorciatoia globale rispetta la composizione IME. | Test di regressione su Invio e valori in mm. |
| 09 | La preview Markdown poteva incorporare media remoti. La preview usa una copia inerte e mostra il testo alternativo. Originale ed export mantengono i riferimenti. | Test con immagine collegata. L'apertura dell'HTML esportato può caricare risorse remote. |
| 10 | Agenda confrontava ripetutamente tutte le visite per ciascuna coppia di nomi e ricalcolava il modello a ogni filtro. Ora indicizza recapiti e indirizzi, limita le proposte e riusa il modello visualizzato. | Test su priorità, ordine, limiti e accessi duplicati. |
| 11 | Il ripristino Agenda accettava date impossibili, ore fuori intervallo e ID sorgente ripetuti. Validazione prima della sostituzione dello stato. | Sessione valida, 31 febbraio rifiutato, stato precedente conservato ed esportato. |
| 12 | Mancavano nomi accessibili nei campi dinamici di Markup, nel risultato AI Brief e nel file picker Agenda. Rimossa anche la sovrapposizione di due ruoli pulsante nella zona di importazione Agenda. | Controlli DOM. Il pulsante nativo rimane raggiungibile da tastiera. |
| 13 | Etichette HTML rivolte a div e canvas anziché a controlli etichettabili. Introdotti titoli e aria-labelledby in Markdown e firma PDF. | Associazione delle etichette e test firma. |
| 14 | La cache iniziale non includeva Smart Start, l'icona maskable e gli URL versionati di manifest e icone. Aggiornati elenco e versione della cache. | Confronto manifest, cache reale del browser e prova offline PDF. |
| 15 | Informativa privacy e messaggio di errore PDF indicavano una dipendenza CDN per il nucleo del Toolkit già ospitato localmente. Testi riallineati al caricamento reale. | Ispezione delle risorse e verifica di rete Compose. L'OCR opzionale resta distinto. |
| 16 | Mancavano i dati Open Graph delle due pagine informative. Aggiunti URL, titolo, tipo, descrizione e immagine. | Controllo dei metadati e corrispondenza con canonical. |

Ho inoltre reso esplicita la composizione PDF nelle descrizioni di home, Work, Toolkit e correlati, mantenendo stile e struttura delle schede.

### Misura prestazionale riproducibile

Un'esecuzione locale di `suggestAliases` con 3.000 visite sintetiche, 100 nomi, indirizzi e recapiti distinti ha richiesto circa 13,76 s prima e 0,093 s dopo, con zero proposte in entrambi i casi. La misura riguarda la sola funzione, su un singolo campione, senza profilazione della memoria. I test coprono anche casi positivi e l'ordine dei motivi. Per ripetere il campione dalla radice con Node recente:

```js
import { suggestAliases } from "./assets/js/agenda-core.js";
const rows = Array.from({length:3000}, (_,i) => ({
  patient:"Name "+(i%100), phone:String(100000+i), address:"Road "+i
}));
console.time("aliases");
console.log(suggestAliases(rows).length);
console.timeEnd("aliases");
```

## Navigazione, usabilità e SEO

La home ha sei categorie, ricerca e suggerimenti per file e testo. L'indice copre tutte le schede. Le 69 azioni si ripartiscono fra PDF (18), dati (14), immagini (10), testo (9), data e ora (6), colori (4), password (4) e URL (4). I correlati sono presenti in 57 pagine strumento. Agenda e PDF Workspace hanno interfacce dedicate. La home usa l'inglese, Agenda l'italiano. L'inglese è impostato esplicitamente nei due hub. I file i18n non costituiscono un selettore di lingua funzionante. La scheda inglese di Agenda dovrebbe anticipare che il flusso è italiano e specifico per un formato di agenda.

Il tema scuro è parziale. Home e pannello Compose lo supportano. Molti strumenti usano superfici chiare e le pagine informative conservano stili propri. Estendere il tema richiede prove di contrasto, stati di errore, focus, grafici e canvas. La carta di Compose deve restare bianca. Raccomando una modifica separata per evitare cambi globali non verificati.

Sitemap e canonical corrispondono a 62 pagine indicizzabili. Le quattro esclusioni sono 404, offline, Agenda beta e PDF Workspace. I parametri delle azioni puntano alla pagina canonica del Toolkit. Verificati riferimenti interni, robots.txt e sintassi JSON-LD dove presente. Resta da controllare il comportamento HTTP reale di redirect, 404 e canonical sull'hosting. Le pagine di test non vanno esposte nella distribuzione pubblica.

### Sovrapposizioni e funzioni difficili da trovare

| Gruppo | Distinzione utile e proposta |
|---|---|
| PDF Toolkit, PDF Workspace, Image Toolkit | Workspace conserva una sequenza di modifiche con annullamento. I due percorsi immagini verso PDF si distinguono per quantità. Compose serve per posizionamento libero e dimensioni fisiche. Decidere se mantenere Workspace sperimentale prima di indicizzarlo. |
| Data Converter, JSON Toolkit, XML Formatter e XML ↔ JSON | Conversione rapida, editing e validazione si sovrappongono. Indicare nei risultati il formato in entrata e l'output, mantenendo i link esistenti. |
| Spreadsheet Toolkit, CSV Viewer e Data Converter | Distinguere modifica di fogli, modifica CSV e conversione senza editing. Il supporto alle formule va esplicitato prima del download. |
| Text Toolkit, Case Converter, Word Counter, URL Toolkit e Base64 | Le singole pagine sono scorciatoie utili. Evitare di aggiungere altre copie. Indicare quando il Toolkit offre opzioni supplementari. |
| Hash Generator, File Hash Checker e Password Toolkit | Rendere evidenti in ricerca le differenze fra testo, file e confronto di un valore atteso. |
| Date & Time e Unix Timestamp, SQL Formatter e Minifier | Mantenere i percorsi specialistici finché i test di utilizzo non mostrino che uno è superfluo. |
| Meta Tag e Open Graph, Image Toolkit e EXIF Cleaner | Separare gli obiettivi generali dalla gestione dettagliata dei metadati. |
| OCR immagine e OCR PDF | Esplicitare formati, lingue e dimensione dei download necessari prima dell'esecuzione. |

## Rischi residui e priorità di manutenzione

1. **Prima del rilascio** — test manuali Safari/iOS, Android e Firefox per input, tastiera, copia, download, memoria, zoom e focus. Aggiungere prove con lettore di schermo. L'assenza di overflow non garantisce conformità WCAG.
2. **Dipendenze** — senza CDN, in questo Edge sono rimasti indisponibili formatter JS, sanificazione SVG, lettura EXIF e decodifica QR tramite jsQR. I messaggi di errore attesi sono visibili. SQL e Markdown hanno modalità locali ridotte. Verificare licenze, integrità, aggiornamenti e costo in byte prima di ospitare altre dipendenze. I modelli AI, HEIC e OCR possono richiedere ulteriori risorse.
3. **Privacy e sicurezza** — nessuna trasmissione di contenuto osservata nelle prove Compose. Altri strumenti caricano codice esterno. Le preferenze, i percorsi recenti o le palette possono rimanere nel browser. I dati dei session file Agenda e degli export vanno trattati come sensibili. Non confondere ritaglio e oscuramento sicuro. Valutare un avviso per CSV provenienti da fonti non fidate che i fogli elettronici possono leggere come formule. Evitare trasformazioni silenziose dei dati.
4. **Prestazioni** — gli asset JS/CSS locali direttamente referenziati pesano circa 106 KiB nella home, 832 KiB in Word, 1.017 KiB in Spreadsheet e 1.134 KiB nel PDF Toolkit prima dei moduli dinamici. Sono dimensioni su disco, non tempi di caricamento. Il worker PDF.js pesa circa 1.282 KiB. I limiti dei file in ingresso non garantiscono un limite assoluto dopo decompressione. Restano da misurare picchi di memoria e sessioni ripetute su dispositivi con poca RAM.
5. **PWA** — il funzionamento offline dipende dalla cache già popolata e dai moduli effettivamente richiesti. Il collaudo ha simulato la perdita di rete per l'esportazione da una pagina già caricata. Non certifica un primo avvio offline di ogni strumento.
6. **Limiti dell'audit** — nessun test manuale con fotocamera, nessuna elaborazione completa dei modelli di upscaling, rimozione sfondo o OCR scansioni, nessun archivio sanitario reale. Il test di Agenda usa sessioni JSON sintetiche. Non sono stati verificati ogni dialetto SQL, ogni formato, ogni pulsante secondario, tutte le combinazioni dei campi, la qualità di ogni conversione o la conformità legale delle informative. Nessuna analisi offensiva o certificazione della sicurezza delle librerie.

## Roadmap proposta

La domanda è un'ipotesi da validare. Non sono stati usati volumi di ricerca, analytics reali o stime inventate di traffico. I costi indicano manutenzione, dipendenze e necessità di servizi, escludendo il lavoro di sviluppo iniziale. Privilegiare file sintetici nei test e misurare il completamento del compito senza raccogliere contenuti.

| Priorità e proposta | Pubblico | Utilità | Domanda ipotizzata e prova | Differenziazione | Complessità | Gestione |
|---|---|---|---|---|---|---|
| P1 · Confronto di due fogli per chiave | Impiegati, studi, imprese | Alta | Alta, confrontare due listini con chi gestisce report mensili | Evidenzia aggiunte, rimozioni e celle variate. Il diff testuale non allinea per chiave | Media | Bassa, locale |
| P1 · Rinomina in blocco con anteprima e ZIP | Privati, segreterie, fotografi | Alta | Alta, prova su cartella di ricevute o foto | Regole, collisioni e mappa dei nomi reversibile | Bassa–media | Bassa, locale |
| P1 · Oscuramento e annotazioni su immagini | Privati, assistenza clienti, professionisti | Alta | Alta, prova di condivisione di una schermata | Copertura opaca definitiva, rimozione metadati e confronto finale | Media | Bassa, locale |
| P2 · Stampa unione da CSV e modello DOCX | Uffici, professionisti, aziende | Alta | Medio-alta, osservare generazione di lettere e attestati | Validazione campi e documenti multipli. Word Toolkit oggi estrae contenuti | Alta | Media, compatibilità formati |
| P2 · Controllo colonne e qualità dati | Imprese, analisti, sviluppatori | Alta | Medio-alta, verificare file prima di un import gestionale | Regole riutilizzabili, righe scartate, tipi e anomalie | Media | Bassa, locale |
| P2 · JSON Schema con errori per percorso | Sviluppatori, integratori | Alta | Media, provare payload di esempio e schemi versionati | Validazione strutturale e vincoli oltre la sintassi JSON | Media | Bassa–media, libreria e versioni |
| P3 · Calendari ICS da elenco | Privati, scuole, studi e team | Media | Media, prova di import di turni e scadenze | Fusi, ricorrenze e anteprima senza accesso al calendario | Media | Bassa, locale |
| P3 · Compressione ZIP ed estrazione selettiva | Privati e uffici | Media | Da confrontare con gli strumenti nativi del sistema | Anteprima, selezione e limiti di espansione espliciti | Media–alta | Media, memoria e archivi anomali |

Per la prima iterazione validare il confronto dei fogli e la rinomina con un piccolo gruppo per ruolo. Misurare tempo rispetto al metodo corrente, errori, completamento senza aiuto e frequenza di riutilizzo. Per l'oscuramento, verificare che il file esportato non conservi livelli o metadati con il contenuto coperto. Nessuna proposta è stata implementata.

## Riproduzione

Dalla radice del repository, con Node.js 24 ed Edge su Windows. La variabile CHROME permette di indicare un eseguibile Chromium compatibile.

```sh
node --test
node tests/site-audit.cjs
node tests/site-audit.cjs --cdn
node tests/compose-browser.cjs
git diff --check
```

La modalità predefinita blocca le origini esterne. L'opzione `--cdn` consente le due CDN elencate sopra. I risultati tecnici della suite sito sono scritti nella directory temporanea del sistema con i nomi `xavert-audit-result.json` e `xavert-audit-cdn.json`. Le pagine HTML dei test usano l'ambiente di collaudo locale e non richiedono un login.


## Appendice · Copertura per strumento

La colonna export riporta il formato osservato nel giro principale con CDN disponibili. “A video” indica un risultato o controllo dell'interfaccia. “Parziale” indica che il flusso principale di elaborazione non è stato completato. La selezione delle modalità aggiuntive non implica che ogni opzione interna sia stata provata.

| Pagina | Flusso esercitato | Export o esito |
|---|---|---|
| [Agenda & Assistiti](tools/agenda-assistiti.html) | Sessione sintetica valida e non valida, duplicati e suggerimenti | XLSX |
| [AI Task Brief](tools/ai-brief-builder.html) | Esempio, generazione istruzioni | TXT |
| [AI Response Reviewer](tools/ai-response-reviewer.html) | Esempio, revisione e piano di controllo | TXT |
| [Background Remover](tools/background-remover.html) | Caricamento PNG e stato pronto | Parziale, modello non eseguito |
| [Barcode Generator](tools/barcode-generator.html) | Esempio Code 128 | SVG |
| [Base64 Toolkit](tools/base64-toolkit.html) | Codifica campione | TXT |
| [Case Converter](tools/case-converter.html) | Conversione testo | TXT |
| [Color Palette Extractor](tools/color-palette-extractor.html) | Estrazione da PNG sintetico | TXT |
| [Color Toolkit](tools/color-toolkit.html) | Campione e comando principale | A video |
| [Cron](tools/cron-expression-generator.html) | Generazione con impostazioni iniziali | TXT |
| [CSS Minifier](tools/css-minifier.html) | Minificazione di esempio | CSS |
| [CSV Viewer & Editor](tools/csv-viewer-editor.html) | Esempio tabellare ed export | CSV |
| [Data Converter](tools/data-converter.html) | CSV sintetico a tre colonne verso Excel | XLSX |
| [Date & Time](tools/date-time-toolkit.html) | Differenza tra date | A video |
| [Diff Checker](tools/diff-checker.html) | Confronto di due testi | TXT |
| [ENV Generator](tools/env-generator.html) | Configurazione di esempio | .env |
| [Favicon Generator](tools/favicon-generator.html) | Generazione di esempio | PNG 16 × 16 |
| [File Hash Checker](tools/file-hash-checker.html) | Calcolo su file di testo sintetico | TXT |
| [Hash Generator](tools/hash-generator.html) | Calcolo predefinito sul campione | TXT |
| [HTACCESS](tools/htaccess-generator.html) | Regole di esempio | .htaccess |
| [HTML Entity](tools/html-entity-encoder-decoder.html) | Codifica | TXT |
| [HTML Minifier](tools/html-minifier.html) | Minificazione | HTML |
| [HTTP Header Analyzer](tools/http-header-analyzer.html) | Analisi di header precompilati | TXT |
| [EXIF Cleaner](tools/image-metadata-exif-cleaner.html) | Ispezione del PNG sintetico | JSON dei metadati |
| [Image OCR](tools/image-to-text-ocr.html) | Immagine campione | Parziale, riconoscimento non eseguito |
| [Image Toolkit](tools/image-toolkit.html) | Ridimensionamento. Provate anche le altre nove modalità, inclusa conversione in PDF | PNG e download per modalità |
| [Image Upscaler](tools/image-upscaler.html) | Immagine campione | Parziale, modello non eseguito |
| [JavaScript](tools/javascript-formatter-minifier.html) | Formattazione e minificazione nel worker | JS |
| [JSON Toolkit](tools/json-toolkit.html) | Formattazione ed errore su input malformato | JSON |
| [JWT Decoder](tools/jwt-decoder.html) | Token di esempio | JSON |
| [JWT Generator](tools/jwt-generator.html) | Dati di esempio | TXT |
| [Lorem Ipsum](tools/lorem-ipsum-generator.html) | Generazione paragrafi | TXT |
| [Markdown](tools/markdown-editor.html) | Anteprima, esempio e controllo dei media | MD |
| [Markup Generator](tools/markup-generator.html) | Campi sintetici e generazione schema | JSON-LD |
| [Meta Tag Generator](tools/meta-tag-generator.html) | Snippet di esempio | HTML |
| [Open Graph](tools/open-graph-generator.html) | Snippet social | HTML |
| [Password Toolkit](tools/password-toolkit.html) | Generazione di esempio | TXT intercettato in memoria |
| [PDF Toolkit](tools/pdf-toolkit.html) | Suite dedicata sui 18 pannelli, incluso [Compose PDF](tools/pdf-toolkit.html?tool=compose) | PDF, ZIP e risultati a video |
| [PDF Workspace](tools/pdf-workspace.html) | PDF sintetico, rotazione e salvataggio | PDF |
| [QR Scanner](tools/qr-code-scanner-reader.html) | Immagine QR prodotta dalla libreria locale, verifica testo decodificato | TXT |
| [QR Generator](tools/qr-generator.html) | Esempio URL | PNG |
| [Regex Tester](tools/regex-tester.html) | Esempio e risultati | TXT |
| [Robots Generator](tools/robots-generator.html) | Generazione regole | TXT |
| [Sitemap Generator](tools/sitemap-generator.html) | URL di esempio | XML |
| [Spreadsheet](tools/spreadsheet-toolkit.html) | Workbook campione e doppia esportazione | XLSX e CSV |
| [SQL Formatter](tools/sql-formatter.html) | Formattazione campione con e senza CDN | SQL |
| [SQL Minifier](tools/sql-minifier.html) | Compressione campione | SQL |
| [SVG Toolkit](tools/svg-toolkit.html) | Elaborazione esempio con libreria di sanificazione | SVG |
| [Text Toolkit](tools/text-toolkit.html) | Nove azioni, incluso controllo dello slug | A video |
| [Unit Converter](tools/unit-converter.html) | Conversione del valore 42 | A video |
| [Unix Timestamp](tools/unix-timestamp-converter.html) | Data e timestamp di esempio | TXT |
| [URL Toolkit](tools/url-toolkit.html) | Quattro modalità con esempi | TXT |
| [User-Agent Parser](tools/user-agent-parser.html) | Interpretazione stringa di esempio | TXT |
| [UUID](tools/uuid-generator.html) | Generazione versione 4 | TXT |
| [Word & Character Counter](tools/word-character-counter.html) | Analisi campione | A video |
| [Word Toolkit](tools/word-toolkit.html) | DOCX sintetico generato in memoria, controllo del testo estratto | TXT |
| [XML Formatter](tools/xml-formatter-validator.html) | Formattazione XML | XML |
| [XML ↔ JSON](tools/xml-json-converter.html) | Da XML a JSON | JSON |
| [YAML ↔ JSON](tools/yaml-json-converter.html) | Conversione campione | JSON |

Le altre sette pagine sono [home](index.html), [Work](work/index.html), [AI](ai/index.html), [privacy](privacy-policy.html), [termini](terms-of-use.html), [404](404.html) e [offline](offline.html).

Oltre alla suite ripetibile, un confronto locale fra la versione di `buildModel` del commit iniziale e quella modificata ha dato risultati identici per 30 insiemi sintetici con recapiti, nomi ripetuti e operatori differenti.
