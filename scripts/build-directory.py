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
    ('sviluppo','Development and AI','M7 7l-5 5 5 5 M17 7l5 5-5 5 M14 4l-4 16')
]

summaries = {
    'documenti': 'Combine PDFs, extract text and edit documents.',
    'foto': 'Remove backgrounds, enhance images and create colour palettes.',
    'file': 'Create ZIP archives, rename files and verify their contents.',
    'dati': 'Compare spreadsheets and convert tables and data.',
    'utilita': 'Calculate intervals, convert units and create QR codes.',
    'privacy': 'Hide sensitive details, remove metadata and generate passwords.',
    'sviluppo': 'Format code, configure websites and write AI prompts.'
}
sections = {
    'documenti': [
        ('PDF', 'pdf-toolkit compose-pdf pdf-workspace'),
        ('Documents and records', 'word-toolkit id-administrative agenda-assistiti'),
        ('Text and text recognition', 'image-to-text-ocr markdown-editor word-character-counter text-toolkit'),
    ],
    'foto': [
        ('Editing, privacy and text recognition', 'image-toolkit background-remover image-upscaler image-redact-annotate image-metadata-exif-cleaner image-to-text-ocr'),
        ('Colour and graphics', 'color-palette-extractor color-toolkit favicon-generator svg-toolkit'),
    ],
    'dati': [
        ('Spreadsheets and tables', 'spreadsheet-toolkit smart-spreadsheet-compare csv-viewer-editor agenda-assistiti'),
        ('Data formats', 'data-converter json-toolkit xml-json-converter yaml-json-converter'),
        ('SQL', 'sql-formatter sql-minifier'),
    ],
    'utilita': [
        ('Time and measurements', 'date-time-toolkit unit-converter'),
        ('QR codes and barcodes', 'qr-generator qr-code-scanner-reader barcode-generator'),
        ('Text', 'case-converter diff-checker lorem-ipsum-generator word-character-counter text-toolkit'),
        ('Security and records', 'password-toolkit id-administrative agenda-assistiti'),
    ],
    'privacy': [
        ('Hashes, tokens and HTTP', 'hash-generator jwt-decoder jwt-generator http-header-analyzer'),
        ('Personal data and files', 'image-redact-annotate image-metadata-exif-cleaner file-hash-checker password-toolkit'),
    ],
    'sviluppo': [
        ('Artificial intelligence', 'ai-brief-builder ai-response-reviewer'),
        ('Markup and search visibility', 'xml-formatter-validator meta-tag-generator open-graph-generator markup-generator robots-generator sitemap-generator'),
        ('Code optimisation', 'css-minifier html-minifier javascript-formatter-minifier'),
        ('Servers and configuration', 'cron-expression-generator htaccess-generator env-generator'),
        ('Expressions, encoding and identifiers', 'regex-tester html-entity-encoder-decoder uuid-generator'),
        ('Web and time', 'url-toolkit user-agent-parser unix-timestamp-converter'),
        ('Writing and graphics', 'markdown-editor color-toolkit favicon-generator svg-toolkit'),
        ('Data and SQL', 'base64-toolkit data-converter json-toolkit xml-json-converter yaml-json-converter sql-formatter sql-minifier'),
        ('Text', 'diff-checker lorem-ipsum-generator'),
        ('Security', 'hash-generator jwt-decoder jwt-generator http-header-analyzer'),
    ],
}

def icon(path):
    return f'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="{path}"/></svg>'

header = f"""
<link rel="stylesheet" href="/assets/css/directory.css">
</head><body>
<a class="skip" href="#main-content">Skip to content</a>
<header id="top"><nav aria-label="Main">
<a class="brand" href="/"><img src="/favicon.svg" width="36" height="36" alt="">XAVERT</a>
<a id="work" href="/work/">Work</a><a id="ai" href="/ai/">AI</a>
<button id="homeTheme" class="theme-toggle" aria-label="Dark theme" aria-pressed="false">
{icon('M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z')}
{icon('M12 7a5 5 0 1 0 .1 0 M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1')}
</button></nav></header>
<main id="main-content">
"""
footer = """
</main><footer id="footer"><a href="/privacy-policy.html">Privacy</a>
<a href="/terms-of-use.html">Terms</a><a href="mailto:support@xavert.com">Contact</a></footer>
<script defer src="/assets/js/home-i18n.js"></script>
<script defer src="/assets/js/pwa-install.js"></script>
"""
search = f"""
<h1>Convert files, edit photos and organise data.</h1>
<div class="search" id="toolSearchCombobox">{icon('M10 3a7 7 0 1 0 .1 0 M16 16l5 5')}
<input type="search" id="toolSearch" role="combobox" aria-expanded="false" aria-controls="searchResults"
 aria-autocomplete="list" autocomplete="off" placeholder="Find a tool or task" aria-label="Search tools and tasks">
<kbd>Ctrl K</kbd><div id="searchResults" role="listbox" aria-label="Results" hidden></div></div>
<nav id="quick-start-title" class="shortcuts" aria-label="Quick access"><a href="/tools/agenda-assistiti.html">Care schedules</a>
<a href="/tools/pdf-workspace.html">PDF Workspace</a>
<a href="/tools/background-remover.html">Remove background</a>
<a href="/tools/smart-spreadsheet-compare.html">Compare Excel files</a></nav>
"""
# Keep bookmarks to the former category headings on the new tiles.
bookmarks = dict(documenti="document-tools", foto="image-tools", dati="data-tools",
                 utilita="utility-tools", sviluppo="developer-tools")
tiles, directory = [], []
(root/'categorie').mkdir(exist_ok=True)
for slug,name,path in groups:
    tools = [(key,t) for key,t in catalog.items() if slug in t['groups']]
    tools.sort(key=lambda pair: pair[1]["groups"][0] != slug)

    url = f'/categorie/{slug}.html'
    canonical = 'https://xavert.com'+url
    badge = f'<span class="icon">{icon(path)}</span>'
    anchor = f' id="{bookmarks[slug]}"' if slug in bookmarks else ''
    nested = {'sviluppo':' id="ai-tools"', 'utilita':' id="utility-tools-grid"'}.get(slug, '')
    tiles.append(f'<a class="tile {slug}"{anchor} href="{url}">{badge}<strong{nested}>{name}</strong><small>{summaries[slug]}</small></a>')
    cards = {}
    directory.append(f'<section class="tool-category" data-category="{slug}"><h2 class="category-title">{name}</h2>')
    for key,t in tools:
        title,desc = escape(t['title']),escape(t['en'])
        cards[key] = f'<a class="tool" href="/tools/{key}.html"><strong>{title}</strong><span>{desc}</span></a>'
        if t['groups'][0]==slug:
            directory.append(f'<a href="tools/{key}.html" class="card-link" data-legacy="{t["legacy"]}" data-it="{escape(t["it"])}"><h3>{title}</h3><p>{desc}</p></a>')
    directory.append('</section>')
    blocks = []
    for label, keys in sections.get(slug, [('', ' '.join(cards))]):
        if label:
            blocks.append(f'<h2>{label}</h2>')
        content = '\n'.join(cards.pop(key) for key in keys.split())
        blocks.append(f'<div class="grid">{content}</div>')
    if cards:
        raise ValueError(f'Unassigned tools in {slug}: {list(cards)}')
    links = ' '.join(f'<a href="{s}.html">{n}</a>' for s,n,_ in groups if s!=slug)
    description = escape(f'{name} in your browser. '+summaries[slug])
    schema = {'@context':'https://schema.org','@type':'CollectionPage','url':canonical,'name':name}
    write(url[1:],f"""<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{name} | XAVERT</title>
<meta name="description" content="{description}">
<link rel="canonical" href="{canonical}">
<meta property="og:url" content="{canonical}">
<meta property="og:title" content="{name} | XAVERT">
<meta property="og:description" content="{description}">
<link rel="icon" href="/favicon.svg">
<script type="application/ld+json">{json.dumps(schema,ensure_ascii=False)}</script>
{header}
<a class="back" href="/#services">← All categories</a>
<div class="{slug}"><h1>{badge}{name}</h1>
{chr(10).join(blocks)}</div>
<nav class="related" aria-label="Other categories">{links}</nav>
{footer}</body></html>""")

home = '<link rel="stylesheet" href="/assets/css/xavert-smart.css">'+header+search
home += '<section id="services"><div id="pathways-title" class="grid">'+'\n'.join(tiles)+'</div>'
home += '<details id="directory"><summary>All tools</summary>'+'\n'.join(directory)+'</details></section>'
write('index.html', read('scripts/home.template').replace('@HOME@',home)+footer+"""
<script defer src="/assets/js/index.js"></script>
<script defer src="/assets/js/xavert-smart.js"></script>
</body></html>""")
