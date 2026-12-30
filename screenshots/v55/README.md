# XAVERT v55 — collaudo locale

Il confronto parte da `d998b1f` (v54). Le immagini a 1366 px usano
un’altezza utile di 640 px. I file con suffisso `dark` mostrano il tema
scuro. Le immagini con suffisso `before` provengono dalla build v54.

## Misure

[layout.csv](layout.csv) riporta i dati per 82 URL di strumenti e sette
categorie. Le 534 verifiche comprendono 1366 × 640, 768 × 1024, 390 × 844,
320 × 640 in RTL, 640 × 400 e 1280 × 800 dopo il ritorno al desktop.
Nessuna pagina ha richiesto lo scorrimento orizzontale del documento.
I due strumenti AI sospesi sono stati verificati come pagine di avviso.

Il conteggio a 1366 × 640 considera le card interamente visibili, comprese
le voci temporaneamente indisponibili. La somma nelle sette categorie
passa da 64 a 65. Nei menu operativi rimane a 73. La griglia conserva
le colonne vuote anche nelle sezioni con pochi strumenti.

Il bordo inferiore del primo gruppo visibile di pulsanti
(`.button-grid`) rientra nei 640 px su 46 pagine, rispetto alle 32
precedenti. Una cella vuota indica che la pagina iniziale non espone
quel componente. La misura riguarda la vista iniziale. Risultati estesi,
anteprime e impostazioni aperte possono richiedere lo scorrimento.

| Pagina | v54, px | v55, px |
|---|---:|---:|
| Estrazione palette | 732 | 382 |
| Annotazioni e oscuramento | 1012 | 612 |
| Formattazione JSON | 801 | 635 |
| Editor Markdown | 642 | 523 |
| Meta tag | 872 | 582 |
| Open Graph | 791 | 638 |

## Copertura e limiti

Le verifiche dei layout si ripetono con
`node tests/compatibility.cjs chromium --layout --shots` nell’ambiente
QA esistente. I test delle elaborazioni usano file sintetici e flussi
selezionati. Per meta tag, Open Graph e robots.txt sono stati confrontati
anche i contenuti scaricati con il testo generato nelle tre dimensioni
principali. Lo zoom CSS al 200% è stato provato su OCR, Tax ID e meta tag.
La vista a 640 × 400 simula il reflow al 200% di una finestra 1280 × 800.
Le prove non sostituiscono un collaudo con dispositivi fisici e lettori
di schermo.

La ricerca usa alias multilingue. Le prove linguistiche usano stringhe
preparate e direzioni simulate. I dieci modelli del browser risultavano
scaricabili. Nessun modello è stato scaricato e nessuna traduzione
automatica è stata verificata. Il riconoscimento OCR è stato eseguito
su immagini in italiano, inglese e francese nei tre motori. I nove campioni
a 36 px non hanno mostrato errori. A 13 px sono stati rilevati 11 errori
complessivi su nove prove.

Le build Windows e Linux con Node 24 hanno verificato 483 file di
produzione per 21.204.587 byte. L’inventario QA include anche
`vercel.json`. Nell’aggiornamento locale da v54 a v55 sono state
conservate 58 risorse e quattro impostazioni.

## Regressioni

Sono passati 88 test Node. L’audit locale e quello con CDN hanno
esaminato 96 pagine, 98 azioni e 2.731 collegamenti ciascuno.
I test Tax ID hanno elaborato CSV e XLSX su Chromium, Firefox e WebKit.
La ricerca universale è stata verificata anche offline.

Axe non ha rilevato violazioni nelle 96 pagine iniziali in Edge.
Sette controlli sono rimasti inconclusivi. Vanno verificati il contrasto
su sfondi sfumati in Work, AI e OCR, il contrasto e il nome accessibile
del comando di riduzione in Compose PDF e le intestazioni delle tabelle
inizialmente vuote in Bulk Rename e ZIP. Questo audit non certifica
la conformità WCAG.
