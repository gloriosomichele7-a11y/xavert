# XAVERT · Fase 3C · Caricamento e PWA

Base `e1f6c38` su `quality/xavert-phase3`. Cache `xavert-shell-20261227-v39`.

## Utilizzo offline

Una prima visita online prepara Home, le sette categorie, ricerca, navigazione,
preferiti e risorse grafiche comuni. Le nuove installazioni non devono scaricare
le librerie di ogni strumento per attivare la cache. Per lavorare senza rete,
aprire **Offline tools** nella Home, scegliere **Prepare offline tools** e attendere
**Offline tools are ready**. La Home avvia anche la preparazione all'evento
`appinstalled` sui browser che lo emettono. Negli altri casi usare il pulsante.

Il pacchetto facoltativo di 78 risorse (12.652.065 byte a cache strumenti vuota)
copre le risorse della v38 e aggiunge fra l'altro il lettore Word. La richiesta
completa porta il totale a 13.146.197 byte. Si possono ripetere i tentativi
dopo una disconnessione o dopo aver liberato spazio. Il browser può eliminare
la cache, anche successivamente alla conferma. La sola visita di una pagina,
specialmente se aperta con un link diretto prima dell'attivazione, non garantisce
che tutte le sue operazioni siano pronte offline.

Il pacchetto non comprende l'intero sito. I modelli IA, i dati linguistici OCR
aggiuntivi, alcuni font e le risorse PDF per particolari documenti possono
richiedere la rete al primo uso. L'OCR italiano del flusso ID resta incluso.
Le risorse IA erano già caricate a richiesta. I moduli locali possono essere
riutilizzati dalla cache, mentre i modelli esterni preesistenti restano soggetti
alla cache del loro runtime. Nessun servizio o pacchetto software aggiunto.

## Riscontri e interventi

- La v38 includeva 9.551.483 byte di librerie nel precache e richiedeva di nuovo pagine, CSS e JavaScript online. La v39 consulta prima la cache della versione attiva. Le varianti statiche con parametro `tool` condividono la stessa pagina.
- PDF.js, pdf-lib, jsPDF, SheetJS, Mammoth e Tesseract vengono richiesti dalle operazioni che li usano. I caricamenti simultanei di uno stesso script condividono una promessa. Un errore consente un nuovo tentativo. I controlli di revisione scartano esportazioni superate durante l'attesa.
- Il service worker accetta solo risorse statiche locali. Esclude richieste non GET, autorizzate, parziali, risposte private, redirect, errori e parametri arbitrari. Non salva input, documenti, fotografie, URL Blob o esportazioni. Le preferenze locali rimangono separate.
- Fino a quattro download simultanei durante la preparazione. Verifica delle risposte e delle chiavi presenti al termine. Un errore nel pacchetto interrompe il lavoro lasciando riutilizzabili i download completati. Un errore di scrittura durante la navigazione non blocca l'uso online.
- Durante l'aggiornamento la nuova versione riscarica le risorse statiche già memorizzate, senza copiare il codice precedente. Se l'installazione fallisce resta attiva la versione precedente. L'attivazione attende la chiusura delle schede precedenti. L'aggiornamento può richiedere temporaneamente lo spazio di entrambe le versioni. **Cambiare CACHE_NAME a ogni rilascio degli asset** per evitare contenuti obsoleti. Una risorsa rimossa dal sito richiede anche la revisione della migrazione.

## Misure

Edge headless su Windows, server HTTP locale, profili temporanei distinti, tre
coppie alternate prima/dopo. Mediane in millisecondi. Le richieste sono risposte
riuscite del server e i byte sono corpi non compressi, esclusi header e TLS.
I tempi pagina usano Navigation Timing fino a loadEventEnd. Il traffico iniziale
include il service worker e il precache. Il tempo di controllo della Home include
anche l'attivazione ed è approssimato per polling. I percorsi sono sequenziali
nello stesso profilo per ciascuna prova. Le differenze di fine riga fra Git e
checkout spiegano piccole differenze con la misura iniziale di 12,3 MB.

| Operazione | ms 3B → 3C | Richieste 3B → 3C | Byte 3B → 3C |
|---|---:|---:|---:|
| Precache obbligatorio | — | 117 → 43 | 12.322.855 → 494.132 |
| Home iniziale | 625 → 562 | 135 → 61 | 12.502.045 → 678.578 |
| Home controllata dal worker | 3.296 → 1.502 | incluse sopra | inclusi sopra |
| Ritorno alla Home | 194 → 139 | 15 → 0 | 157.219 → 0 |
| Apertura Merge PDF | 486 → 211 | 28 → 7 | 1.444.205 → 195.502 |
| Apertura Word | 386 → 181 | 23 → 2 | 958.299 → 81.643 |
| Apertura OCR | 243 → 155 | 20 → 2 | 258.074 → 76.139 |
| Apertura Convertitore dati | 496 → 157 | 25 → 4 | 1.285.787 → 93.477 |
| Primo clic JSON → XLSX | 32 → 209 | 0 → 1 | 0 → 951.904 |
| Riapertura Convertitore | 508 → 121 | 25 → 0 | 1.285.787 → 0 |
| Nuovo clic dopo riapertura | 13 → 165 | 0 → 0 | 0 → 0 |
| Home con cache e latenza | 848 → 125 | 15 → 0 | 157.219 → 0 |
| Convertitore con cache e latenza | 1.241 → 126 | 25 → 0 | 1.285.787 → 0 |
| Home offline | 247 → 118 | 0 → 0 | 0 → 0 |
| Merge PDF offline | 348 → 192 | 0 → 0 | 0 → 0 |
| Convertitore offline | 535 → 127 | 0 → 0 | 0 → 0 |

Il precache diminuisce del 96,0% e il traffico iniziale del 94,6%. Dopo le
visite indicate, completare il pacchetto facoltativo ha richiesto ulteriori
11.253.400 byte in 62 richieste, con mediana di 435 ms.

Il clic di esportazione include ora anche l'inizializzazione della libreria.
Sommando apertura e prima esportazione per ogni prova, la mediana scende da
528 a 356 ms (−32,6%). Alla riapertura passa da 522 a 286 ms e offline da
546 a 249 ms. Il test usa una riga JSON sintetica e termina all'avvio del
download. Le altre aperture non misurano il trattamento di documenti reali.

Una coppia aggiuntiva con 150 ms di ritardo per risposta fin dalla prima visita
ha dato Home 1.253 → 1.268 ms, controllo del worker 9.237 → 4.074 ms e
apertura più conversione 1.136 → 968 ms. La latenza simulata non limita la
banda. Le prove locali non predicono i risultati su reti mobili. La Home a
freddo è variabile (432–903 ms prima, 545–1.000 ms dopo).

## Riproduzione dalla radice

Con Node ed Edge locale (oppure percorso Chromium in `CHROME`), ripetere in
alternanza i primi due comandi. L'opzione `--baseline` legge da Git i file
modificati rispetto a `e1f6c38` prima di avviare il server. Ogni terna nel JSON
contiene millisecondi, richieste e byte. La voce `ready` è in millisecondi.

```text
node scripts/bench-pwa.cjs --baseline
node scripts/bench-pwa.cjs --prepare
node scripts/bench-pwa.cjs --baseline --slow
node scripts/bench-pwa.cjs --prepare --slow
node scripts/bench-pwa.cjs --verify
node --test
node scripts/actions.cjs --check
node tests/site-audit.cjs
node tests/site-audit.cjs --cdn
```

## Regressioni

- Node, 70 test superati. Generazione delle pagine verificata con `actions.cjs --check`.
- Audit locale e variante CSP `--cdn` superati. Ciascuna prova ha controllato 96 pagine, 98 azioni e 2.713 collegamenti. La variante CSP non misura la disponibilità delle CDN.
- Suite browser superate per Compose, editor, confronto, produttività, ID, navigazione, integrità dati e rilascio risorse. I test che usano librerie per creare input sintetici ora le richiedono esplicitamente. Il test dati modifica il JSON mentre si carica Excel e verifica che non parta un download obsoleto.
- Controlli superati per storage, ricerca, contatti, pagine di destinazione, intestazioni, layout internazionali, app, navigazione, editor, operazioni, mobile e footer. Il test internazionale aggiorna una cache v38 con risorse reali e apre il gestore file senza rete.
- `--verify` ha simulato un errore 503 su Mammoth, ripetuto la preparazione dalla Home e verificato offline sette categorie, esportazione XLSX e motore Word. L'esaurimento della quota e il fallimento dell'aggiornamento sono simulati nei test Node, senza saturare il disco reale.
