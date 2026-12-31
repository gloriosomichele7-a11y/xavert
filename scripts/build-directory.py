"""Generate the static, crawlable directory from scripts/catalog.json."""
from pathlib import Path
from html import escape
import json

root = Path(__file__).resolve().parents[1]
def read(file):
    return (root/file).read_text('utf-8-sig')

def write(file, content):
    (root/file).write_text(content.strip()+'\n', encoding='utf8', newline='\n')

catalog = json.loads(read('scripts/catalog.json'))
groups = [
    ('documenti','Documents and PDF','M5 3h9l5 5v13H5z M14 3v6h5 M9 13h6 M9 17h4'),
    ('foto','Photos and video','M3 4h18v16H3z M3 17l6-6 5 5 3-3 4 4 M16 8a1 1 0 1 0 .1 0'),
    ('file','Files and storage','M2 6q0-2 2-2h6l3 3h7q2 0 2 2v9q0 2-2 2H4q-2 0-2-2z M3 11h18'),
    ('dati','Excel and data','M3 4h18v16H3z M3 10h18 M3 15h18 M10 10v10'),
    ('utilita','Everyday tools','M12 2a10 10 0 1 0 .1 0 M12 7v5l4 2'),
    ('privacy','Privacy and security','M12 2l9 4v5q-1 7-9 11-8-4-9-11V6z M8 12l3 3 5-6'),
    ('sviluppo','Development','M7 7l-5 5 5 5 M17 7l5 5-5 5 M14 4l-4 16')
]

summaries = {
    'documenti': 'Combine PDFs, extract text and edit documents.',
    'foto': 'Crop and resize images, remove metadata and create color palettes.',
    'file': 'Create ZIP archives, rename files and check file integrity.',
    'dati': 'Compare spreadsheets and convert data between formats.',
    'utilita': 'Calculate intervals, convert units and create QR codes.',
    'privacy': 'Hide sensitive details, remove metadata and generate passwords.',
    'sviluppo': 'Format code, configure websites and prepare prompts.'
}
sections = {
    'documenti': [
        ('PDF', 'pdf-toolkit compose-pdf pdf-workspace'),
        ('Documents and records', 'word-toolkit id-administrative'),
        ('Text editing and OCR', 'image-to-text-ocr markdown-editor word-character-counter text-toolkit'),
    ],
    'foto': [
        ('Editing, privacy and text recognition', 'image-toolkit background-remover image-upscaler image-redact-annotate image-metadata-exif-cleaner image-to-text-ocr'),
        ('Storage', 'storage-cleaner'),
        ('Color and graphics', 'color-palette-extractor color-toolkit favicon-generator svg-toolkit'),
    ],
    'dati': [
        ('Spreadsheets and tables', 'spreadsheet-toolkit smart-spreadsheet-compare csv-viewer-editor'),
        ('Data formats', 'data-converter json-toolkit xml-json-converter yaml-json-converter'),
        ('SQL', 'sql-formatter sql-minifier'),
    ],
    'utilita': [
        ('Time and measurements', 'date-time-toolkit unit-converter'),
        ('QR codes and barcodes', 'qr-generator qr-code-scanner-reader barcode-generator'),
        ('Text', 'case-converter diff-checker lorem-ipsum-generator word-character-counter text-toolkit'),
        ('Security and records', 'password-toolkit id-administrative international-tax-toolkit'),
    ],
    'privacy': [
        ('Hashes, tokens and HTTP', 'hash-generator jwt-decoder jwt-generator http-header-analyzer'),
        ('Personal data and files', 'image-redact-annotate image-metadata-exif-cleaner file-hash-checker password-toolkit'),
    ],
    'sviluppo': [
        ('Prompt writing and manual review', 'ai-brief-builder ai-response-reviewer'),
        ('Markup and search visibility', 'xml-formatter-validator meta-tag-generator open-graph-generator markup-generator robots-generator sitemap-generator'),
        ('Code optimization', 'css-minifier html-minifier javascript-formatter-minifier'),
        ('Servers and configuration', 'cron-expression-generator htaccess-generator env-generator'),
        ('Expressions, encoding and identifiers', 'regex-tester html-entity-encoder-decoder uuid-generator'),
        ('URLs, browser details and timestamps', 'url-toolkit user-agent-parser unix-timestamp-converter'),
        ('Writing and graphics', 'markdown-editor color-toolkit favicon-generator svg-toolkit'),
        ('Data and SQL', 'base64-toolkit data-converter json-toolkit xml-json-converter yaml-json-converter sql-formatter sql-minifier'),
        ('Text', 'diff-checker lorem-ipsum-generator'),
        ('Security', 'hash-generator jwt-decoder jwt-generator http-header-analyzer'),
    ],
}

# Place published operations beside the parent toolkit, in the same categories.
for slug, item in catalog.items():
    if not item.get("guide"):
        continue
    parent = item["operation"].split("/")[0]
    for group in item["groups"]:
        for i, (label, names) in enumerate(sections[group]):
            if parent in names.split():
                sections[group][i] = (label, names + " " + slug)
                break

def icon(path):
    return f'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="{path}"/></svg>'

def tool_icon(key, raw=False):
    groups = {
        'pdf-toolkit': 'M5 3h9l5 5v13H5z M14 3v6h5 M8 14h8 M8 17h5',
        'compose-pdf': 'M5 3h9l5 5v13H5z M14 3v6h5 M9 13h6 M9 17h6',
        'pdf-workspace': 'M4 4h16v16H4z M8 8h8 M8 12h8 M8 16h5',
        'word-toolkit': 'M4 4h16v16H4z M7 8h10 M7 12l2 5 3-7 3 7 2-5',
        'image-toolkit': 'M3 4h18v16H3z M3 17l6-6 5 5 3-3 4 4 M16 8a1 1 0 1 0 .1 0',
        'background-remover': 'M3 4h18v16H3z M3 17l6-6 5 5 3-3 4 4',
        'spreadsheet-toolkit': 'M3 4h18v16H3z M3 10h18 M3 15h18 M10 10v10 M15 10v10',
        'smart-spreadsheet-compare': 'M3 4h8v16H3z M13 4h8v16h-8z M11 8h2 M11 16h2',
        'file-toolkit': 'M3 7h7l2 2h9v10H3z M3 11h18',
        'zip-manager': 'M3 7h7l2 2h9v10H3z M12 9v10 M10 12h4 M10 15h4',
        'password-toolkit': 'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3',
        'hash-generator': 'M4 9h16 M4 15h16 M10 3 8 21 M16 3l-2 18',
        'date-time-toolkit': 'M12 2a10 10 0 1 0 .1 0 M12 7v5l4 2',
        'unit-converter': 'M4 7h16 M4 17h16 M8 4 4 7l4 3 M16 14l4 3-4 3',
        'text-toolkit': 'M4 5h16 M12 5v14 M8 19h8 M7 9h10',
        'json-toolkit': 'M8 4H6a2 2 0 0 0-2 2v3a3 3 0 0 1-2 3 3 3 0 0 1 2 3v3a2 2 0 0 0 2 2h2 M16 4h2a2 2 0 0 1 2 2v3a3 3 0 0 0 2 3 3 3 0 0 0-2 3v3a2 2 0 0 1-2 2h-2',
        'url-toolkit': 'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2 M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',
        'color-toolkit': 'M12 3a9 9 0 1 0 0 18h2a2 2 0 0 0 1-4 2 2 0 0 1 1-4h1a4 4 0 0 0 4-4 8 8 0 0 0-9-6z M7 11h.1 M11 7h.1 M16 9h.1',
        'international-tax-toolkit': 'M3 4h18v16H3z M7 9h9 M7 14l3 3 6-6',
        'id-administrative': 'M2 5h20v14H2z M6 10a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M5 16q3-5 6 0 M14 10h5 M14 14h4',
        'image-to-text-ocr': 'M3 8V3h5 M16 3h5v5 M3 16v5h5 M16 21h5v-5 M8 8h8 M12 8v9',
        'markdown-editor': 'M2 5h20v14H2z M5 15V9l3 4 3-4v6 M17 9v6m-2-2 2 2 2-2',
        'word-character-counter': 'M3 5h9 M7 5v14 M14 10h6 M14 16h6 M17 7v12',
        'image-upscaler': 'M3 9V3h6 M15 3h6v6 M21 15v6h-6 M9 21H3v-6 M7 12l5-2 2-5 1 5 4 2-4 2-1 5-2-5z',
        'image-redact-annotate': 'M3 5h10 M3 9h8 M3 14h5v4H3z M10 20l1-4L20 7l3 3-9 9z',
        'image-metadata-exif-cleaner': 'M4 3h12v8 M4 3v18h7 M8 8h4 M8 12h2 M14 14l7 7 M21 14l-7 7',
        'color-palette-extractor': 'M4 4h6v16H4z M10 12l6-6 4 4-10 10 M14 16h7v4H8',
        'favicon-generator': 'M3 3h18v18H3z M12 6l2 4 4 1-3 3v4l-3-2-4 2 1-4-3-3 4-1z',
        'svg-toolkit': 'M3 3h4v4H3z M17 17h4v4h-4z M5 7q0 12 12 12 M7 5h11 M18 3v4',
        'storage-cleaner': 'M4 5h16v5H4z M4 14h7v5H4z M7 7h1 M14 17l3 3 5-7',
        'bulk-rename': 'M3 5h13 M3 11h8 M3 17h4 M10 21l1-4L20 8l3 3-9 9z',
        'file-hash-checker': 'M4 8h12 M4 14h9 M9 3 6 20 M15 3l-2 8 M13 18l3 3 6-7',
        'base64-toolkit': 'M8 4H4v16h4 M16 4h4v16h-4 M9 9h6v6H9z',
        'csv-viewer-editor': 'M3 4h15v6 M3 4v16h7 M3 9h15 M8 4v16 M12 20l1-4 7-7 3 3-7 7z',
        'data-converter': 'M3 6q8-6 16 0q-8 6-16 0v11q4 3 8 2 M19 6v5 M13 16h9l-3-3 M22 16l-3 3',
        'xml-json-converter': 'M6 6 2 12l4 6 M10 6l4 6-4 6 M21 4q-3 0-3 4t-2 4q2 0 2 4t3 4',
        'yaml-json-converter': 'M3 5l5 7 5-7 M8 12v7 M21 4q-3 0-3 4t-2 4q2 0 2 4t3 4',
        'sql-formatter': 'M3 6q9-6 18 0q-9 6-18 0v12q9 6 18 0V6 M3 12q9 6 18 0',
        'sql-minifier': 'M3 10q9-5 18 0q-9 5-18 0v5q9 5 18 0v-5 M12 2v4 M12 22v-3',
        'qr-generator': 'M3 3h6v6H3z M15 3h6v6h-6z M3 15h6v6H3z M14 14h3v3h4v4 M14 20h1',
        'qr-code-scanner-reader': 'M3 8V3h5 M16 3h5v5 M3 16v5h5 M16 21h5v-5 M2 12h20 M8 7h2 M14 17h2',
        'barcode-generator': 'M3 5v14 M6 5v14 M10 5v11 M12 5v11 M17 5v14 M21 5v14',
        'case-converter': 'M2 19 8 5l6 14 M5 13h6 M16 12q6-3 6 2v5 M22 15q-8-1-5 4h5',
        'diff-checker': 'M3 6h7 M3 12h7 M3 18h7 M14 7h7 M14 16h7 M17.5 12.5v7',
        'lorem-ipsum-generator': 'M3 5h18 M3 10h13 M3 15h18 M3 20h8',
        'jwt-decoder': 'M5 11h14v10H5z M16 11V7a4 4 0 0 0-8 0 M12 15v2',
        'jwt-generator': 'M4 11h16v10H4z M8 11V7a4 4 0 0 1 8 0v4 M9 16h6 M12 13v6',
        'http-header-analyzer': 'M3 4h18v5H3z M3 13h5 M3 17h4 M11 15a4 4 0 1 0 8 0a4 4 0 1 0-8 0 M18 18l4 4',
        'ai-brief-builder': 'M3 4h18v13H9l-6 4z M7 9h10 M7 13h6',
        'ai-response-reviewer': 'M3 4h18v13H9l-6 4z M8 10l3 3 5-6',
        'xml-formatter-validator': 'M7 4 2 10l5 6 M13 4l5 6-3 3 M11 18l3 3 8-8',
        'meta-tag-generator': 'M3 3h9l10 10-9 9L3 12z M8 8h1',
        'open-graph-generator': 'M3 8h12v12H3z M9 8V3h12v12h-6 M4 17l4-4 6 6',
        'markup-generator': 'M9 3h6v5H9z M3 16h6v5H3z M15 16h6v5h-6z M12 8v4 M6 16v-4h12v4',
        'robots-generator': 'M4 7h16v13H4z M12 3v4 M8 12v1 M16 12v1 M9 17h6',
        'sitemap-generator': 'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2z M9 3v15 M15 6v15',
        'css-minifier': 'M3 4h18l-2 15-7 2-7-2z M8 8h8l-1 8-3 1-3-1 M10 12h5',
        'html-minifier': 'M8 7l-5 5 5 5 M16 7l5 5-5 5 M14 4l-4 16',
        'javascript-formatter-minifier': 'M3 3h18v18H3z M10 9v6q0 4-4 1 M18 10q-5-3-5 1t5 3q0 5-5 2',
        'cron-expression-generator': 'M3 5h17v5 M3 5v15h7 M7 3v4 M15 3v4 M3 10h9 M12 17a5 5 0 1 0 10 0a5 5 0 1 0-10 0 M17 14v3h2',
        'htaccess-generator': 'M12 2l9 4v6q0 6-9 10-9-4-9-10V6z M8 12h8',
        'env-generator': 'M3 6h6 M13 6h8 M9 4h4v4H9z M3 17h11 M18 17h3 M14 15h4v4h-4z',
        'regex-tester': 'M3 18h1 M14 4v16 M7 8l14 8 M7 16l14-8',
        'html-entity-encoder-decoder': 'M6 7l-4 5 4 5 M18 7l4 5-4 5 M16 18 9 9q-1-5 4-3 3 2-2 5-7 7 1 7l4-5',
        'uuid-generator': 'M3 8h18v8H3z M7 11v2 M10 11v2 M14 11v2 M17 11v2',
        'user-agent-parser': 'M2 4h20v13H2z M8 21h8 M12 17v4 M2 8h20 M6 6h1',
        'unix-timestamp-converter': 'M3 12a9 9 0 1 1 9 9 M12 6v6l4 2 M2 17h7l-3-3 M9 17l-3 3',
        'merge-pdf': 'M4 3v4l8 6v8 M20 3v4l-8 6 M8 17l4 4 4-4',
        'split-pdf': 'M12 21v-8L4 5 M12 13l8-8 M4 11V5h6 M14 5h6v6',
        'compress-pdf': 'M4 3h16v18H4z M12 5v5l-3-3 M12 10l3-3 M12 19v-5l-3 3 M12 14l3 3',
        'pdf-to-jpg': 'M5 3h10l4 4v14H5z M5 18l5-6 4 4 2-2 3 3 M14 8h1',
        'resize-image': 'M3 3h18v18H3z M7 17 17 7 M11 7h6v6 M7 11v6h6',
        'compress-image': 'M3 3l7 7H4 M10 10V4 M21 21l-7-7h6 M14 14v6 M4 20l5-5 M15 9l5-5',
        'convert-image': 'M3 9V4h15l-3-3 M18 4l-3 3 M21 15v5H6l3-3 M6 20l3 3 M7 15l4-5 5 5',
        'csv-to-excel': 'M3 4h12v16H3z M3 9h12 M8 9v11 M12 14h10l-3-3 M22 14l-3 3',
        'excel-to-csv': 'M9 4h12v16H9z M9 9h12 M16 9v11 M12 14H2l3-3 M2 14l3 3',
        'format-json': 'M3 4h16 M7 9h14 M7 14h9 M3 19h16',
        'compare-json': 'M3 4h7v16H3z M14 4h7v16h-7z M6 9h1 M17 15h1',
        'password-generator': 'M3 9a5 5 0 1 0 10 0A5 5 0 1 0 3 9 M12 12l9 9 M16 16l3-3 M19 19l3-3',
        'encode-url': 'M10 4H3v16h7 M9 12h12l-4-4 M21 12l-4 4',
        'decode-url': 'M14 4h7v16h-7 M15 12H3l4-4 M3 12l4 4',
        'age-calculator': 'M3 9h18v12H3z M3 15q3 4 6 0 3 4 6 0 3 4 6 0 M7 5v4 M12 3v6 M17 5v4',
    }
    path = groups[key]
    if raw: return path
    return f'<span class="tool-icon">{icon(path)}</span>'

site_footer = '''<footer class="xavert-site-footer">
<nav class="xavert-site-footer__links" aria-label="Site information">
<a class="xavert-site-footer__link" href="/privacy-policy.html"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 2l9 4v5q-1 7-9 11-8-4-9-11V6z M8 12l3 3 5-6"/></svg><span>Privacy</span></a>
<a class="xavert-site-footer__link" href="/terms-of-use.html"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 3h9l5 5v13H5z M14 3v6h5 M8 13h8 M8 17h8"/></svg><span>Terms</span></a>
<a class="xavert-site-footer__link" href="mailto:support@xavert.com"><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg><span>Contact</span></a>
</nav>
</footer>'''

header = f"""
<link rel="stylesheet" href="/assets/css/directory.css">
<link rel="stylesheet" href="/assets/css/workspace.css">
<script src="/assets/js/theme.js"></script>
<link rel="stylesheet" href="/assets/css/site-footer.css">
</head><body>
<a class="skip" href="#main-content">Skip to content</a>
<header id="top"><nav aria-label="Main">
<a class="brand" aria-label="Xavert" translate="no" href="/"><img src="/favicon.svg" width="36" height="36" alt="" aria-hidden="true"><span>AVERT</span></a>
</nav></header>
<main id="main-content">
"""
footer = """
</main>"""+site_footer+"""
<script defer src="/assets/js/pwa-install.js"></script>
"""
search = f"""
<h1>Workspaces</h1>
<div class="search" id="toolSearchCombobox">{icon('M10 3a7 7 0 1 0 .1 0 M16 16l5 5')}
<input type="search" id="toolSearch" role="combobox" aria-expanded="false" aria-controls="searchResults"
 aria-autocomplete="list" autocomplete="off" placeholder="Find a tool or task" aria-label="Find a tool or task">
<div id="searchResults" role="listbox" aria-label="Results" hidden></div></div>
"""
# Keep bookmarks to the former category headings on the new tiles.
bookmarks = dict(documenti="document-tools", foto="image-tools", dati="data-tools",
                 utilita="utility-tools", sviluppo="developer-tools")
spaces = json.loads(read("scripts/workspaces.json"))
tile_template = read('portable/index.html').split('<template id="workspace-card">',1)[1].split('</template>',1)[0].strip()
tiles, directory = [], []
routes = {}
for slug, (name, summary, path, engines) in spaces.items():
    first = engines[0]
    anchor = f' id="{bookmarks[slug]}"' if slug in bookmarks else ''
    nested = {'sviluppo':' id="ai-tools"', 'utilita':' id="utility-tools-grid"'}.get(slug, '')
    tiles.append(tile_template.format(slug=slug, anchor=anchor, url=f'/tools/{first}.html',
                                     icon=icon(path), nested=nested, name=escape(name), summary=escape(summary)))
    for key in engines:
        assert not catalog[key].get('suspended')
        routes[key] = [catalog[key]['title'], tool_icon(key, True)]
aliases = {k:t['operation'] for k,t in catalog.items() if 'operation' in t}
assert set(routes) | set(aliases) == {k for k,t in catalog.items() if not t.get('suspended')}
instructions = {
    "pdf-toolkit": "Select your files, check the page order and settings, then run the operation. Download the new PDF or archive before leaving.",
    "word-toolkit": "Choose a DOCX file and process it. Review the selected view before copying or downloading the content.",
    "text-toolkit": "Paste your text and choose the settings. Run the operation, then copy the result or reuse it in another operation.",
    "image-toolkit": "Choose an image and adjust the settings. Process the image, then download it or use the result as your next input.",
    "file-toolkit": "Select your files or archive. Review the file names and contents before downloading the result.",
    "spreadsheet-toolkit": "Choose a spreadsheet and check the sheet and column settings. Review the result before exporting it.",
    "json-toolkit": "Paste JSON or load a file. Run the selected operation and correct any reported errors before copying the result.",
    "date-time-toolkit": "Enter the dates or times and check the units. Review the result with the selected time zone in mind.",
    "password-toolkit": "Choose the length and character options for new passwords. Use sample values when checking password strength.",
    "markdown-editor": "Write or paste Markdown. Check the preview and save a copy as Markdown or HTML.",
    "csv-viewer-editor": "Open a CSV file or create a table. Edit the cells, then download a copy to keep your changes."
}
config = dict(spaces=spaces, routes=routes, aliases=aliases, instructions=instructions)
write('assets/js/workspace.js', read('portable/workspace.js') + '\nmountWorkspace(' + json.dumps(config,ensure_ascii=False,separators=(',',':')) + ''', async () => {
  if (!window.xavertOperations) await import("/assets/js/toolkit-navigation.js");
  return window.xavertOperations;
});''')
write('assets/css/workspace.css', read('portable/workspace.css') + read('scripts/workspace-colors.css'))

(root/'categorie').mkdir(exist_ok=True)
for slug,name,path in groups:
    tools = [(key,t) for key,t in catalog.items() if slug in t['groups'] and not t.get("suspended")]
    tools.sort(key=lambda pair: pair[1]["groups"][0] != slug)

    url = f'/categorie/{slug}.html'
    canonical = 'https://xavert.com'+url
    badge = f'<span class="icon">{icon(path)}</span>'
    cards = {}
    directory.append(f'<section class="tool-category" data-category="{slug}"><h2 class="category-title section-heading {slug}">{icon(path)}{name}</h2>')
    for key,t in tools:
        title,desc = escape(t['title']),escape(t.get('summary',t['en']))
        cards[key] = f'<a class="tool" href="/tools/{key}.html">{tool_icon(key)}<strong>{title}</strong><span>{desc}</span></a>'
        if t['groups'][0]==slug:
            route = f' data-operation="{t["operation"]}"' if "operation" in t else ""
            alias = f' data-it="{escape(t["it"])}"' if t.get("it") else ""
            if t.get("previous"):
                alias += f' data-previous="{escape(t["previous"])}"'
            directory.append(f'<a href="tools/{key}.html" class="card-link" data-legacy="{t["legacy"]}"{alias}{route} data-terms="{escape(t["en"])}">{tool_icon(key)}<h3>{title}</h3><p>{desc}</p></a>')
    directory.append('</section>')
    blocks = []
    for label, keys in sections.get(slug, [('', ' '.join(cards))]):
        active = [key for key in keys.split() if not catalog[key].get('suspended')]
        if not active:
            continue
        if label:
            blocks.append(f'<h2 class="section-heading">{tool_icon(active[0])}{label}</h2>')
        content = '\n'.join(cards.pop(key) for key in active)
        blocks.append(f'<div class="grid">{content}</div>')
    if cards:
        raise ValueError(f'Unassigned tools in {slug}: {list(cards)}')
    description = escape(f'{name} in your browser. '+summaries[slug])
    schema = {'@context':'https://schema.org','@type':'CollectionPage','url':canonical,'name':name}
    write(url[1:],f"""<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{name} | Xavert</title>
<meta name="description" content="{description}">
<link rel="canonical" href="{canonical}">
<meta property="og:type" content="website">
<meta property="og:image" content="https://xavert.com/assets/images/og-image.png">
<meta property="og:url" content="{canonical}">
<meta property="og:title" content="{name} | Xavert">
<meta property="og:description" content="{description}">
<link rel="icon" href="/favicon.svg">
<script type="application/ld+json">{json.dumps(schema,ensure_ascii=False)}</script>
{header}
<a class="back" href="/#services">← Workspaces</a>
<div class="{slug}"><h1>{badge}{name}</h1>
{chr(10).join(blocks)}</div>
{footer}</body></html>""")

home = '<link rel="stylesheet" href="/assets/css/xavert-smart.css">'+header+search
home += '<section id="services"><div id="pathways-title" class="grid">'+'\n'.join(tiles)+'</div>'
home += '<details id="directory"><summary>All tools</summary>'+'\n'.join(directory)+'</details></section>'
write('index.html', read('scripts/home.template').replace('@HOME@',home)+footer+"""
<script defer src="/assets/js/toolkit-navigation.js"></script>
<script defer src="/assets/js/index.js"></script>
</body></html>""")
