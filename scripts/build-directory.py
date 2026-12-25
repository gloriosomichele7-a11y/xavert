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
    'foto': 'Remove backgrounds, enhance images and create color palettes.',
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
        ('Storage', 'storage-cleaner'),
        ('Color and graphics', 'color-palette-extractor color-toolkit favicon-generator svg-toolkit'),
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

def tool_icon(key):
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
        'default': 'M4 5h16v14H4z M8 9h8 M8 13h8 M8 16h5'
    }
    if key in groups:
        path = groups[key]
    elif any(word in key for word in ('image','photo','color','favicon','svg','qr-','barcode')):
        path = groups['image-toolkit']
    elif any(word in key for word in ('spreadsheet','csv','excel','table')):
        path = groups['spreadsheet-toolkit']
    elif any(word in key for word in ('pdf','word','document','markdown','ocr')):
        path = groups['pdf-toolkit']
    elif any(word in key for word in ('zip','file','rename')):
        path = groups['file-toolkit']
    elif any(word in key for word in ('password','jwt','hash','security','token')):
        path = groups['password-toolkit']
    elif any(word in key for word in ('time','date','cron','unit')):
        path = groups['date-time-toolkit']
    elif any(word in key for word in ('json','xml','yaml','sql','base64','code','javascript','html','css')):
        path = groups['json-toolkit']
    elif any(word in key for word in ('text','word','case','diff','lorem')):
        path = groups['text-toolkit']
    elif 'url' in key or 'http' in key or 'user-agent' in key:
        path = groups['url-toolkit']
    else:
        path = groups['default']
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
<link rel="stylesheet" href="/assets/css/site-footer.css">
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
</main>"""+site_footer+"""
<script defer src="/assets/js/home-i18n.js"></script>
<script defer src="/assets/js/pwa-install.js"></script>
"""
search = f"""
<h1>Convert files, edit photos and organize data.</h1>
<div class="search" id="toolSearchCombobox">{icon('M10 3a7 7 0 1 0 .1 0 M16 16l5 5')}
<input type="search" id="toolSearch" role="combobox" aria-expanded="false" aria-controls="searchResults"
 aria-autocomplete="list" autocomplete="off" placeholder="Search tools and operations" aria-label="Search tools and operations">
<kbd>Ctrl K</kbd><div id="searchResults" role="listbox" aria-label="Results" hidden></div></div>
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
        cards[key] = f'<a class="tool" href="/tools/{key}.html">{tool_icon(key)}<strong>{title}</strong><span>{desc}</span></a>'
        if t['groups'][0]==slug:
            route = f' data-operation="{t["operation"]}"' if "operation" in t else ""
            alias = f' data-it="{escape(t["it"])}"' if t.get("it") else ""
            directory.append(f'<a href="tools/{key}.html" class="card-link" data-legacy="{t["legacy"]}"{alias}{route}><h3>{title}</h3><p>{desc}</p></a>')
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
<script defer src="/assets/js/toolkit-navigation.js"></script>
<script defer src="/assets/js/index.js"></script>
<script defer src="/assets/js/xavert-smart.js"></script>
</body></html>""")
