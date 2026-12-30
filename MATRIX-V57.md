# Xavert v57 · Verification matrix

All 80 active historical URLs are listed below. The automated site audit records button activation, observed UI changes, validation messages and intercepted downloads. A changed interface or a nonempty file alone does not establish semantic correctness. Dedicated cases are noted separately. For aliases, successful engine regressions and route checks are separate pieces of evidence. A blank export count means that the site audit did not intercept a download on that route.

| Active URL | Observed action or check | Downloads | Additional coverage |
|---|---|---:|---|
| [pdf-toolkit](tools/pdf-toolkit.html) | Direct entry and navigation |  | Merge, page order, crop dimensions, signature, redaction, OCR, conversion and ZIP output |
| [compose-pdf](tools/compose-pdf.html) | Direct entry and navigation |  | A4 and custom layout, imports, PDF export, undo and cancellation · Shared operation pdf-toolkit/compose |
| [pdf-workspace](tools/pdf-workspace.html) | xw-apply · UI changed | 1 | Rotate, export and reopen PDF · Output inspected by audit |
| [word-toolkit](tools/word-toolkit.html) | processBtn · UI changed | 1 | Synthetic DOCX extraction and seven views |
| [international-tax-toolkit](tools/international-tax-toolkit.html) | Direct entry and navigation |  | Italian calculation, check and decode, CSV and XLSX verification |
| [id-administrative](tools/id-administrative.html) | Direct entry and navigation |  | Document import, editing, privacy and export regression |
| [image-to-text-ocr](tools/image-to-text-ocr.html) | Direct entry and navigation |  | Synthetic recognition in three languages and two sizes |
| [markdown-editor](tools/markdown-editor.html) | updateBtn · UI changed | 1 |  |
| [word-character-counter](tools/word-character-counter.html) | analyzeBtn · UI changed |  |  |
| [text-toolkit](tools/text-toolkit.html) | counterBtn |  | Uppercase, whitespace removal, reuse and retained draft |
| [image-toolkit](tools/image-toolkit.html) | processBtn · UI changed | 1 | Resize, read output dimensions and reuse · Output inspected by audit |
| [image-redact-annotate](tools/image-redact-annotate.html) | processBtn · UI changed | 1 | Mask pixels checked in PNG, JPEG and WebP · Shared operation image-toolkit/redact · Output inspected by audit |
| [image-metadata-exif-cleaner](tools/image-metadata-exif-cleaner.html) | inspectBtn · UI changed | 1 | Output inspected by audit |
| [color-palette-extractor](tools/color-palette-extractor.html) | extractBtn · UI changed | 1 |  |
| [color-toolkit](tools/color-toolkit.html) | primaryBtn · UI changed |  |  |
| [favicon-generator](tools/favicon-generator.html) | generateBtn · UI changed | 1 | Output inspected by audit |
| [svg-toolkit](tools/svg-toolkit.html) | processBtn · UI changed | 1 |  |
| [file-toolkit](tools/file-toolkit.html) | Direct entry and navigation |  | Rename, original bytes, ZIP create/extract and cancellation |
| [zip-manager](tools/zip-manager.html) | Direct entry and navigation |  | Create, extract, cancel and reject unsafe entries · Shared operation file-toolkit/zip |
| [storage-cleaner](tools/storage-cleaner.html) | Direct entry and navigation |  | Synthetic scan, offline and cancellation tests |
| [bulk-rename](tools/bulk-rename.html) | Direct entry and navigation |  | Rename preview, duplicate prevention and byte preservation · Shared operation file-toolkit/rename |
| [file-hash-checker](tools/file-hash-checker.html) | generateBtn · UI changed | 1 |  |
| [base64-toolkit](tools/base64-toolkit.html) | encodeBtn · UI changed | 1 |  |
| [spreadsheet-toolkit](tools/spreadsheet-toolkit.html) | downloadXlsxBtn · UI changed | 2 | Example, sort, trim, deduplicate and export · Output inspected by audit |
| [smart-spreadsheet-compare](tools/smart-spreadsheet-compare.html) | Direct entry and navigation |  | Comparison, mapping, cancellation and exports · Shared operation spreadsheet-toolkit/compare |
| [csv-viewer-editor](tools/csv-viewer-editor.html) | Direct entry and navigation | 1 | Sample cell and exported CSV row checked · Output inspected by audit |
| [data-converter](tools/data-converter.html) | Convert to XLSX · UI changed | 1 | 53 data regression checks |
| [json-toolkit](tools/json-toolkit.html) | formatBtn · input validation | 1 | Malformed JSON rejection, comparison and format routes · Output inspected by audit |
| [xml-json-converter](tools/xml-json-converter.html) | xmlToJsonBtn · UI changed | 1 | Output inspected by audit |
| [yaml-json-converter](tools/yaml-json-converter.html) | convertBtn · UI changed | 1 | Output inspected by audit |
| [sql-formatter](tools/sql-formatter.html) | formatBtn · UI changed | 1 |  |
| [sql-minifier](tools/sql-minifier.html) | minifyBtn · UI changed | 1 |  |
| [date-time-toolkit](tools/date-time-toolkit.html) | Calculate Difference · UI changed |  |  |
| [unit-converter](tools/unit-converter.html) | convertBtn · UI changed |  |  |
| [qr-generator](tools/qr-generator.html) | generateBtn · UI changed | 1 | Output inspected by audit |
| [qr-code-scanner-reader](tools/qr-code-scanner-reader.html) | scanImageBtn | 1 | Decode synthetic QR text |
| [barcode-generator](tools/barcode-generator.html) | generateBtn · UI changed | 1 |  |
| [case-converter](tools/case-converter.html) | convertBtn · UI changed | 1 |  |
| [diff-checker](tools/diff-checker.html) | compareBtn · UI changed | 1 |  |
| [password-toolkit](tools/password-toolkit.html) | generatePasswordBtn · UI changed | 1 |  |
| [lorem-ipsum-generator](tools/lorem-ipsum-generator.html) | generateBtn · UI changed | 1 |  |
| [hash-generator](tools/hash-generator.html) | generateBtn · UI changed | 1 |  |
| [jwt-decoder](tools/jwt-decoder.html) | decodeBtn · UI changed | 1 | Output inspected by audit |
| [jwt-generator](tools/jwt-generator.html) | generateBtn | 1 |  |
| [http-header-analyzer](tools/http-header-analyzer.html) | analyzeBtn · UI changed | 1 |  |
| [ai-brief-builder](tools/ai-brief-builder.html) | buildBriefBtn · UI changed | 1 | Three template input checks |
| [ai-response-reviewer](tools/ai-response-reviewer.html) | reviewBtn · UI changed | 1 | Three review samples and six result sections |
| [xml-formatter-validator](tools/xml-formatter-validator.html) | formatBtn · UI changed | 1 |  |
| [meta-tag-generator](tools/meta-tag-generator.html) | generateBtn · UI changed | 1 |  |
| [open-graph-generator](tools/open-graph-generator.html) | generateBtn · UI changed | 1 |  |
| [markup-generator](tools/markup-generator.html) | generateBtn · UI changed | 1 |  |
| [robots-generator](tools/robots-generator.html) | generateBtn · UI changed | 1 |  |
| [sitemap-generator](tools/sitemap-generator.html) | generateBtn · UI changed | 1 |  |
| [css-minifier](tools/css-minifier.html) | minifyBtn · UI changed | 1 |  |
| [html-minifier](tools/html-minifier.html) | minifyBtn · UI changed | 1 |  |
| [javascript-formatter-minifier](tools/javascript-formatter-minifier.html) | processBtn · UI changed | 1 |  |
| [cron-expression-generator](tools/cron-expression-generator.html) | generate-cron · UI changed | 1 |  |
| [htaccess-generator](tools/htaccess-generator.html) | generateBtn · UI changed | 1 |  |
| [env-generator](tools/env-generator.html) | Generate .ENV · UI changed | 1 |  |
| [regex-tester](tools/regex-tester.html) | Direct entry and navigation |  | Substitution of two with three checked |
| [html-entity-encoder-decoder](tools/html-entity-encoder-decoder.html) | encodeBtn · UI changed | 1 |  |
| [uuid-generator](tools/uuid-generator.html) | generateBtn · UI changed | 1 |  |
| [url-toolkit](tools/url-toolkit.html) | primaryBtn · UI changed | 1 |  |
| [user-agent-parser](tools/user-agent-parser.html) | parseBtn · UI changed | 1 |  |
| [unix-timestamp-converter](tools/unix-timestamp-converter.html) | convertBtn · UI changed | 1 |  |
| [merge-pdf](tools/merge-pdf.html) | mergeBtn · input validation |  | Shared operation pdf-toolkit/merge |
| [split-pdf](tools/split-pdf.html) | splitBtn · input validation |  | Shared operation pdf-toolkit/split |
| [compress-pdf](tools/compress-pdf.html) | compressBtn · input validation |  | Shared operation pdf-toolkit/compress |
| [pdf-to-jpg](tools/pdf-to-jpg.html) | pdfToJpgBtn · input validation |  | Shared operation pdf-toolkit/pdfjpg |
| [resize-image](tools/resize-image.html) | processBtn · input validation |  | Shared operation image-toolkit/resize |
| [compress-image](tools/compress-image.html) | processBtn · input validation |  | Shared operation image-toolkit/compress |
| [convert-image](tools/convert-image.html) | processBtn · input validation |  | PNG conversion in release test · Shared operation image-toolkit/convert |
| [csv-to-excel](tools/csv-to-excel.html) | Convert to XLSX · input validation |  | Shared operation data-converter/csvxlsx |
| [excel-to-csv](tools/excel-to-csv.html) | Convert to CSV · input validation |  | Shared operation data-converter/xlsxcsv |
| [format-json](tools/format-json.html) | formatBtn · UI changed | 1 | Shared operation json-toolkit/format · Output inspected by audit |
| [compare-json](tools/compare-json.html) | Direct entry and navigation |  | Both changed numeric values and key checked · Shared operation json-toolkit/compare |
| [password-generator](tools/password-generator.html) | generatePasswordBtn · UI changed | 1 | Shared operation password-toolkit/generator |
| [encode-url](tools/encode-url.html) | primaryBtn · UI changed | 1 | Shared operation url-toolkit/encode |
| [decode-url](tools/decode-url.html) | primaryBtn · UI changed | 1 | Shared operation url-toolkit/decode |
| [age-calculator](tools/age-calculator.html) | Calculate Age · UI changed |  | Shared operation date-time-toolkit/age |
