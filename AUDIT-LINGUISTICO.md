# Audit linguistico XAVERT · 26 dicembre 2026

Il nome visibile è **Free up storage space**. La ricerca accetta anche **Storage Cleaner**. URL e canonical restano `https://xavert.com/tools/storage-cleaner.html`. La stima considera solo le copie identiche in eccesso. Lo strumento non cancella file. Preferiti e strumenti recenti leggono il nome dal catalogo tramite l’URL già salvato.

## Tutti i titoli modificati nel catalogo

| Prima | Dopo | Percorso invariato |
| --- | --- | --- |
| PDF Toolkit | PDF tools | [Pagina](tools/pdf-toolkit.html) |
| Compose PDF | Arrange PDF pages and images | [Pagina](tools/compose-pdf.html) |
| PDF Workspace | PDF page editor | [Pagina](tools/pdf-workspace.html) |
| Word Toolkit | Word tools | [Pagina](tools/word-toolkit.html) |
| ID & Administrative Toolkit | ID and tax tools | [Pagina](tools/id-administrative.html) |
| Care Schedule Toolkit (Beta) | Care scheduling tools (Beta) | [Pagina](tools/agenda-assistiti.html) |
| Text Toolkit | Text tools | [Pagina](tools/text-toolkit.html) |
| Image Toolkit | Image tools | [Pagina](tools/image-toolkit.html) |
| Color Toolkit | Color tools | [Pagina](tools/color-toolkit.html) |
| SVG Toolkit | SVG tools | [Pagina](tools/svg-toolkit.html) |
| File Toolkit | File tools | [Pagina](tools/file-toolkit.html) |
| ZIP Manager | ZIP file tools | [Pagina](tools/zip-manager.html) |
| Storage Cleaner | Free up storage space | [Pagina](tools/storage-cleaner.html) |
| Base64 Toolkit | Base64 tools | [Pagina](tools/base64-toolkit.html) |
| Spreadsheet Toolkit | Spreadsheet tools | [Pagina](tools/spreadsheet-toolkit.html) |
| JSON Toolkit Pro | JSON tools | [Pagina](tools/json-toolkit.html) |
| Date & Time Toolkit | Date and time tools | [Pagina](tools/date-time-toolkit.html) |
| Change text case | Change capitalization | [Pagina](tools/case-converter.html) |
| Password Toolkit | Password tools | [Pagina](tools/password-toolkit.html) |
| URL Toolkit | URL tools | [Pagina](tools/url-toolkit.html) |

## Altre diciture riviste

| Prima | Dopo |
| --- | --- |
| Unchecked | Files with incomplete checks |
| Estimate potential savings privately in your browser. | Check privately in your browser to see how much space you could free up. |
| Cleanup list | Files to review |
| Choose a smaller batch (500 files maximum). | Choose up to 500 files at a time. |
| Image unreadable or decoder unavailable | The browser could not read this image. |
| Clear workspace | Close PDF |
| Case Mode / Case Type | Letter format |
| Capitalized Case | Capitalize each word |
| Find a tool | Find a tool or task |
| No matches. Try a different name or task. | No tools found. Try another tool name or task. |
| Clear history | Clear recent tools |
| How to add it | How to install XAVERT |
| Bring the source | Choose a file |
| Clear handoff | Review your instructions |
| Human verification | Check the response |

I controlli automatici esaminano testi e attributi HTML, titoli e sommari del catalogo, espressioni a rischio nelle stringhe JavaScript e percorsi di ricerca. Non verificano il significato di ogni possibile messaggio costruito a runtime. Le eccezioni sono nel [glossario](GLOSSARY.md).

## Verifiche

- Inglese nativo, nessuna nuova traduzione manuale nel sito. Cache PWA `xavert-shell-20261226-v33`, migrazione da v32 e apertura offline.
- Node ha superato 55 test. Edge ha completato le suite PDF, editor, documenti di identità, produttività, confronto, navigazione, intestazioni, pagine di ingresso, app, operazioni, mobile, footer, layout generale e archiviazione. Audit locale di 96 pagine, 98 azioni e 2.733 collegamenti.
- **Simulazione DOM** per italiano, francese, spagnolo, tedesco, portoghese, arabo, cinese, giapponese, hindi e russo, più ebraico. Sostituzione di etichette campione, lingua e direzione, compreso RTL. Home, conversione di unità e unione PDF in entrambi i temi a nove dimensioni da 320 a 1920 px. Prova separata sulle interazioni dello strumento di archiviazione.
- **Espansione** con testi raddoppiati e controllo degli ingombri. Per l’archiviazione anche zoom CSS al 200%. Queste prove non equivalgono a una traduzione.
- **Traduzione effettiva** non verificata. In Edge headless la Translator API ha restituito `downloadable` per tutte e dieci le lingue. Nessun modello installato nel profilo temporaneo. Nessuna pagina inviata a servizi esterni. Rimane necessaria la verifica linguistica con la funzione di traduzione della pagina in un browser interattivo. Controllare soprattutto il titolo, la stima in byte, i controlli incompleti e l’assenza di cancellazione automatica.
