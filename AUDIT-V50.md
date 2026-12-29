# XAVERT v50 verification · 2026-12-29

Base 3586280 on feature/international-tax-toolkit. No deployment.

## Findings and changes

- ID document tools still shipped a second Italian calculator, ANPR and VAT UI. The document page now links to Tax Code and redirects the historical #italia fragment. Directory titles, metadata, saved links and search terms follow that division.
- The portable search normalization now folds additional Latin letters and ignores invisible formatting characters. Search handles common question prefixes and additional fiscal and PDF aliases. Ambiguous results remain selectable.
- Country matching now uses ISO codes and Intl.DisplayNames in both the picker and batch worker. A partial country name can suggest multiple choices. Imports require an exact match.
- Report headings, compatibility messages, mapping defaults and decoded labels were inside translation exclusions. Exclusions now apply to imported data and individual values. Browser translation models for ten languages were downloadable only. Layout tests with substituted text and RTL are simulations.
- XLSX imports now run the shared sequential Office verification before parsing. It checks paths, sizes, real expansion and CRCs with a 64 MiB uncompressed budget. UTF-8 decoding fails explicitly on malformed CSV. This does not guarantee a maximum heap footprint.
- The site audit found missing related tools on Tax Code. The page now links to spreadsheet, CSV and PDF tools.
- Updated the Polish Ministry of Finance link after HTTP 404. The two Italian verification forms and the six decree URLs returned HTTP 200. The Spanish Interior Ministry returned HTTP 403 to the automated request. No replacement from unofficial sources was used.
- The latest commit returned by the public italia/anpr repository was 649966b55cc1c4f808366198c96d1dce738e6358. Its files remain historical snapshots. They cannot establish current registration or assignment.
- The restricted-assets test compared against a literal v47 cache. It now checks the configured release. No suspended assets or new application dependencies were added.

## Evidence

- Node 24.21.0 on Windows, 89 tests passed. Coverage includes catalog aliases and operation routing, all 12 country rule fixtures, historical and foreign places, omocodia, 10,000 mixed rows, Office and ZIP limits, precision, CSP, dependency and production inventories.
- Local browsers used synthetic inputs. Chromium, Firefox and WebKit exercised CSV and compressed XLSX import, duplicate detection and readback of both exports. No live taxpayer queries. Checksums, format-only checks and comparisons with supplied fields never establish official assignment.
- Compose, editor, ID copies, spreadsheet comparison, productivity and cancellation tests passed in Edge. Navigation covered 2,340 checks across 15 pickers. OCR used local Italian, English and French fixtures. At 36 px there were zero character errors. At 13 px there were zero to three errors per sample. A simulated directory picker does not test native filesystem dialogs.
- Live sw.js identified v47. Local browser upgrades used Git snapshots b95e9cc and 3586280 on loopback with real service workers. Each retained 50 cached resources and four settings. Offline tests used network blocking. The live origin was never changed. Mobile viewports and RTL were emulated.
- Release inventory refreshed explicitly using node scripts/update-inventory.cjs --write. Windows checkout-index and Linux Git tree archive in Node 24 Alpine produced 487 dist files, 21,237,402 bytes, each verified against SHA-256. QA including vercel.json contained 488 files and 21,239,623 bytes. Existing root dist was preserved.

## Browser coverage and limits

The site audit traversed 97 pages, 98 actions and 2,753 links after the related tools fix. The accessibility scan completed 291 page checks across Edge 159, Firefox 162 and WebKit 27.2 with zero automated violations. Incomplete axe checks still require human review. The load timing of the legacy redirect was adjusted afterwards to avoid two interrupted imports in Firefox. The new browser fixture asserts that the legacy route and batch operations produce no page errors.

The browser checks used local servers and a mixture of synthetic fixtures and emulation. They do not establish exhaustive coverage of every file variant, assistive technology, native installation, browser translation, security issue or dependency advisory. The live cache name was checked separately from local upgrade tests. Initial timeouts under concurrent load were retried, including mobile layout and site traversal.
