# Produzione Phase 3

Fa fede questo documento. I rapporti precedenti descrivono anche la variante completa, conservata su quality/xavert-phase3 (551caae). Non unirla al ramo pubblico. Collaudo fisico iPhone positivo comunicato dal titolare per 6c0be47. Restano sospesi decoder HEIC/HEIF, rimozione sfondo e ingrandimento IA. Le due pagine informative hanno canonical e metadati social di base senza og:type e og:image.

## Riproduzione

Dalla radice con Node 24, eseguire in ordine

    python scripts/build-directory.py
    node scripts/dependencies.cjs
    node --test "tests/*.test.cjs"
    node scripts/production.cjs
    node scripts/production.cjs --qa
    node tests/limited-browser.cjs

Gli ultimi controlli browser richiedono Playwright, Edge e WebKit locali. Per testare il passaggio da v36 estrarre 424c7dd in una directory esterna e passarne il percorso a node tests/release-browser.cjs upgrade. Non pubblicare quella directory. I test storici per codec e modelli completi sono destinati al ramo quality.

Vercel deve usare la radice del repository e rispettare vercel.json. Pubblicare solo dist, 474 file e 22631009 byte. Il comando QA ricostruisce anche la configurazione originale, 475 file e 22633152 byte. Gli hash in scripts/inventory.json sono vincolati alla candidata. Non rigenerarli automaticamente. Prima del push verificare che il progetto e il piano attuali accettino la build senza costi aggiuntivi e annotare ID, URL e commit della produzione precedente.

Dopo la pubblicazione verificare HTTPS, intestazioni, redirect, canonical, sitemap, 404 per /scripts/catalog.json, /tests/compare.html e /portable/index.html, avvisi IA e cache v45 dopo chiusura di tutte le schede. Provare Home e Merge offline, tema, preferiti, recenti e palette.

## Rollback

In caso di errore critico, perdita di dati o esposizione di file privati fermare le promozioni. Se la produzione precedente rispetta le esclusioni, selezionare il suo ID nei deployment del progetto Vercel e usare Rollback. Non ripubblicare v36 o quality senza verifica dei diritti. In caso di dubbio usare la copia isolata collaudata ottenuta con node scripts/production.cjs --qa dal commit finale, pubblicando soltanto .release/final/site nel progetto esistente con le autorizzazioni ordinarie.

Il cambio di deployment non elimina il worker installato. Verificare online sw.js, chiudere ogni scheda e app Home, riaprire online, controllare attivazione, dati locali e offline. Non cancellare lo storage. Se serve correggere il worker usare una nuova versione cache e collaudare la transizione da v45. Evitare reset forzati e revert isolati del commit finale, che lascerebbero main con la sola anteprima statica. Allineare main con una correzione verificata prima di riprendere le pubblicazioni.
