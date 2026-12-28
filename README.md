# XAVERT

See the [Phase 3G release assessment](FASE-3G-RELEASE.md) for deployment blockers, local benchmark data, the iPhone checklist and rollback steps.

Professional browser-based utility ecosystem.

XAVERT is a collection of high-quality browser tools built around a shared architecture, consistent user experience, browser-first execution and long-term maintainability.

Every tool is designed to look, behave and evolve as part of the same ecosystem rather than as an isolated application.

The project emphasizes:

- Professional quality
- Browser-first processing
- Privacy-first design
- Shared architecture
- Consistent user experience
- Accessibility
- Performance
- Continuous certification
- Long-term maintainability

---

# Project Documentation

This `README.md` is the authoritative project documentation included in the current repository.

It defines the architecture, workflow, certification principles, Shared Core rules and development standards used by XAVERT. Additional documentation should be treated as authoritative only after it has been added to the repository and kept aligned with this file.

---

# Development Principles

Every tool must:

- solve one primary problem;
- remain focused and intuitive;
- integrate with the Shared Core;
- follow the official architecture;
- reuse shared assets whenever possible;
- minimize duplicated code;
- pass certification before release;
- improve the ecosystem rather than only itself.

Changes should be made only when they provide a clear and measurable benefit.

If a tool is already clear, consistent, accessible and maintainable, it should remain unchanged.

---

# Tool Architecture

Each XAVERT tool has:

- one dedicated HTML file;
- one dedicated JavaScript file;
- tool-specific CSS only when required;
- shared behavior and reusable presentation supplied by the Shared Core.

Tool-specific CSS should remain local to the tool page when needed.

Reusable behavior, common UI patterns and ecosystem-wide logic must remain centralized in shared assets whenever possible.

The standard tool structure is:

```text
Back to Home
    â†“
Hero
    â†“
Tool Card / Workspace
    â†“
Result Area
    â†“
About
    â†“
Related Tools
    â†“
Powered by XAVERT
    â†“
Shared Toast
```

The Hero contains the XAVERT logo and the tool title only.

Descriptions, privacy information and explanatory content belong in the About section rather than directly under the Hero title.

---

# Shared Assets

Tools should rely on shared assets instead of re-implementing common behavior locally.

Shared resources include:

- global.css
- components.css
- responsive.css
- global.js
- utils.js
- related-tools.js

Shared assets are part of the XAVERT architecture and should not be duplicated or overridden locally unless a tool genuinely requires specific behavior.

---

# Shared Core Behavior

Common interaction and feedback patterns must remain consistent across the ecosystem.

Core rules include:

- Enter executes the active primary action where appropriate.
- Shift+Enter inserts a new line in textareas.
- Inputs, selects, buttons and links must respect their normal interaction behavior.
- Successful primary actions show persistent success feedback and a temporary success toast.
- Copy, Download and Load Sample follow the same success-feedback standard when applicable.
- Clear shows only a temporary success toast.
- Persistent success feedback disappears as soon as the user changes an input or setting.
- Shared feedback behavior should be implemented through the Shared Core instead of duplicated inside individual tool JavaScript.
- Tool JavaScript should reset tool state on Clear but should not duplicate Shared Core Clear feedback.

Whenever a shared utility already handles Copy, Download or another common action, individual tools should reuse it instead of adding parallel success logic.

---

# Primary Actions

Every tool should expose one clear primary workflow.

Where keyboard execution is appropriate:

- Enter triggers the primary action.
- Shift+Enter inserts a new line in a textarea.

The preferred primary-action contract is:

```html
data-primary-action
```

Clear controls should use:

```html
data-clear-action
```

Shared Core behavior should remain authoritative for common keyboard and feedback logic.

---

# Sample Policy

Load Sample / Load Example should be included only when it provides clear practical value.

Do not add sample functionality merely for visual consistency.

When a sample is useful:

- prefer declarative sample configuration handled centrally by `global.js` through the `data-sample-loader` contract;
- keep sample data declarative whenever possible;
- use tool-specific sample logic only when dynamic state or custom processing cannot be represented safely through the shared contract;
- ensure the sample does not interfere with dynamic form rebuilding or tool state;
- remove the feature when it adds complexity without meaningful user benefit.

Quality and reliability are more important than having a sample button on every tool.

---

# Related Tools Policy

Related Tools are generated dynamically.

Rules:

- show only genuinely relevant related tools;
- if more than four tools are relevant, show more than four rather than enforcing a rigid limit;
- never add filler recommendations;
- never include the current tool;
- hide the section if no relevant related tools exist.

Related-tool metadata and fallback relationships are managed centrally through `related-tools.js`.

Individual tool pages may also declare their related tools through the page-level data contract when appropriate.

Quality is always preferred over quantity.

---

# About Section Standard

The About section follows a consistent structure:

```text
About
    â†“
Intro
    â†“
Main Features
    â†“
Feature List
    â†“
Privacy First
    â†“
Privacy Description
```

Tool-specific notes may follow when they provide useful context.

Privacy statements must accurately describe the actual behavior of the tool.

Do not claim that a tool is completely offline or zero-network when it depends on CDN libraries, remote AI models or other external runtime resources.

---

# Privacy-First Design

XAVERT follows a browser-first and privacy-first approach.

When a tool processes user content locally, the relevant content should remain on the user's device unless the tool explicitly requires an external service.

Privacy wording must be specific to the actual implementation.

Browser-first does not mean browser-at-all-costs: architecture decisions should prioritize quality, reliability, privacy and user experience.

---

# UI / UX Principles

Every interface should be immediately understandable.

Before approving any tool, verify whether there is an obvious improvement that:

- removes duplicated functionality;
- simplifies the user interface;
- improves labels or placeholders;
- improves accessibility;
- improves responsive behavior;
- reduces unnecessary code;
- makes the workflow more intuitive.

Apply a change only if it provides a measurable benefit.

Avoid modifications based only on personal preference.

If a tool is already clear, consistent and maintainable, it should remain unchanged.

---

# Accessibility

Accessibility is part of tool completion, not an optional enhancement.

Tools should:

- use semantic HTML;
- associate labels with controls;
- expose clear keyboard interaction;
- preserve visible focus states;
- use `role="status"` and appropriate `aria-live` behavior for dynamic messages;
- avoid unnecessary keyboard traps;
- remain usable across desktop and mobile layouts.

Dynamic status messages should use the shared accessibility contract whenever possible.

---

# Performance

Browser tools should remain responsive and efficient.

When processing large files or computationally expensive data:

- use safe file-size and memory limits;
- avoid unnecessary duplicate processing;
- release temporary object URLs and resources;
- use Workers where they provide a clear benefit;
- prevent operations that exceed safe browser limits;
- fail clearly instead of freezing the interface.

Performance safeguards should adapt to the tool's actual workload.

---

# External Libraries

External libraries may be used when they provide a meaningful quality or compatibility benefit.

Rules:

- prefer stable and well-maintained libraries;
- load them only when required when practical;
- avoid unnecessary dependencies;
- document network requirements accurately;
- keep bundled vendor files in the shared vendor directory when the project already provides them;
- do not duplicate a library locally inside individual tool folders.

A tool that downloads a library or model at runtime must not be described as completely offline.

---

# Development Workflow

```text
Idea
    â†“
Planning
    â†“
Implementation
    â†“
Testing
    â†“
Architecture Review
    â†“
UI / UX Review
    â†“
Shared Core Review
    â†“
Certification
    â†“
Release
    â†“
Maintenance
```

Testing should cover both code correctness and real user behavior.

Static validation and syntax checks are useful, but browser testing remains necessary for interactive features, file handling, downloads, clipboard access, camera access and external runtime libraries.

---

# Certification Philosophy

A tool is considered complete only when it satisfies all project standards:

- functionality;
- architecture;
- accessibility;
- responsiveness;
- maintainability;
- shared asset integration;
- SEO;
- privacy;
- user experience.

Certification applies to the entire tool, not only to its code.

A tool should not be considered complete solely because it passes syntax checks.

---

# SEO

Each public tool page should maintain accurate and stable:

- page title;
- meta description;
- canonical URL;
- Open Graph metadata;
- Twitter metadata;
- structured data where appropriate.

Internal JavaScript changes do not require URL or canonical changes unless the identity or purpose of the page actually changes.

Existing URLs should remain stable whenever possible.

The sitemap should contain all public tool pages and legal pages that are intended to be indexed.

---

# Maintainability

Long-term maintainability is a core project requirement.

Prefer:

- shared infrastructure over local duplication;
- stable DOM contracts;
- clear naming;
- defensive initialization;
- event listeners instead of inline handlers;
- reusable utilities;
- minimal special cases;
- deliberate changes rather than broad rewrites.

Tool-specific code should remain understandable without depending on hidden assumptions.

---

# Compose PDF

Serve the repository over HTTP and open [PDF Toolkit](tools/pdf-toolkit.html?tool=compose) with the Compose PDF action. For local development run `python -m http.server 8000 --bind 127.0.0.1` from the repository root and visit `http://127.0.0.1:8000/tools/pdf-toolkit.html?tool=compose`. Use a server that serves JavaScript modules and workers with the correct MIME types.

1. Choose A3, A4, A5, Letter, Legal or custom dimensions (20 to 1200 mm per side). Swap sides for landscape. One paper size applies to the whole document.
2. Select 1 to 16 items per sheet and drop PDF, JPG or PNG files. Each PDF page becomes an item. Later batches start on new sheets or use an empty last sheet. Auto-layout all rebuilds the sheets in import order and replaces manual placement while preserving crop, rotation and aspect ratio.
3. Drag an item or select it by name. X and Y measure the top-left corner before rotation from the top left of the sheet. Rotation is clockwise about the centre. Set width and height in mm, unlock proportions for independent scaling, align to the sheet, duplicate, or move items between sheets. Changing paper size keeps existing positions. Content outside the sheet is clipped.
4. Enter crop margins as percentages of the original source or use Trim white. The automatic estimate uses a reduced preview and may miss pale details. Check the preview and adjust or reset. **Cropping is not secure redaction.** Original material outside the visible rectangle can be recovered. The crop follows the source axes and keeps the remaining content in place after rotation.
5. Export downloads `composition.pdf`. The item outline is only a selection aid. Blank sheets are included. Print at actual size for physical measurements. Clear all releases references to the imported files. Reloading discards the session. Cancel operation, switch tools or leave the page to stop processing. A native image decode or encode may finish before cancellation takes effect. Cancelled imports leave the previous composition intact and cancelled exports do not initiate a download.

## Processing and limits

Compose uses the bundled PDF.js and pdf-lib, browser image decoding, canvas and a local export worker. No document is uploaded. PDF pages are embedded as forms to retain text and vector graphics where possible. An incompatible page can fall back to its preview bitmap (up to 1100 px on the longest side). The export status reports this count. Interactive forms, annotations and links are excluded. JPEG and PNG images are re-encoded at decoded dimensions with orientation applied. The panel reads the home theme preference and otherwise follows the system colour scheme.

- Up to 80 items and 80 sheets, 48 MiB of source files and a separate 48 MiB budget for encoded image assets. Duplicates reuse their source.
- Image inputs are limited to 12 MP each, 8192 px per side and 24 MP combined. Preview allocation reserves up to 650,000 pixels per new page from a 24 MP budget, so a single import can contain at most 36 pages. Extreme aspect ratios above 100 to 1 are rejected.
- PDF.js limits individual decoded images to 12 MP. Oversized embedded images may be absent from the preview. Check complex documents before printing. Password-protected PDFs, animated PNGs and PDFs without a standard header and trailer are unsupported. Import is transactional per batch.
- PDF loading/rendering has a 45-second cancellation timer per file. The export worker has a 60-second timeout. These limits reduce memory pressure but cannot guarantee a fixed browser memory ceiling for complex compressed PDFs.

## Privacy, offline use and accessibility

Compose reads files into memory. The export worker receives local objects and returns a transferable PDF buffer. It uses the bundled library and does not send files, names or thumbnails to an endpoint. PDF scripting and XFA are disabled. The compositor imports page graphics and omits page actions. Do not rely on composition as a PDF sanitizer. The separate scanned-page OCR option in the Toolkit uses local code and can download additional language packs. Compose never invokes OCR.

After the PWA is active, visit the toolkit online before working offline. The service worker preloads the export worker and revalidates JS and MJS modules online. The cache is for same-origin HTTP(S) GETs. Local blob URLs and document bytes are excluded. Offline rendering can still require fonts or character maps that have not yet been cached.

The item list and numeric controls offer a keyboard alternative to dragging. The sheet summary describes the preview, operation updates use a live status and the paper remains white in both themes. For Safari and iOS, verify import, gestures, memory pressure and the download sheet on a device before release. A fallback image decoder is available when ImageBitmap is unavailable.

## Automated checks

From the repository root with Node.js 22 or newer, run:

```sh
node --test tests/compose.test.cjs
node tests/compose-browser.cjs
```

The browser runner starts a loopback server and a temporary headless Edge profile on Windows. Set the CHROME environment variable to a Chromium executable on other systems. Fixtures are generated in memory. The suite exercises all 17 previous actions, using existing text extraction for OCR and an uploaded signature image for Sign. It checks mixed imports, invalid files, rollback, cancellation, worker errors, PDF text, dimensions, rendered geometry, crop, pagination, both themes, labels, synthetic touch input and a 375 px viewport. The test server restricts external connections with a test-only content security policy, checks request methods and query strings, and simulates loss of network for export. These checks do not replace a full accessibility audit, native Safari testing or a security review of every supported PDF feature.

---

# Project Goals

The objective of XAVERT is not to build the largest collection of browser tools.

The objective is to build one of the highest-quality browser utility ecosystems through:

- consistent architecture;
- shared components;
- disciplined development;
- continuous improvement;
- professional design;
- intuitive user experience;
- maintainable code;
- long-term evolution.

Every new tool or feature should strengthen the ecosystem rather than simply increase the tool count.

---

# License

No license has been specified yet for this repository.

A LICENSE file should be added before any public distribution or external reuse.

## Productivity tools

Serve the site over localhost or HTTPS for workers and PWA support. The following actions run locally. No new vendor bundle or external API is required. The PWA shell v12 includes their deep links, scripts and the bundled JSZip. Files remain in the current tab until cleared or closed.

### [Image Redact & Annotate](tools/image-toolkit.html?tool=redact)

Select a raster image, choose **Secure blackout**, then drag a box or enter start and end coordinates in source pixels. Include a margin around sensitive details. Blackouts replace pixels before blur or pixelation samples the image and are applied again after drawing. They remain opaque over all other marks. Undo and redo operate on the working image. Only the flattened export permanently removes the covered pixels.

Use the colour and size controls for annotations. Text starts at the initial point, arrows follow the drag direction and circles fit inside the selection. Blur depends on canvas filter support. Blur, pixelation, highlighting and annotations provide no privacy guarantee. Zoom and enable scrolling to inspect the result on a touch screen. Review the whole image, process and download PNG, JPG or WebP where supported. Canvas encoding discards source metadata. The export uses a generic filename. Processing another Image Toolkit operation starts from the original input, so export and reopen the flattened copy before further edits. Up to 100 marks are retained. Large images and repeated effects may be slow on low-memory devices.

### [Bulk Rename](tools/file-toolkit.html?tool=rename)

Select files together. The preview applies literal, case-sensitive replacement to each base name, then letter case, prefix, optional padded number and hyphen, and suffix. The final extension keeps its spelling. Numbering follows the displayed order. Resolve every highlighted conflict, then download the ZIP of byte-preserving copies. The originals stay unchanged.

### [ZIP Manager](tools/file-toolkit.html?tool=zip)

**Create ZIP** adds files, folder trees where the browser supports directory selection, and explicit empty folders. Set a relative destination before each addition. Review the paths and remove unwanted entries before exporting. Both file tools create standard ZIP archives with stored entries to avoid recompressing existing media.

**Inspect and extract** displays paths, packed sizes and expanded sizes. Select all or individual entries, then extract in memory. CRC checks apply to selected entries. Download verified files individually, or use **Save to folder** in browsers with a directory picker to preserve the tree under a new unique subdirectory. A failed disk write can leave partial output. CRC checks detect corruption but do not authenticate files. Only open files from trusted sources.

- Maximum 500 entries and 64 MiB total data, 65 MiB input archive, 16 path components, 255 UTF-8 bytes per component and 512 per ZIP path. File worker timeout is 60 seconds. Cancel stops the worker.
- Checks cover reserved names, control characters, normalized case collisions, file/folder conflicts, traversal, local and central header consistency, offsets, actual expansion size and checksums. Entries above 1 MiB and above a 200 to 1 expansion ratio are rejected.
- Single-volume ZIP with UTF-8 or ASCII paths, STORE or DEFLATE. DEFLATE extraction requires native raw decompression. Encrypted archives, ZIP64, symbolic links, split archives and self-extracting wrappers are unsupported. Nested archives remain ordinary files.

Run the dedicated synthetic checks with Node 22+ and Edge or CHROME.

```sh
node --test tests/file.test.cjs
node tests/compose-browser.cjs --productivity
```

## Smart Spreadsheet Compare

Open [Spreadsheet Toolkit](tools/spreadsheet-toolkit.html#compare) through the home search or Work hub. Choose previous and new files, then select **Read files**. Comparison runs in a dedicated local worker using the bundled SheetJS, JSZip and CSV protection helper. It does not read unsaved editor changes. Save edits first if you need to compare them.

1. Select the worksheet on each side. The first nonblank row supplies column names by default. Uncheck the header option for a headerless file. Unique names match after trimming and case folding. Unnamed columns match by position when both are unnamed.
2. Review the mapping. Pair renamed columns manually, skip irrelevant fields and check one or more mapped keys. Each new column can be used once. Only mapped columns enter the report.
3. Choose optional case and whitespace normalization, then compare. These options also affect keys. Whitespace normalization removes all whitespace. Numeric tolerance is absolute and applies only to values. Key components remain textual and preserve leading zeros.
4. Select a count or status, search and sort. The table shows 50 rows per page. Export all original results or the complete filtered selection in its current order. The changed-pairs field lists the numbered column pairs. Delta is new minus previous, including differences within tolerance.

Blank rows are ignored. Incomplete keys produce separate records. When either side has a duplicate key, every record in that group is reported separately. Counts include each ambiguous record once. Added rows occur only in the new sheet, missing rows only in the previous one.

### Data conventions and limits

- Use UTF-8 CSV with commas, semicolons or tabs. Quote separators, embedded quotes and line breaks. Numeric comparison accepts decimal points and scientific notation with up to 15 digits. Zero-padded codes stay textual. Use text cells for identifiers in Excel. Simple zero-padding number formats are also recognized.
- Excel calendar dates use the workbook date system and ISO date or date-time text without time zone conversion. Use matching ISO strings in CSV. Localized date strings remain literal. Formulas are compared as expressions without recalculation. XLSX reports write source values as strings and deltas as numbers. CSV reports quote fields and prefix risky formula-like strings with an apostrophe. Import CSV identifier columns as text or use XLSX to avoid automatic type inference.
- Maximum per file is 5 MiB. XLSX limits include 16 MiB expanded, 500 ZIP entries, 50 sheets and 350,000 combined cell, row, shared-string and merge records. Binary workbook parts are unsupported. Selected sheets allow 30,000 rows, 100 columns and 150,000 cells including headers, 32,767 characters per cell and 5 million characters per selected XLSX sheet.
- Reports allow 600,000 cells including headings. Filter or reduce the column mapping for larger reports. Each worker operation times out after 60 seconds. Cancel terminates the worker and resets the comparison. The service worker caches static assets only for this feature.

### Synthetic checks

Run from the repository root with Node 22+ and Edge or a Chromium executable specified via CHROME.

```sh
node --test tests/*.test.cjs
node tests/compose-browser.cjs --compare
node tests/compose-browser.cjs
node tests/site-audit.cjs
```

## Organic search and static action pages

See [SEO review and release checks](SEO-XAVERT.md). After editing the PDF, image, spreadsheet or file toolkit HTML, run `node scripts/actions.cjs` and commit the regenerated pages alongside the template. The static files work without a production build step. Run `node --test` to detect drift and `node tests/site-audit.cjs` to exercise new and legacy addresses.

## Italia Â· luoghi di nascita e codice fiscale

Nel toolkit ID inserisci la data, cerca il nome in uso alla nascita e, per gli
omonimi, seleziona la provincia storica o uno dei suggerimenti. EE limita la
ricerca agli Stati esteri. Un solo risultato esatto valido compila il codice.
Gli intervalli includono entrambi gli estremi. Il codice manuale sostituisce
la ricerca e viene controllato solo nel formato. Il calcolo produce un codice
teorico, anche con omocodia. La validazione formale resta indipendente
dall'archivio. Solo l'Agenzia delle Entrate puÃ² confermare l'attribuzione.
Le ricerche avvengono in memoria. La cache offline contiene i dati pubblici
e le risorse statiche. I collegamenti ufficiali sono facoltativi.

### Fonti e aggiornamento

Ministero dell'Interno, ANPR, revisione
[`649966b`](https://github.com/italia/anpr/tree/649966b55cc1c4f808366198c96d1dce738e6358).
Estratti, filtrati e convertiti da XAVERT sotto
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), indicata nella
[legenda dei comuni](https://github.com/italia/anpr/blob/master/src/archivi/ANPR_archivio_comuni_legenda.md)
e nella [licenza del repository](https://github.com/italia/anpr/blob/master/LICENSE)
per il foglio degli Stati.

- [Comuni](https://github.com/italia/anpr/raw/649966b55cc1c4f808366198c96d1dce738e6358/src/archivi/ANPR_archivio_comuni.csv)
  (`work/anpr.csv`). File modificato il 03/10/2023, ultimo DATAULTIMOAGG
  16/05/2023. Dal 17/03/1861, 7.901 record attivi e 11.451 cessati,
  inclusi 28 con codice ND esclusi dal calcolo automatico. Le date riguardano
  i singoli record amministrativi. Una cessazione puÃ² indicare anche una
  variazione di nome o provincia. La fine 9999-12-31 indica un intervallo
  aperto. Non sono garantite completezza storica e variazioni successive.
- [Stati esteri](https://github.com/italia/anpr/raw/649966b55cc1c4f808366198c96d1dce738e6358/src/_static/xlsx/tab_Stati_Esteri.xlsx)
  (`work/stati.xlsx`). File modificato l'11/03/2019. 196 righe con NASCITA=S
  e CODAT presente. L'intervallo comune 1900â€“9999 Ã¨ convenzionale. Per Stati
  cessati, confini mutati o dubbi controllare l'archivio dell'Agenzia.

Per rigenerare, salva i due file nei percorsi indicati e avvia
`python scripts/build-anpr.py` dalla radice. Lo script controlla SHA-256
e usa la libreria standard. Per nuove versioni ricontrollare licenza, schema,
date, codici mancanti e conteggi, aggiornare hash, avvisi e versione in
`sw.js`, poi eseguire `node --test` e `node tests/compose-browser.cjs --id`.

## Interface and navigation

See [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md) for the English interface, control patterns, editor shortcuts and accessibility checks. The site uses static HTML. In `scripts/catalog.json`, keep the stable filename key, the main category first in `groups`, and the original `legacy` filter. Use `en` for descriptions and `it` for local search aliases. Internal actions are indexed in `assets/js/index.js`. Ctrl+K focuses search.

Update category sections in `scripts/build-directory.py` and home metadata in `scripts/home.template`. Run `python scripts/build-directory.py` with Python 3.10 or later. Commit generated HTML with its source. Preserve existing links and update the sitemap for newly indexable pages.

### Toolkit navigation

Multifunction tool pages use the full-card operation menu. The shared card, routing and state layer is in `assets/js/toolkit-navigation.js`, with responsive styles in `assets/css/toolkit-navigation.css`. Native selectors remain the stable source of mode IDs. Their existing processing panels are reused. `data-converter.js` keeps visited conversion panels, inputs and selected files in memory during the page session. See the interface rules in [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md).

Use `node tests/compose-browser.cjs --navigation` to check card navigation, direct links, retained work and responsive layouts across 15 toolkits. Use `node scripts/screenshots.cjs --navigation` to update the light and dark captures for each toolkit. Use `node scripts/screenshots.cjs --footer` to update homepage, category, editor, Work, AI and legal footer captures. Run `node scripts/standardize-site-footer.cjs` after regenerating static pages.

## Compose PDF

The standalone editor uses `scripts/compose.template` and reuses the toolkit controls via `scripts/actions.cjs`. Its interaction layer is in `assets/js/compose-interactions.js`. The toolkit continues to use the original document geometry, import and export code without loading editor controls. Regenerate with `node scripts/actions.cjs` and check for drift with `node scripts/actions.cjs --check`.

Use `node scripts/screenshots.cjs --editor` for editor snapshots and touch emulation with a synthetic vector PDF. Use `node tests/compose-browser.cjs --editor` for keyboard, undo, snapping, bounds, geometry and preview comparisons. The original toolkit suite omits the flag.

### Regression checks

Run from the root with Node 24 and Edge. Set `CHROME` to use another Chromium executable.

```sh
node --test
node tests/compose-browser.cjs
node tests/compose-browser.cjs --editor
node tests/compose-browser.cjs --compare
node tests/compose-browser.cjs --productivity
node tests/compose-browser.cjs --id
node tests/site-audit.cjs
node tests/site-audit.cjs --cdn
node scripts/screenshots.cjs
node scripts/screenshots.cjs --editor
```

The audit checks both themes, seven widths and expanded headings. The CDN flag includes the production OCR language path in the test policy. The default run is local. [Screenshots](screenshots/README.md) include all categories and a sample of each tool pattern. The capture script also checks navigation after disconnecting its local HTTP server. Update `sw.js` when changing shell assets. Initial installation needs a connection. Additional tools and models can require a previous download.

## Mobile and installed app

The shared theme entry points load assets/js/mobile.js. At up to 768 CSS pixels, or in a short coarse-pointer landscape viewport, the app adds Home, Search, Saved and More. Home and Saved reuse the same local favorites and recent tools. Search uses the existing directory index. More includes the theme setting, Privacy, Terms and Contact. The legacy Work and AI pages remain available by URL. Their tools appear in the seven homepage categories and in search.

Open the site online first. The v43 service worker caches the mobile shell, categories and legal pages. Use Offline tools on Home before disconnecting. Additional models and language packs can require a first download. Files and editor sessions are not stored by the navigation layer.

See [Phase 3E](FASE-3E-COMPATIBILITA.md) for cross-browser, accessibility, OCR and precision checks and release limitations. Image tools produce still images. Unit conversion preserves whole numbers exactly for supported integer ratios. Fractional conversions use floating point.

Run `node scripts/screenshots.cjs --app` to capture seven views at 390 x 844 in both themes and check search, favorites and offline navigation. See [Home](screenshots/home-app-light.png), [Saved](screenshots/saved-app-light.png) and [Compose PDF](screenshots/compose-pdf-app-dark.png). The responsive audit includes 320, 375, 390, 430, 768, 1024, 1366 and 1920 px. Chromium emulation does not cover native iOS installation or keyboard behavior.

## Data integrity checks

Run `node --test` and `node tests/compose-browser.cjs --data` from the repository root with Node 24 and Edge or Chromium. The browser fixture uses synthetic files, intercepts downloads and simulates failures. It does not write user documents.

`assets/js/data-integrity.js` checks JSON keys per object after decoding escapes. Formatting and minification change only whitespace. Comparisons use exact decimal signatures when the browser provides the original number token. Older browsers refuse comparisons that could round values. Converters block unsafe numbers and ambiguous table shapes. Use quoted strings for identifiers and exact decimal text. CSV and JSON file imports expect UTF-8.

See [Phase 3A findings and limits](FASE-3A-INTEGRITA.md) for coverage, compatibility and known limitations.

## Large files and resource use

Run `node scripts/bench-merge.cjs` on an idle machine with enough free memory. This runs 18 isolated Node processes sequentially, including 100 MiB of synthetic PDF input. Each JSON line records time, process peak RSS and memory samples. Output verification runs after measurement. The baseline reproduces the merge loop at `a7c2c5a`. The current variant runs the same merge function used by the local worker.

Run `node --test`, `node tests/compose-browser.cjs --resources` and the existing browser suites. The resource fixture exercises repeated edits, cancellation and cleanup with deterministic substitutes for model inference. See [Phase 3B measurements and limitations](FASE-3B-PRESTAZIONI.md) and [raw measurements](benchmarks/phase3b-merge.jsonl).

## Dependency and privacy checks

See [Phase 3D](FASE-3D-SICUREZZA.md) and [the inventory](DEPENDENCIES.json).
Run `node scripts/dependencies.cjs` to compare installed assets with the reviewed
snapshot. After checking upstream provenance and licenses, regenerate it with
`node scripts/dependencies.cjs --write` and review the diff. Change the cache
version when updating resources. Run `node --test`, both site audits and
`node scripts/bench-pwa.cjs --security` before release. Never add personal
documents or credentials to a fixture.

## Reusable application base

The [Phase 3F guide](FASE-3F-ARCHITETTURA.md) describes the standalone [portable example](portable/), supported APIs, project settings and update checks. Edit `portable/shell.js`, `portable/files.js` and `scripts/site.json` before running `node scripts/platform.cjs --write`. The marked sections of theme.js and utils.js are generated. Run `node scripts/platform.cjs` to check for drift.
