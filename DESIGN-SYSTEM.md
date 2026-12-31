# Xavert design system

## Workspaces in v57

The eight home destinations use a single semantic link per card. The icon is decorative and the title and description are real text. Use the original coral X once, followed by AVERT. The accessible name is Xavert. Keep the brand outside translated content. On light backgrounds use navy for the letters. On dark backgrounds use white.

The workspace palette is defined in scripts/workspace-colors.css. Use the same SVG path from scripts/workspaces.json in the card and the operation selector. A current operation has aria-current, stronger text and a tinted background. The active state remains recognizable without color. Wrap long labels, use logical spacing and keep targets at least 44 CSS pixels high. On narrow screens the selector uses native details and summary. The operation area follows it in reading order. Keep the global navigation independent of this selector.

Desktop navigation stays beside the editor when at least 1060 CSS pixels are available to the layout. The global navigation and browser zoom can reduce that space. The operation list scrolls independently and includes a filter for more than twelve entries. Essential controls stay outside collapsed panels. AppShell.disclosure preserves field nodes and reveals them on validation errors.

## Reusing the components

- The workspace-card template in portable/index.html takes the route, optional legacy anchors, display name, summary and decorative SVG. Use trusted configuration for paths and escape visible text.
- portable/workspace.js accepts a spaces map, route metadata, an alias map and a loader for the operation records. Each space contains a title, description, SVG path and ordered engine keys. Its first key supplies the direct home URL. The optional workspaceAdapter exposes engine, fixed, current() and navigate(key). Dispatch workspacechange after updating a panel.
- portable/workspace.css holds layout and controls. Set --space-color per theme in the host. portable/shell.js provides theme, navigation, dialogs, disclosure, history and bookmarks. portable/files.js provides file handling and progress. connectInputs is an example of opt-in transfer between compatible fields. Adapt its selectors for another project.
- scripts/site.json owns the name, support address, theme key and cache namespace. scripts/catalog.json retains the historical search vocabulary. Every active slug must have a route or an operation alias. The generator rejects missing entries and suspended destinations.

## Regenerating a release

Run python scripts/build-directory.py, node scripts/platform.cjs --write and node scripts/actions.cjs --check. Regenerate PNGs with node scripts/brand.cjs only in an existing QA environment with sharp. This package is absent from the shipped runtime. Update application hashes with node scripts/dependencies.cjs --write and the allowlist with node scripts/update-inventory.cjs --write. Stage newly allowed assets before adding them to the inventory. Build in an empty output directory using node scripts/production.cjs. Run node --test tests/*.test.cjs and the browser suites in AUDIT-V57.md. Keep generated screenshots out of the public inventory.


## Directory and tool copy

Use short English verbs for tasks. The search prompt is "Find a tool or task". Keep suspended entries in the source catalog only. Hide them from browsing, saved suggestions and search until verified. In scripts/catalog.json, use title for the visible name, previous for a historical name, summary for the short card description and en for the full search text. Keep existing aliases, route keys and metadata. Describe the result or the next choice in a sentence. Match button labels in instructions and name the action that failed in error messages.

Define a dedicated 24 by 24 SVG path for each tool in scripts/build-directory.py. Directory and category cards share the same decorative icon and use the title as the accessible name of the task. Use rounded strokes, logical spacing and wrapping headings. Desktop category cards use a 12 px radius. Let advanced editors keep their workspace widths.

## Compact workspaces in v54

Keep the first input, file picker or operation menu near the page title. Use the shared rules in directory.css for the catalog, toolkit-navigation.css for operation menus and theme.css for forms. In hub.css let AI and Work cards grow with their content. Check long translated titles before reducing spacing further.

Keep buttons at least 44 CSS pixels high in tool cards. Group optional settings in native disclosures. Leave required fields and file inputs visible. Move supporting instructions once, preserving the original controls and their state across viewport changes. Keep redundant section headings available to assistive technology.

In OCR, keep the selected languages visible when settings are closed. Show Replace only after loading an image. At 900 CSS pixels and above, place the preview beside the extracted text when results are available. Stack them on narrow screens.

See the [v54 comparisons and checks](RELEASE-NOTES.md#v54).

## Browser verification

Run node scripts/screenshots.cjs --landing to check fresh navigation, desktop CSS zoom at 200% and dark footer text contrast after transitions. Keep the link background opaque with a text contrast ratio of at least 4.5 to 1. Leave section anchors and history restoration to the browser. The screenshot runner waits for fonts, animation frames and active CSS transitions before capture. Run the mobile, app, operations, footer, headers and international modes alongside the default capture.

## Shared header and navigation

Load `assets/js/theme.js` in the head on every page. It loads `assets/css/site-header.css`, applies the stored preference before paint and mounts one `#top.site-header` in normal flow. Directory pages keep only the static brand link for the initial HTML. Keep the 36 px mark on the inline start of the centered 92% rail (maximum 1112 px). The minimum row height is 70 px on desktop and 56 px on mobile. Let translations wrap. The brand stays untranslated.

Keep the brand and the current tool?s favorite star in the scrolling header. Mount `AppShell.navigation` from `portable/shell.js` after the header. Reserve 64 px at the inline start for a fixed vertical navigation bar. Mirror it in RTL. Use 44 px square controls with 14 px corners, a single border, an accessible name, a tooltip and a visible focus ring. Home marks the current directory with `aria-current="page"`. Search focuses the directory field on Home and opens universal search elsewhere. Keep direct operation routes and confirm before leaving edited work. The sun/moon toggle and the optional favorite star expose their state with `aria-pressed`.

At widths up to 768 px and in coarse-pointer landscape up to 540 px high, release the full width and use the measured bottom dock. Keep Home, Search, Saved and More. Keep the star visible in the header. More contains Settings and footer links. Preserve the tool return link to its category, the seven category tiles on Home and direct access to Work and AI tools without linking to their hubs.

Use `xavert-home-theme-v1` for both directory and tool views. Without a stored choice follow the system setting. Run `node scripts/screenshots.cjs --headers` for the desktop/mobile sweep and six screenshots, and `node scripts/screenshots.cjs --international --check` for translation, RTL and offline checks.


## Language and content

Write the interface, errors, accessible names, titles, metadata and generated report headings in English. Use `lang="en"`. The search index may include aliases in other languages. Keep data such as filenames, OCR output, official names, file formats and imported text unchanged. A source document may have a required language or format. Describe it explicitly.

Use a short action and its object, for example **Download PDF**. Name a control by what changes. Always include the unit beside the number, including in compact views. Use **Width (mm)**, **Rotation (°)** and **Crop margins (%)**. Explain unfamiliar acronyms in adjacent help. Keep one page heading and one concise description. Put examples, limitations and extra instructions in a labelled disclosure. Keep irreversible consequences visible before an action.

Keep copy in the source template, catalog or a named set of messages. Use stable IDs and option values for program logic. Use complete messages with named parameters for new translations. Avoid splitting a sentence across unrelated controls. Allow natural wrapping, flexible height and expansion of translated text. Restrict `translate="no"` to content that must stay exact. Avoid using generated CSS content for meaningful labels.

## Page patterns

- **Directory** uses the XAVERT mark, central search, All tools and seven category cards. Each category links to named tasks with one concrete description. Use a single link for the card. Group long lists under descriptive headings.
- **Single task** presents input, the primary action, feedback, result and download in reading order. Keep the action close to the fields. Avoid a sidebar for a short form.
- **Toolkit** opens to a grouped operation menu with a single target covering each card. Every card has an icon, a plain-language name and a short description. Selecting a card opens the existing panel. The operation bar provides a clear return to all choices. Keep the original operation selector as a hidden, programmatic source for stable keys, deep links and existing handlers. Do not duplicate processing panels. Preserve inputs and results when switching. Confirm before discarding a result, and keep direct routes and fragments working.
- **Editor** reserves a row for commands, a document list, a central preview and a property panel. On narrow screens wrap commands, use compact document navigation and collapsible properties. Scroll long panels inside their boundaries. Keep the preview independent of the output geometry. The standalone Compose PDF page is the reference.

Provide a home link and a category return link. For tools in several categories prefer the referring local category if it is valid. Use the primary category for direct visits. Preserve public URLs, fragments, canonical links and structured data.

## Shared footer

Every public XAVERT page, including the directory, categories, tools, editors, Work, AI and legal pages, ends with the same compact footer. It contains three link buttons: **Privacy**, **Terms** and **Contact**. Keep the existing privacy and terms destinations and the support email address. Pair each familiar line icon with visible text. Mark decorative icons as hidden from assistive technology.

Use the shared `assets/css/site-footer.css` tokens and classes. Keep the footer in normal document flow, compact, responsive and theme-aware. Show a clear hover treatment and a high-contrast keyboard focus ring. Respect reduced motion and safe-area insets. Do not make the footer fixed or sticky, and do not let it cover editor controls or previews.

Size each footer button from its icon and label together. Use a wrapping row and nonshrinking items. Give the label its intrinsic minimum width and normal line breaking. Move the entire button to the next line before wrapping a phrase. Avoid inherited anywhere wrapping, letter splitting, fixed widths and ellipses.

Category tool cards use one consistent line icon, a short action-focused name and a concrete description. Keep card heights balanced within each group, allow text to wrap naturally and preserve generous touch targets. Choose icons by task and use the same icon for the same function wherever it appears.

## Visual primitives

Use the system sans-serif stack. Keep body text near 16 px and compact labels at least 14 px where space permits. Use fluid headings, 8–16 px gaps and 16–24 px panel padding. Prefer whitespace and a single border to nested cards. Keep the brand mark in the header. Reserve icons for actions with familiar meanings and give icon-only buttons a text alternative. Avoid decorative badges and duplicate logos.

| Role | Light | Dark |
| --- | --- | --- |
| Canvas | #f6f8fc | #111a2a |
| Surface | #ffffff | #1b2638 |
| Text | #112b55 | #f1f5f9 |
| Secondary text | #50617a | #c1ccdc |
| Links and focus | #174eae | #99cdff |
| Primary action | White on #174eae | White on #174eae |

Use the shared theme tokens in `assets/css/theme.css`, directory styles in `assets/css/directory.css` and editor primitives in `assets/css/editor.css`. The editor uses a separate preview surface so white paper stays white in dark mode. Use text plus colour for warnings. Use secondary buttons for reversible changes and clear names for destructive commands.

## Operation navigation

Use stable operation IDs from the existing selector. Keep card titles and descriptions in the native English source. Group large menus by the task people want to complete. Pair a familiar line icon with every title and description. Make the whole card a button. Provide visible focus, a 44 px minimum target, arrow-key browsing through normal document navigation, and a labelled return action. Open the selected operation without another confirmation step. Back and forward browser navigation must restore the menu state.

Do not clear one operation when opening another. Retain inputs, files and results for the current page view so the user can return and continue. Async work may finish while its panel is hidden. Ask before changing operation if the current result would be lost. Keep file size and page limits visible in the relevant operation.

Toolkit mode panels and operation cards must remain one-to-one. Existing deep links such as `?tool=compose`, `?tool=redact`, `?tool=zip` and fragments such as `#compare` or `#workspace-title` should open the matching operation directly. Single-purpose pages should not show a menu. Secondary settings inside an operation stay native controls.

## Interaction and accessibility

- Prefer native buttons, labels, fields and disclosures. Target 44 px controls. Maintain visible focus, logical tab order and an accessible name for each control. Preserve the browser's own text editing shortcuts.
- Pair drop targets with a file picker. Explain supported formats, size limits and where files are processed. Use a live status for progress and outcomes. Explain what failed and how to recover. Keep cancel available during long operations.
- Support keyboard alternatives to gestures. In Compose PDF use arrows to move by 1 mm, Shift and arrows for 0.1 mm, and arrow keys on handles for size and rotation. Use Control or Command with Z to undo, Shift with Z or Control with Y to redo. Use Pan and arrows to move the viewport.
- Fit shows the complete sheet. 100% uses 96 CSS pixels per inch and does not calibrate a physical monitor. Keep geometry in millimetres. Round for display only. Do not copy selection handles, guides or warning graphics into output.
- Confirm clearing all files. Keep undo state in memory only. Compose retains up to 50 document edits since the latest successful import. Undo can restore removed items. Clearing releases document references and history.
- Keep processing local. Do not persist document contents, names or preview data in analytics, browser storage or the service worker cache. Use synthetic fixtures for tests and screenshots.

## Release checks

Regenerate the directory with `python scripts/build-directory.py` and standalone operations with `node scripts/actions.cjs`. Update the shell cache version when assets change. Run the tests listed in the README. Check both themes at 320, 375, 390, 768, 1024, 1366 and 1920 CSS pixels. Exercise translated headings, scrolling, focus, touch, downloads, invalid input, cancellation and offline use. Automated checks supplement manual screen reader and device testing.

## Mobile navigation and editing

Use the shared mobile stylesheet only while the matching viewport is active. Restore the original document order and controls on exit. Keep existing category URLs, tool query parameters, canonical links and history behavior. Home fragments #search and #saved reuse the directory and browser storage. The More dialog uses native focus management and a visible Close button.

Reserve the measured dock height including the bottom safe inset, with 64 px plus the inset as the initial fallback and another 12 px of scroll padding for focus. Keep toasts above the dock. Respect top and side insets in landscape. Hide the dock when an editable field has focus and the visual viewport shrinks by more than 100 CSS pixels at normal scale. Restore it when the keyboard closes, even if focus stays in the field.

Use 44 px touch targets, 16 px focused fields and visible text beside action icons. Keep theme selection in More on mobile. Keep the accessible name and pressed state. Respect reduced motion. Keep seven category tiles in two columns with the last tile spanning both columns and preserve category accents.

Hide the entire installation disclosure in standalone, minimal UI and window controls overlay modes, on iOS standalone launches and after installation. Keep browser instructions available when a native prompt is unavailable.

Toolkits with at least five operations offer a local filter. Named groups use native disclosures and expand on matching searches. Compose PDF puts the sheet preview before the sheet list and keeps the existing collapsible property sections. Check both themes, long headings, landscape, touch dragging, keyboard focus and the offline shell before release.

### Mobile workspaces

Keep the category link in the shared header and the tool name above the work area. For simple tools, lead with the input and keep the main action close to it. Group optional settings in native disclosures. Keep required inputs visible. On toolkit pages, show the selected operation next to All operations and avoid repeating it inside the panel. Keep output, copy and download controls together. Preserve native focus order by moving existing controls and restoring their positions on exit from mobile layout.

Give editors room for the preview and keep export actions in reach. File pickers that show filenames need a full row on small screens. Allow the footer to wrap whole buttons according to their translated content. Keep each icon next to its label and allow long phrases to wrap at spaces.

Run `node scripts/screenshots.cjs --mobile` for all tool pages and `node scripts/screenshots.cjs --operations` for the first operation in each toolkit at 390 × 844 in both themes. Run `node scripts/screenshots.cjs --app` in current Edge to exercise the mobile views, footer, simulated keyboard and standalone state, rotation, safe insets and reachability at the end of the page. Verify native keyboard dismissal, translation, rotation and installed launches separately on physical iOS and Android devices.

## International use

Use plain international English and sentence case for actions. Describe what happens and what the action affects. Prefer "Download text file" to a format abbreviation alone. Explain unfamiliar terms in nearby text. Keep instructions, errors, headings and button labels available to browser translation. Protect only exact tokens such as a brand, code fragment, keyboard combination, file identifier or technical format. Never disable translation on a form or page.

Support a doubling of label length, compound words and scripts with different line breaking rules. Use logical margins, padding and alignment. Allow buttons and navigation rows to grow. Mirror directional navigation indicators in RTL, while keeping code, file bytes, formulas, numeric input contracts and image coordinates independent of reading direction. Use automatic direction for free text. Treat normalization as a search-only transformation. Format numbers for display with Intl when appropriate. Keep the underlying number, export precision and machine-readable syntax separate from that display string.

## Direct navigation

The directory reads tool names from crawlable links. The homepage and toolkit menus share the operation catalog in `assets/js/toolkit-navigation.js`. Add operations there with a stable key, English name and description. Keep previous names and search terms in `assets/js/index.js`. Preserve existing standalone editors and use `?tool=` with the native key for selectable modes. Opening a result selects a panel without processing a file or executing a command.

Keep one inline combobox on the homepage. Omit the visible shortcut hint. Ctrl+K, Command+K and / outside text entry reach search. On internal pages the magnifier and mobile Search tab open the same native dialog above the current workspace. Escape restores focus. Use a 520 px maximum panel width, 16 px padding and 44 px controls. Keep the results scrollable, allow translated titles to wrap and use automatic input direction.

On first use, `header-search.js` reads the cached directory links and shares the homepage engine and operation catalog. Keep these assets in the PWA shell. Confirm before leaving a tool after edits or file input. Cancel preserves the workspace. Run `node scripts/screenshots.cjs --search` to check keyboard, direct routes, edits, RTL and offline search and refresh the dialog captures.

Typing updates the list only. A pointer selection or Arrow keys and Enter open the chosen destination. Enter alone requires a unique exact name, alias or equivalent word order. A single partial match stays visible for selection. Keep ambiguous choices visible, respect Escape and ignore composition events. Keep focus on the combobox and maintain its expanded and active option states. Search must work equally on desktop, touch and an installed app.

Keep conversion direction explicit. JPG, JPEG and PNG to PDF use Images to PDF. PDF to JPEG uses the published PDF to JPG page. Compare PDF files opens Compare PDFs. For repeated titles, include the parent name to select a specific operation, for example “PDF Workspace Rotate pages”. Define each route once per alias table. Run `node --test tests/search.test.cjs` after catalog changes.

Size footer buttons from their labels and wrap whole buttons first. Allow phrases to break at spaces and keep translation wrappers inline. Check nested translation markup, RTL and enlarged text in both themes. Append `--check` to the screenshot commands to run assertions without replacing reference images. When updating the PWA shell, seed the preceding cache in the international fixture and verify its removal and offline navigation.

## Reusable components

| Component | Source and integration contract |
| --- | --- |
| Search combobox and operation catalog | `index.js` and `toolkit-navigation.js` share stable destinations. Keep local metadata separate from the UI language and native selectors. |
| Responsive navigation | `mobile.js` and `mobile.css` manage viewport changes, dock measurement, focus and reversible disclosure groups. Keep original input nodes and restore document order. |
| Footer | `site-footer.css` and `scripts/standardize-site-footer.cjs` share accessible icon and label markup. Supply project links and theme tokens. |
| Installation and offline navigation | `pwa-install.js` and `sw.js` use a versioned cache and a local offline page. Reuse a cached base page for a mode only when the query selects a client-side view of the same static HTML. Never store user inputs in search metadata or cache keys. |

Keep these components in this project. Reuse their contracts and regression fixtures without introducing a framework or a remote translation service.

### Direct access from search engines

Give a task a permanent URL only when it provides a distinct workflow with useful guidance and working controls on entry. Keep spelling variants and synonyms in search. Preserve historical toolkit URLs and mode keys. Link the preferred page from the directory, category and parent toolkit with ordinary anchors. Include only the clean canonical URL in the sitemap for each published task.

For new tasks set `operation` to the existing toolkit slug and mode key separated by a slash in `scripts/catalog.json`. Supply a unique English title, description and practical guide. Generate the directory and run `node scripts/actions.cjs` to reuse the parent controls and scripts. Update the offline shell and sitemap. Verify generation with `node scripts/actions.cjs --check`, run the SEO tests and check direct loads and legacy links in the browser audit.

Run `node scripts/screenshots.cjs --international` in Edge with a fresh profile. Test both themes from 320 to 1920 CSS pixels including landscape, doubled labels, German compounds, Japanese, Arabic and Hebrew, direct navigation, cache replacement and offline operation selection. The fixture changes DOM text temporarily. Confirm browser translation and text scaling separately in Safari on a physical iPhone.

## International English

Use the [permanent glossary](GLOSSARY.md) for all new interface copy. Write complete messages with a clear action and object. Keep headings, accessible names, search, favorites, metadata, generated pages and dynamic states consistent. Preserve identifiers, file extensions, URL keys and legacy search names.

Run `node --test tests/terminology.test.cjs tests/search.test.cjs` after copy changes. Regenerate the directory and action pages from their sources. Update the shell cache and its migration fixture together. Run `node scripts/screenshots.cjs --international --check` and `node scripts/screenshots.cjs --storage --check`. Record real page translations separately from installed browser model output, DOM substitutions and layout tests.

## Free up storage space

Use numbered headings for Import files, Review results and Files to review. Category buttons show a count and total size with a pressed state. Show the estimated space users could free up separately. Never sum overlapping categories. Keep advanced controls in a native disclosure and pair the recommended photo border with a visible text label.

Use stable category keys and explicit option values, including file types and sort order. Keep native English labels translatable. Isolate filenames with bidirectional markup and preserve identifiers and technical units. Allow wrapped labels in both directions. Use a native dialog for local comparisons with keyboard focus and a visible close control. Check long translated samples, the footer, dark mode and narrow screens with the Storage browser fixture.

## Contact XAVERT

Use the support mailto link in every site footer and in More. The shared theme loader imports `assets/js/contact.js`. Keep the modal rules in `assets/css/site-footer.css` and both files in the service worker shell. Without JavaScript the footer still opens the mail link.

Use a native modal dialog with a labelled close button. Close More first and return focus to its button on dismissal. Keep the address selectable, left to right and excluded from translation. Allow translated labels to wrap between words. Use the shared light and dark colors, visible keyboard focus and a scrollable panel at high zoom.

Announce copy results in a status region. Select the address for manual copying when clipboard access fails. Keep **Copy email** as the only action beside Close. Omit mail app instructions. Leave 16px above the address and 10px below it. Add 10px above the status only when it contains feedback. Offline users can read or copy the address. The site never sends or queues email.

Run `node scripts/screenshots.cjs --contact` to refresh desktop and mobile captures in both themes. Add `--check` to skip writing images.

## Saved tools

Use Home, Search, Saved (bookmark) and the theme toggle in that order on desktop. The bookmark and the mobile Saved tab open the same native dialog without changing pages. Support old links to `/#saved`. Use a filled star and `aria-pressed` for favorites. Keep the star separate from navigation.

Show Favorites and Recently used with separate empty messages. Remove affects only favorites. Clear recent tools leaves favorites intact. Return focus to the opener on Escape or Close. Confirm navigation away from active editors. Keep the dialog scrollable, allow labels to wrap and use logical spacing in both directions.

`AppShell.savedTools` accepts a trusted catalog, local storage keys and an optional star. XAVERT keeps `xavert-favs-v1` and `xavert-recent-v1` (12 recent tools). Only catalog entries can become links. Run `node scripts/platform.cjs --write` after catalog or shared component changes. Cache v47 includes the panel and catalog for offline use.

## Tax ID and search · v53

Use one country menu with local flags and an integrated search field.
Show Calculate, Check and Decode only when supported. Keep batch tools and
Belfiore details collapsible. Use Last name, First name (all first names),
Date of birth, Sex and Place of birth. Resolve unique exact matches by date.
Offer choices for ambiguous names. Use a green Privacy and security icon on
a tinted surface in both home themes.

Keep Tax ID in Everyday tools. Retain its historical URL and saved identity.
Use neutral text for calculations and information, green for formal passes,
amber for format-only or partial checks and red for failures and mismatches.
Label each outcome in words, including in batch tables. Show compatibility
separately from the checksum. Search aliases never supply interface copy.

ID document tools owns document copies and OCR.
Its historical #italia link opens the Italian selection in Tax ID.
Use the same normalized search index on the home page and in the shell.
Exact aliases may open one operation. Show choices for conflicting routes.
Country search uses Intl.DisplayNames and ISO codes offline. These names are
lookup terms only. Keep UI labels, status text and report headings available
to the browser translator. Apply translate="no" to individual identifiers,
personal values and imported cells. Never apply it to a whole results table.
Retain local flags and the green shield. It identifies sources and does not
indicate official assignment.

## Compact layouts in v55

Use auto-fill for tool and operation grids. Reserve empty columns when a
group has few items. Start at 14.5rem per track, capped at the available
width on small screens. Allow more space for localized text. Use an 8px
gutter, a 30px icon box, a 1px border, 12px corners and 10px padding.
The 5.75rem minimum drops to 5rem on short desktops. Allow text to grow. Match heights within
each category group and within each row of operations. Portable navigation
uses the same track behavior with a 13rem minimum for text links.

Follow the OCR workflow. Keep input, main action and output together.
On wide screens, place generated markup alongside its fields. At short
desktop heights, reduce the initial editor height and preserve resizing.
Never collapse a primary action, required field or file input. Keep palette
size next to extraction. Use native details for indexing, sharing, crawl
options and SQL formatting. Preserve labels, tab order and status messages.

Keep search aliases separate from display copy. Label unavailable tools
consistently in directory metadata and visible notices. A tax ID check
cannot establish ownership. Treat browser translation results, language
fixtures and direction changes as separate evidence.

Run `node tests/compatibility.cjs chromium --layout` with the existing QA
environment. Add `--shots` to capture representative desktop, tablet and
phone views. Check 1366 × 640 first, then 768 × 1024, 390 × 844,
320 × 640 RTL, 640 × 400 and a return to 1280 × 800. The 640px view
models reflow at twice the scale of a 1280px window.

## Navigation and operation layout in v59

Use one coral Back button at the inline start of the workspace heading. On other internal pages, place it with the page title. Keep the home page free of Back controls. Home, Search, Saved and the theme switch retain their positions. The button has a 44 × 44 CSS pixel target, an accessible name, a tooltip and a visible focus ring. Mirror the arrow for RTL.

Use the previous same-origin history entry when available. Older browsers use the same-origin referrer and the toolkit history marker. Direct visits fall back to Home. Keep navigation state free of document data. Use the browser's leave warning for work in progress. Browsers may suppress the warning before user interaction.

Show the active operation and a short description before its controls. Keep file restrictions beside the input and examples secondary. Place the PDF page editor link after the PDF controls. Use a native How it works disclosure for steps and About This Tool for reference content. End with Related tools when links remain outside the current workspace.

Edit the shared shell and workspace in `portable/`. Regenerate with `node scripts/platform.cjs --write` and `python scripts/build-directory.py`. Refresh both inventories with `node scripts/dependencies.cjs --write` followed by `node scripts/update-inventory.cjs --write`. Run `node tests/workspace-browser.cjs chromium --shots` for the light and dark screenshots at 1366, 768 and 390 CSS pixels in `screenshots/v59/`.

## Section headings in v56

Use one h2 per group in the expanded home directory and on category pages. The category supplies the accent and the home icon. On category pages, the first active tool supplies the group icon. A single ungrouped grid needs only its h1. Keep decorative SVGs hidden from screen readers. Use 1.16rem at weight 800, a 1.22 line height and a 0.45rem inline gap. Preserve 14px above and 6px below category headings. Keep the 1rem card title and omit vertical rules. Dark mode mixes the accent with white. Allow wrapping at narrow widths.

Set suspended to true in scripts/catalog.json to retain metadata while omitting links from generated grids, search and saved suggestions. Keep direct noindex notices, filter related links and check the production allowlist before reactivation. See [v56 verification](AUDIT-V56.md).
