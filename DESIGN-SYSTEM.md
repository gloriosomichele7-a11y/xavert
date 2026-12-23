# XAVERT design system

## Language and content

Write the interface, errors, accessible names, titles, metadata and generated report headings in English. Use `lang="en"`. The search index may include aliases in other languages. Keep data such as filenames, OCR output, official names, file formats and imported text unchanged. A source document may have a required language or format. Describe it explicitly.

Use a short action and its object, for example **Download PDF**. Name a control by what changes. Always include the unit beside the number, including in compact views. Use **Width (mm)**, **Rotation (°)** and **Crop margins (%)**. Explain unfamiliar acronyms in adjacent help. Keep one page heading and one concise description. Put examples, limitations and extra instructions in a labelled disclosure. Keep irreversible consequences visible before an action.

Keep copy in the source template, catalog or a named set of messages. Use stable IDs and option values for program logic. Use complete messages with named parameters for new translations. Avoid splitting a sentence across unrelated controls. Allow natural wrapping, flexible height and expansion of translated text. Restrict `translate="no"` to content that must stay exact. Avoid using generated CSS content for meaningful labels.

## Page patterns

- **Directory** uses the XAVERT mark, search, quick actions and seven category cards. Each category links to named tasks with one concrete description. Use a single link for the card. Group long lists under descriptive headings.
- **Single task** presents input, the primary action, feedback, result and download in reading order. Keep the action close to the fields. Avoid a sidebar for a short form.
- **Toolkit** opens to a grouped operation menu made of full-width clickable cards. Every card has an icon, a plain-language name and a short description. Selecting a card opens the existing panel. The operation bar provides a clear return to all choices. Keep the original operation selector as a hidden, programmatic source for stable keys, deep links and existing handlers. Do not duplicate processing panels. Preserve inputs and results when switching. Confirm before discarding a result, and keep direct routes and fragments working.
- **Editor** reserves a row for commands, a document list, a central preview and a property panel. On narrow screens wrap commands, use compact document navigation and collapsible properties. Scroll long panels inside their boundaries. Keep the preview independent of the output geometry. The standalone Compose PDF page is the reference.

Provide a home link and a category return link. For tools in several categories prefer the referring local category if it is valid. Use the primary category for direct visits. Preserve public URLs, fragments, canonical links and structured data.

## Shared footer

Every public XAVERT page, including the directory, categories, tools, editors, Work, AI and legal pages, ends with the same compact footer. It contains three link buttons: **Privacy**, **Terms** and **Contact**. Keep the existing privacy and terms destinations and the support email address. Pair each familiar line icon with visible text. Mark decorative icons as hidden from assistive technology.

Use the shared `assets/css/site-footer.css` tokens and classes. Keep the footer in normal document flow, compact, responsive and theme-aware. Show a clear hover treatment and a high-contrast keyboard focus ring. Respect reduced motion and safe-area insets. Do not make the footer fixed or sticky, and do not let it cover editor controls or previews.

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

Reserve 64 px plus the bottom safe inset for the dock and another 12 px of scroll padding for focus. Keep toasts above the dock. Respect top and side insets in landscape. Hide the dock when an editable field has focus and the visual viewport shrinks by more than 100 CSS pixels at normal scale. Restore it when the keyboard closes, even if focus stays in the field.

Use 44 px touch targets, 16 px focused fields and visible text beside action icons. Place the moon/sun theme toggle next to Save tool where the shared header is present. Keep the accessible name and pressed state. Use tinted shortcuts with native horizontal scrolling, proximity snapping and labelled previous and next buttons. Disable arrows at the limits and hide both when all links fit. Respect reduced motion. Keep seven category tiles in two columns with the last tile spanning both columns and preserve category accents.

Hide the entire installation disclosure in standalone, minimal UI and window controls overlay modes, on iOS standalone launches and after installation. Keep browser instructions available when a native prompt is unavailable.

Toolkits with at least five operations offer a local filter. Named groups use native disclosures and expand on matching searches. Compose PDF puts the sheet preview before the sheet list and keeps the existing collapsible property sections. Check both themes, long headings, landscape, touch dragging, keyboard focus and the offline shell before release.

### Mobile workspaces

Keep the category link in the shared header and the tool name above the work area. For simple tools, lead with the input and keep the main action close to it. Group optional settings in native disclosures. Keep required inputs visible. On toolkit pages, show the selected operation next to All operations and avoid repeating it inside the panel. Keep output, copy and download controls together. Preserve native focus order by moving existing controls and restoring their positions on exit from mobile layout.

Give editors room for the preview and keep export actions in reach. File pickers that show filenames need a full row on small screens. Allow the footer to wrap whole buttons according to their translated content. Keep each icon next to its label and allow long phrases to wrap at spaces.

Run `node scripts/screenshots.cjs --mobile` for all tool pages and `node scripts/screenshots.cjs --operations` for the first operation in each toolkit at 390 × 844 in both themes. Run `node scripts/screenshots.cjs --app` in current Edge to exercise the mobile views, footer, simulated keyboard and standalone state, rotation, safe insets and reachability at the end of the page. Verify native keyboard dismissal, translation, rotation and installed launches separately on physical iOS and Android devices.
