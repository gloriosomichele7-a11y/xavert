# XAVERT · verifica SEO del 19 dicembre 2026

## Visibilità e cronologia

Nei tre mesi forniti da Search Console risultano 25 clic su 909 impressioni, CTR 2,8%, posizione media 31,2 e 58 pagine indicizzate. Il calo segnalato intorno al 25 novembre richiede un confronto per URL e query. I commit locali indicano quando il codice è cambiato. Per ricostruire la data di pubblicazione servono i log dei deploy.

| Data | Evidenze Git |
| --- | --- |
| 22 novembre | 34927f9 aggiunge la rivalidazione di sw.js in Vercel. 800698f ripristina la homepage e f72f934 cambia la ricerca. |
| 24 novembre | 5afb41f sposta in locale librerie PDF e Word. 56d9f3c modifica i metadati di Open Graph Generator. |
| 25 novembre | Nessun commit nel ramo esaminato. |
| 26–28 novembre | bd42ce2 introduce Smart Drop e strumenti salvati. 61f15af aggiunge PDF Workspace beta con noindex. 6051c03 rilascia Workspace. |

Il diff tra il genitore di 34927f9 e 6051c03 lascia invariati sitemap, robots.txt, redirect e canonical delle pagine esistenti. Le nuove esclusioni riguardano offline.html e PDF Workspace. Possibili variazioni della domanda o del posizionamento di singole pagine restano ipotesi.

## Riscontri pubblici prima delle modifiche

- robots.txt consente la scansione e indica la sitemap HTTPS con 63 URL. La sitemap locale aggiornata ne contiene 68. Il conteggio delle pagine indicizzate è una misura distinta.
- I quattro alias sotto /tools/ per cron-generator, color-converter, url-encoder-decoder e schema-markup-generator rispondono con 308. Le destinazioni configurate rispondono con 200. Un percorso inesistente di prova restituisce 404.
- Le tre pagine HTML in /tests/ erano raggiungibili senza meta noindex. Il branch aggiunge il meta e X-Robots-Tag in vercel.json. Il crawler deve poter leggere la direttiva. Il controllo riguarda l'indicizzabilità, senza evidenza di effettiva indicizzazione.
- Dopo un eventuale rilascio verificare header e HTML di tutti i test, i cinque nuovi URL con risposta 200, canonical e rendering, la sitemap aggiornata e il passaggio alla cache v13. Nessuna modifica remota inclusa.

## Pagine e manutenzione

| Accesso statico in /tools/ | Accesso precedente conservato |
| --- | --- |
| compose-pdf.html | pdf-toolkit.html?tool=compose |
| smart-spreadsheet-compare.html | spreadsheet-toolkit.html#compare |
| image-redact-annotate.html | image-toolkit.html?tool=redact |
| bulk-rename.html | file-toolkit.html?tool=rename |
| zip-manager.html | file-toolkit.html?tool=zip |

Ogni pagina ha una guida specifica, metadati, WebApplication, canonical autonomo e collegamenti HTML tra categoria, Toolkit e operazione. I vecchi parametri mantengono il canonical del Toolkit. La ricerca usa le cinque schede con le parole chiave precedenti. Il catalogo conta 64 accessi. Gli altri 68 risultati di azione e i cinque vecchi collegamenti sono verificati nel browser.

Il generatore scripts/actions.cjs riusa i modelli HTML e gli script locali. Eseguire node scripts/actions.cjs dopo le modifiche ai modelli. La modalità --check intercetta differenze nei file versionati. Il confronto fogli omette l'editor e il suo script. Gli altri accessi mantengono i selettori e i pannelli condivisi. Google potrebbe raggruppare pagine simili. Controllare il canonical scelto prima di valutare ulteriori modifiche.

Le cinque pagine aggiungono circa 102 kB di HTML non compresso alla cache iniziale. I file JS esterni dichiarati tramite script src pesano circa 1,19 MB per Compose e 1,00 MB per Compare, prima di compressione, cache, moduli dinamici e worker. PDF.js è importato a parte. Nessuna nuova libreria nella homepage. Il precaching del documento non garantisce il primo utilizzo offline di ogni dipendenza. Verificare LCP, INP e CLS su dati reali, in particolare su mobile.

## Controlli ripetibili

- node --test copre unità, regressioni, generazione, canonical, sitemap, redirect, esclusioni, metadati e cache.
- node tests/site-audit.cjs usa Edge con origini esterne bloccate. Ripetere con --cdn per la configurazione permissiva di prova. Verifica collegamenti, frammenti, ricerca, pannelli, etichette, tema e larghezze 320, 375, 768 e 1366 px.
- node tests/compose-browser.cjs verifica PDF e cache PWA. Ripetere con --compare e --productivity per fogli, immagini e archivi. I dati sono sintetici. Restano da verificare Safari nativo, lettori di schermo e contrasto su sfondi complessi.

## Dati privati necessari

Confrontare 1–24 novembre e 25 novembre–18 dicembre escludendo eventuali giornate provvisorie. Segmentare per pagina, query, paese e dispositivo. Separare le perdite di impressioni a posizione stabile dai cali di posizione. Con pochi clic il CTR è sensibile anche a variazioni minime.

Esportare gli esempi dei 39 redirect, delle 9 alternative con canonical, dei 4 URL mancanti e delle 2 pagine scansionate e 6 rilevate escluse. Verificare sorgente, destinazione, data dell'ultima scansione, canonical dichiarato e scelto. Correggere eventuali link interni alla fonte. Usare un redirect permanente solo se esiste un equivalente reale. Mantenere 404 per risorse assenti senza sostituto. Controllare eventuali azioni manuali e anomalie di scansione.

## Localizzazione futura

Conservare gli URL inglesi attuali come percorsi stabili per en e introdurre /it/ solo per pagine integralmente localizzate. Iniziare con homepage e uno strumento con domanda italiana verificata. Tradurre anche istruzioni, errori, etichette e metadati. Per ogni coppia servono lang, canonical autonomi e hreflang en e it reciproci e autoreferenziali con URL assoluti. Usare x-default sul percorso di riferimento. Aggiornare sitemap, cache e selettore lingua senza redirect automatici. Nessun hreflang anticipato.
