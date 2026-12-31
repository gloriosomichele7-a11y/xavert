# Xavert v60 · Audit del 31 dicembre 2026

Base locale `main` a `82bf13f`. Verifiche pubbliche precedenti all'intervento. La v60 è locale. L'indicizzabilità tecnica non garantisce l'inclusione nell'indice.

## Evidenze e diagnosi

I dati Search Console forniti riportano 64 URL indicizzati e 61 esclusi. Le esclusioni comprendono 40 redirect, 8 alternative con canonical appropriato, 2 scansionate, 4 vecchi 404 e 7 rilevate. Non risultano errori di redirect. Non trattare le 48 varianti come pagine da recuperare senza controllare le destinazioni. Mancano gli URL delle due scansionate, le serie per query e i log di Googlebot.

Ho esaminato i 51 commit tra il 20 novembre e il 5 dicembre inclusi, intervallo `32ca75d..ec66e13`. Per ripetere il controllo usare `git log -p -G "canonical|robots|<title>|<h1" 32ca75d..ec66e13 -- "*.html"` e il log per sitemap.xml, robots.txt e vercel.json. Il solo confronto tra estremi nasconderebbe la prima anomalia.

* Il 22/11 alle 18:15:31 CET `34927f9` sostituì index.html con Work, inclusi title, H1, og:url e canonical verso /work/. Alle 18:16:50 `800698f` ripristinò la home. I 79 secondi separano i commit. Controllare deploy effettivi e richieste alla home in quel periodo prima di attribuirgli un impatto.
* Il 24/11 `56d9f3c` cambiò i metadati del generatore Open Graph. Verificare separatamente il traffico di quella pagina. Il 26/11 arrivarono Smart Drop e preferiti (`bd42ce2`) e PDF Workspace beta con noindex (`61f15af`). La beta Agenda del 4/12 (`92584f3`) aveva anch'essa noindex. Le modifiche successive a menu, footer e home non mostrano un noindex generalizzato.
* Sitemap e robots invariati nel periodo. In vercel.json cambiò il caching di sw.js. Nessuna prova che una modifica spieghi il calo intorno al 25/11. Con 39 impressioni in 28 giorni bastano poche ricerche per alterare molto le percentuali.

## Produzione

GET con curl seguendo i redirect e leggendo gli header di ogni risposta. Tutti i 93 URL della sitemap v59 locale hanno restituito direttamente 200, canonical proprio, nessun noindex nella head e nessun X-Robots-Tag. Anche la sitemap pubblica restituisce 200 e contiene 93 loc, contro i 92 riferiti da GSC. Confrontare data di ultima lettura ed esportazione URL prima di ipotizzare quale manchi. robots.txt restituisce 200, User-agent universale, Allow / e Sitemap https://xavert.com/sitemap.xml.

| Variante provata su / e /tools/pdf-toolkit.html | Percorso osservato |
|---|---|
| HTTPS senza www | 200 |
| HTTP senza www | 308 verso HTTPS, 200 |
| HTTPS www | 308 verso dominio senza www, 200 |
| HTTP www | 308 verso HTTPS www, 308 verso HTTPS senza www, 200 |

Il doppio salto conserva il percorso. Valutare la configurazione del dominio separatamente. Nessuna modifica alle regole. Sotto /tools/ url-encoder-decoder.html e color-converter.html danno 308 rispettivamente a url-toolkit.html e color-toolkit.html, poi 200. cron-expression-generator.html restituisce direttamente 200 con canonical proprio. /100%3Cbr%3E, /tools/100%3Cbr%3E e /tools/no-such-tool-v60.html restituiscono 404 con noindex. Le prime due sono sonde perché manca il percorso completo originale. Recuperarlo da GSC e verificare la pagina di provenienza. Nessun fallback verso la home.

## Priorità per Controllo URL dopo la pubblicazione

I sette HTML pubblici coincidono con la v59 normalizzando i fine riga. Tutti hanno già un H1, JSON-LD, controlli descritti nell'HTML e link dalla home e da almeno una categoria. Le operazioni richiedono JavaScript. Le colonne contano file HTML distinti con anchor diretta, senza parametri, esclusa la pagina stessa. L'ordine privilegia i toolkit che distribuiscono link e poi le operazioni specifiche.

| URL | v59 | v60 | Contenuto verificabile |
|---|---:|---:|---|
| https://xavert.com/tools/pdf-toolkit.html | 9 | 12 | Unione, impaginazione e controllo della compressione |
| https://xavert.com/tools/spreadsheet-toolkit.html | 4 | 4 | Unità, intestazioni e chiavi di confronto |
| https://xavert.com/tools/word-toolkit.html | 3 | 11 | Scelta del formato di uscita DOCX e verifica tabelle |
| https://xavert.com/tools/compose-pdf.html | 3 | 3 | Margini, provino di stampa e link a Merge PDF |
| https://xavert.com/tools/javascript-formatter-minifier.html | 2 | 2 | Compressione e rinomina degli identificatori |
| https://xavert.com/tools/markup-generator.html | 2 | 2 | Dati evento e limiti della validazione JSON-LD |
| https://xavert.com/tools/svg-toolkit.html | 3 | 3 | Scelta tra vettoriale e raster e resa delle icone |

## Intervento unico

La sitemap passa da 93 a 91 URL. Le pagine /tools/background-remover.html e /tools/image-upscaler.html conservano URL, canonical e avviso con noindex, follow. Consentire il recrawl. Al ripristino verificare il funzionamento prima di togliere noindex e reinserire gli URL. Nessun lastmod perché i timestamp di generazione e i commit condivisi da più pagine non certificano la data di modifica sostanziale per ciascun URL.

Aggiornati i testi About e i metadati di sei strumenti, mantenendo gli H1 pertinenti. Compose conserva il titolo specifico e riceve istruzioni nella guida dell'editor. Le schede correlate ora hanno anchor statiche anche nelle operazioni derivate dai template PDF e fogli di calcolo. Il rendering JS esistente rimane attivo. Nessuna modifica ai motori, agli otto workspace o ai percorsi operativi. I benefici di elaborazione locale e gratuità sono descritti per operazione, senza promettere assenza universale di rete, ad esempio per i dati linguistici OCR.

## Collaudo locale

* Node 24.21.0, `node --test "tests/*.test.cjs"` con 90 successi su 90 e nessun salto. Inclusi sincronizzazione dei template, alias, 20 operazioni, unicità di title e description, canonical, H1, immagini Open Graph e URL JSON-LD. Il nuovo test verifica schede HTML e coerenza dei metadati sui sette URL.
* `node scripts/dependencies.cjs`, `node scripts/production.cjs` e variante `--qa` superati. SHA-256 aggiornati in DEPENDENCIES.json e scripts/inventory.json. QA con vercel.json comprende 486 file e 21.094.653 byte. Dist comprende 485 file e 21.092.432 byte. Riletti tutti i digest in dist e incrociati i 96 HTML con la sitemap. Cinque noindex previsti includono 404, offline, PDF Workspace e i due avvisi.
* `node tests/site-audit.cjs` ha controllato 96 pagine, 98 azioni e 4.515 link. Nessun errore SEO o link rotto segnalato. Layout Chromium con 534 combinazioni su 89 pagine tra categorie e strumenti, da 320 a 1366 px, incluso RTL. Test mobile e workspace superati su Chromium, Firefox e WebKit in emulazione locale. Nessuna prova su telefoni fisici.
* Superati Compose, editor, confronto, dati, identificativi, produttività, risorse, navigazione con 2.340 controlli su 15 selettori, riuso, ritorno, tax, portable, limited, header, landing, contatti, ricerca e storage. Manifest, preferiti offline su dist e misure locali vitals completati. Upgrade dal commit base con 52 risorse prima e dopo, zero perse, quattro impostazioni conservate. Le misure locali non rappresentano dati reali di utenti.
* La build finale mantiene `xavert-shell-20261231-v60`. Verificati anche i digest dei 486 file QA, la direttiva Allow /, il riferimento alla sitemap in robots.txt e la corrispondenza tra i 91 canonical indicizzabili e i 91 loc distinti.

### Verifica conclusiva del contrasto · 1 gennaio 2027

Il primo collaudo aveva registrato 30/31 prove browser. La diagnosi iniziale di contrasto insufficiente del testo era errata. Il punto minimo (169,5, 195) cadeva sul tracciato SVG del pulsante Indietro inserito nell'H1. I valori 2,961 e 2,402 confrontavano il testo con la freccia adiacente.

L'unica modifica pubblica rispetto a `0ff209e` assegna esplicitamente `var(--ui-ink)` a `.hub-hero h1` in hub.css. I valori calcolati erano già ereditati dal tema. Restano invariati i colori percepiti, la geometria e il comportamento. L'inventario registra i 24 byte aggiuntivi.

In `tests/release-browser.cjs review` la misura è ora obbligatoria per entrambi i titoli e le icone anche se axe non li segnala. Lo screenshot di misura rende trasparenti i glifi e nasconde solo il disegno SVG conservandone lo spazio. Il test confronta separatamente colore del testo e tratto della freccia con i pixel di sfondo del rispettivo rettangolo. Le soglie del testo restano invariate.

| Elemento | Chiaro | Scuro | Soglia AA |
|---|---:|---:|---:|
| Work H1 | 12,768:1 | 13,511:1 | 3:1 |
| AI H1 | 12,768:1 | 13,511:1 | 3:1 |
| Freccia Indietro in entrambi i titoli | 4,341:1 | 5,641:1 | 3:1 |

Minimi campionati in Edge a 1366 × 900. Riferimenti WCAG 2.2 [1.4.3 per testo grande](https://www.w3.org/TR/WCAG22/#contrast-minimum) e [1.4.11 per i componenti grafici](https://www.w3.org/TR/WCAG22/#non-text-contrast). La verifica riguarda questi elementi e non certifica l'intera piattaforma.

**Esito finale del 1 gennaio 2027** — 90/90 test Node e 31/31 prove browser distinte superate, incluse la scansione axe completa, OCR inglese e francese e la verifica del contrasto aggiornata. L'upgrade da v59 conserva 52 risorse su 52 e quattro impostazioni. Nessun cambio di versione della cache rispetto a 0ff209e.

L'audit generale ha richiesto tre tentativi. Il primo è scaduto, il secondo ha registrato un errore nel caricamento dinamico di workspace.js sul collegamento ZIP. La stessa prova isolata, senza modifiche al codice o ai tempi di attesa, ha superato i controlli su 96 pagine, 98 azioni e 4.515 link. Un controllo aggiuntivo su dist ha aperto correttamente /tools/file-toolkit.html?tool=zip in dieci sessioni nuove di Edge alternate fra 390 e 1366 px. La causa dell'errore intermittente resta indeterminata.

## Monitoraggio

1. Prima della pubblicazione salvare i report Indicizzazione, Sitemap e Rendimento web per data, pagina, query, dispositivo e paese. Baseline comunicata al 31/12 su 28 giorni con 6 clic, 39 impressioni, CTR 15,4% e posizione 6,8. Per il calo confrontare 28/10–24/11 e 25/11–22/12, distinguendo home, Work, generatore Open Graph e altri strumenti. Verificare se il calo interessa un solo gruppo di query.
2. Registrare il giorno D del deploy effettivo. Inviare la sitemap aggiornata. Controllare home, sette URL e cron con test live e versione indicizzata. Annotare ultimo crawl, canonical dichiarato e scelto, HTML renderizzato, sitemap e provenienza. Richiedere indicizzazione delle pagine utili ancora escluse dopo test positivo. Identificare e ispezionare anche le due scansionate senza attribuirle arbitrariamente ai sette strumenti.
3. A D+7 e D+14 verificare lettura dei 91 URL, riclassificazione degli avvisi, 404 nuovi, stato dei sette e canonical divergenti. Verificare i redirect sui vecchi URL solo se cambiano gli esiti. Se un URL rimane rilevato verificare accessi bot e link in ingresso. Se scansionato confrontare intento e contenuto con il toolkit padre.
4. A D+28 e D+56 confrontare finestre complete di 28 giorni con D−28…D−1 escludendo D e giorni con dati provvisori. Separare query contenenti `(?i)xavert|xavert[.]com` e filtro inverso, rivedendo le varianti ortografiche. Tenere separati i totali senza filtro per le query anonimizzate. Registrare clic, impressioni, CTR, posizione, URL con impressioni generiche e stato dei sette. Usare variazioni assolute e confronto con pagine invariate. Non dedurre causalità da un singolo periodo.
