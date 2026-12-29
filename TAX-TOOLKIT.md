# Tax ID

[Open the tool](tools/international-tax-toolkit.html). Open Advanced settings for batch validation. The canonical page covers all operations. Direct links use only the operation and a public rule key, for example `?tool=decode&country=PL`. Page titles and descriptions follow the active selection. Country selection leaves the interface language unchanged.

## Coverage on 2026-12-29

The [rule registry](assets/js/tax-rules.js) supplies the version, review date, algorithm, supported operations, limitations and institutional links shown in the page for each identifier. Version 1.0 supports individual and batch checks for every entry below.

| Key | Identifier | Scope |
| --- | --- | --- |
| IT | Individual codice fiscale | Calculate the ordinary candidate, decode components, compare supplied fields and validate the control letter including substitutions. The two-digit year leaves the century open. |
| IVA | Italian VAT | 11 digits and alternating checksum. This cannot identify an entity or distinguish a VAT registration from an identical numeric code. |
| ES | Personal DNI and NIE | Remainder modulo 23 and control letter. Excludes corporate identifiers. |
| PL | PESEL | Calendar components, encoded sex and weighted check digit. Compare date and sex. Some taxpayers require NIP instead. |
| BR | CPF | Both modulo 11 checks. Uniform sequences are excluded. |
| DE, FR, NL, PT | VAT | HMRC country formats only. No checksum, registration or VIES query. |
| CH | VAT | CHE format with IVA, TVA or MWST. No checksum. |
| GB | Individual or organisation UTR | Ten digits only. |
| US | Employer EIN | Nine digits only. Excludes SSN and ITIN checks. |
| IN | PAN | Series, holder category, initial, numeric range and final letter format only. |

Use the institutional links manually for official confirmation. The toolkit never asks for a candidate number from an issuing authority. Codes with a passing check can still be unassigned. A match with supplied details only means the encoded components agree.

The toolkit implements rules independently and links to the references. The only bundled geographic data is the existing [ANPR extract](README.md) under CC BY 4.0, with pinned inputs and hashes in [the archive builder](scripts/build-anpr.py). Municipality records are from 2023 and foreign states from 2019. Missing periods require independent verification. Homonymous records and possible historical names must be reviewed before selecting a code.

## Files and privacy

Work on a copy in memory. Use the first sheet, one row per identifier, up to 20 MiB, 128 columns, 100,000 data rows with a header and two million cells. Keep IDs as text to preserve leading zeroes. The reader uses displayed values, so prepare dates as YYYY-MM-DD. Formulas are never evaluated. Use plain values to avoid stale spreadsheet results.

Use Country (two-letter ISO code or English country name), ID, Type (Italian CF or VAT), Surname, Given names, Birth, Sex (M/F) and Belfiore code. Review the first five rows and column mapping. A missing country column applies the current selection. The Italian default treats an 11-digit value as VAT. Specify CF explicitly to avoid this inference. The report marks all repeated normalized identifiers. Distinct formally passing Italian variants with the same base are grouped separately. Neither flag establishes identity.

Exports include original ID values and the filtered results. CSV quotes fields and prefixes formula-like cells with an apostrophe. XLSX uses text cells. Clear stops the worker and discards the active document. Users control downloaded reports and clipboard contents. For offline use prepare the PWA resources while connected. Institutional links require a connection.

## Maintenance

Add a rule to the registry after verifying its authority, scope and reuse terms. A format-only rule uses the format helper. Add a check for a documented checksum, fields and a comparison method for decoded components, and calculate only where permitted. Update the reviewed date and version for the affected rule and add positive and negative fixtures in [the tests](tests/tax-toolkit.test.cjs). Refresh the application inventory and PWA release after script changes.

Local SVG flags come from flag-icons 7.3.2 (4x3). Each file includes the MIT notice.

## v50 maintenance

The country picker and imports share local region names from Intl.DisplayNames.
Use exact names for imports and prefixes or substrings in the picker.
Two-letter ISO codes are the portable option across engines. CSV must be UTF-8.
Before parsing an XLSX, the worker verifies ZIP paths, expansion and CRCs with
ZipTools.verifyOffice and a 64 MiB uncompressed budget. The input limit remains
20 MiB. These limits do not bound total browser memory during parsing or export.
Run node tests/tax-browser.cjs with the existing Playwright QA environment.
It uses synthetic data on loopback. Add --capture to save the desktop picker.
