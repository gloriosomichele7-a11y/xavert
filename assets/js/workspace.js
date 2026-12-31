// The host supplies route metadata and an optional in-page operation adapter.
async function mountWorkspace({spaces, routes, aliases, instructions = {}}, getOperations) {
  if (document.readyState !== "complete")
    await new Promise(resolve => window.addEventListener("load", resolve, {once:true}));
  const main = document.querySelector("main");
  const page = location.pathname.split("/").pop().replace(/\.html$/, "");
  const [engine, fixed] = (aliases[page] || page).split("/");
  const params = new URLSearchParams(location.search);
  const candidates = Object.keys(spaces).filter(id => spaces[id][3].some(k => k === page || k === engine));
  if (!main || !candidates.length) return;
  const id = candidates.includes(params.get("space")) ? params.get("space") :
    candidates.find(key => spaces[key][3][0] === engine) || candidates[0];
  const [title,,path,keys] = spaces[id];
  const adapter = window.workspaceAdapter;
  const operations = await getOperations();
  const create = (tag, text) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    return el;
  };
  function icon(d) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
    const shape = document.createElementNS(svg.namespaceURI,"path");
    svg.setAttribute("viewBox","0 0 24 24");
    svg.setAttribute("aria-hidden","true");
    shape.setAttribute("d", d);
    svg.append(shape);
    return svg;
  }
  const layout = create("div");
  layout.className = "ws-layout";
  const nav = create("nav");
  nav.className = "ws-nav " + id;
  nav.setAttribute("aria-label", title);
  const heading = create("strong",title);
  heading.prepend(icon(path));
  const back = main.querySelector(".shell-back") || AppShell.backButton("../");
  heading.prepend(back);
  const picker = create("details");
  const summary = create("summary");
  const list = create("div");
  picker.append(summary,list);
  const filter = create("input");
  filter.type = "search";
  filter.placeholder = "Find an operation";
  filter.setAttribute("aria-label",filter.placeholder);
  const status = create("div");
  status.setAttribute("role","status");
  function search() {
    const term = filter.value.trim().toLocaleLowerCase();
    let matches = 0;
    for (const link of links.values()) {
      link.hidden = !link.textContent.toLocaleLowerCase().includes(term);
      if (!link.hidden) matches++;
    }
    status.textContent = matches ? "" : "No matching operations.";
  }
  filter.addEventListener("input", search);
  nav.append(heading,picker);
  let wide;
  const resize = () => {
    const next = desktop.matches && layout.clientWidth >= 1060;
    if (wide === next) return;
    wide = next;
    layout.classList.toggle("ws-wide",wide);
    picker.open = wide;
    sync();
  };
  const links = new Map();
  for (const slug of keys) {
    const entries = operations.filter(o => o.slug === slug);
    const [label, glyph] = routes[slug];
    for (const item of entries.length ? entries : [{title:label}]) {
      const link = create("a",item.title);
      if (item.key && slug !== keys[0] && operations.some(o=>o.slug===keys[0] && o.key===item.key))
        link.prepend(label + " · ");
      link.prepend(icon(item.path || glyph));
      link.title = item.description || label;
      const url = new URL(slug + ".html", location.href);
      if (item.key) url.searchParams.set("tool",item.key);
      url.searchParams.set("space",id);
      link.href = url.href;
      list.append(link);
      links.set(aliases[slug] || slug + (item.key ? "/" + item.key : ""),link);
      if (adapter && adapter.engine === slug && !adapter.fixed) {
        link.dataset.operationKey = item.key;
        link.onclick = event => {
          if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
          event.preventDefault();
          if (filter.value) {
            filter.value = "";
            search();
          }
          adapter.navigate(item.key);
          if (!wide) picker.open = false;
          if (adapter.current() === item.key) main.querySelector(".op-current")?.focus({preventScroll:true});
        };
      }
    }
  }
  if (links.size > 12) {
    list.before(filter,status);
    picker.addEventListener("toggle", () => {
      if (!picker.open) {
        filter.value = "";
        search();
      }
    });
  }
  const bar = main.querySelector(".op-bar");
  const description = create("p");
  description.className = "ws-description";
  if (bar && !adapter?.fixed) bar.after(description);
  function sync() {
    const key = adapter?.current() || fixed;
    const active = links.get(engine + (key ? "/" + key : "")) || links.get(page);
    for (const a of links.values()) a.removeAttribute("aria-current");
    active?.setAttribute("aria-current","page");
    summary.textContent = active?.textContent || routes[engine]?.[0] || title;
    const operation = operations.find(item => item.slug === engine && item.key === key);
    description.textContent = operation?.description || "";
    description.hidden = !description.textContent;
    if (wide && active) list.scrollTop = Math.max(0,active.offsetTop - list.clientHeight / 2);
  }
  main.before(layout);
  layout.append(nav,main);
  main.classList.add("ws-main");
  for (const link of main.querySelectorAll(".related-tools-grid a")) {
    const slug = link.pathname.split("/").pop().replace(/\.html$/,"");
    if (keys.includes(slug) || keys.includes(aliases[slug]?.split("/")[0])) link.remove();
  }
  const related = main.querySelector(".related-tools-grid");
  if (related) {
    const section = related.closest("section");
    if (section && !related.children.length) section.hidden = true;
    else if (section) {
      const fold = create("details");
      const label = create("summary","Related tools");
      main.append(fold);
      section.querySelector("h2")?.setAttribute("hidden","");
      fold.append(label,section);
    }
  }
  // Keep technical notes with the controls. Short panel summaries are
  // already supplied by the operation catalog.
  if (description.isConnected) {
    for (const note of main.querySelectorAll(".tool-card-header > .tool-card-description")) {
      if (!note.children.length && note.textContent.trim().length < 105)
        note.classList.add("ws-summary");
    }
  }
  const about = main.querySelector(".about-card");
  if (about && !main.querySelector(".route-guide, .xw-intro")) {
    const help = create("details");
    help.className = "route-guide";
    const steps = instructions[engine] ||
      "Choose an operation from the workspace menu. Save your results before switching tools or leaving this page.";
    help.append(create("summary","How it works"), create("p",steps));
    about.before(help);
  }
  window.addEventListener("workspacechange",sync);
  // Only desktop has a second layout. Avoid observing mobile form height changes.
  const desktop = matchMedia("(min-width: 1124px)");
  const observer = new ResizeObserver(() => requestAnimationFrame(resize));
  function observeWidth() {
    observer.disconnect();
    if (desktop.matches) observer.observe(layout);
    resize();
  }
  desktop.addEventListener("change", observeWidth);
  observeWidth();
  if (adapter && !adapter.fixed) main.classList.add("ws-multi");
  if (engine === "text-toolkit" || engine === "pdf-toolkit")
    connectInputs(main, adapter, engine === "pdf-toolkit" ? "file" : "text");
}

// Keep only references to mounted fields. Clearing a field also revokes its reuse.
function connectInputs(main, adapter, kind) {
  if (!adapter || adapter.fixed) return;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "btn btn-secondary ws-reuse";
  let source, target;
  function refresh() {
    button.remove();
    const panel = document.getElementById(adapter.current() + "Tool");
    if (!panel) return;
    target = panel.querySelector(kind === "file" ?
      'input[type=file][accept*="pdf"]:not([multiple])' : 'textarea:not([readonly])');
    if (!target || target.value || !source || source === target || !source.value) return;
    if (kind === "file" && source.files.length !== 1) return;
    button.textContent = kind === "file" ? "Reuse selected PDF" :
      source.readOnly ? "Use previous result" : "Use previous text";
    main.querySelector(".op-bar").append(button);
  }
  window.addEventListener("workspacechange", refresh);
  main.addEventListener("input", event => {
    if (event.target === target) button.remove();
    if (kind === "text" && event.target.matches("textarea")) source = event.target;
  });
  main.addEventListener("change", event => {
    if (kind === "file" && event.target.matches('input[type=file][accept*="pdf"]')) {
      source = event.target;
      button.remove();
    }
  });
  main.addEventListener("click", event => {
    if (kind !== "text" || !event.target.closest("button")) return;
    const panel = document.getElementById(adapter.current() + "Tool");
    const result = panel?.querySelector("textarea[readonly]");
    if (result?.value) source = result;
  });
  button.onclick = () => {
    if (target.value || !source.value) return refresh();
    if (kind === "file") target.files = source.files;
    else target.value = source.value;
    target.dispatchEvent(new Event("input",{bubbles:true}));
    target.dispatchEvent(new Event("change",{bubbles:true}));
    button.remove();
  };
}

mountWorkspace({"spaces":{"pdf":["PDF","Merge, edit, sign and organize PDF documents.","M5 3h9l5 5v13H5z M14 3v6h5 M7 17q6-2 5-7-2 6 5 6-4-3-10 1",["pdf-toolkit","pdf-workspace"]],"documenti":["Documents and text","Work with Word documents, extract and edit text.","M5 3h9l5 5v13H5z M14 3v6h5 M8 9h3 M8 13h8 M8 17h6",["word-toolkit","text-toolkit","image-to-text-ocr","markdown-editor","diff-checker","word-character-counter","case-converter","id-administrative","lorem-ipsum-generator"]],"foto":["Images and graphics","Edit, compress and convert images.","M3 4h18v16H3z M3 17l6-6 5 5 3-3 4 4 M16 8a1 1 0 1 0 .1 0",["image-toolkit","image-metadata-exif-cleaner","color-palette-extractor","color-toolkit","svg-toolkit","favicon-generator","image-to-text-ocr","storage-cleaner"]],"file":["Files and storage","Organize files, ZIP archives and duplicates.","M2 6q0-2 2-2h6l3 3h7q2 0 2 2v9q0 2-2 2H4q-2 0-2-2z M3 11h18",["file-toolkit","storage-cleaner","file-hash-checker","base64-toolkit","image-metadata-exif-cleaner"]],"dati":["Excel and data","Compare, analyze and convert spreadsheets and data.","M3 4h18v16H3z M3 10h18 M3 15h18 M10 10v10",["spreadsheet-toolkit","csv-viewer-editor","data-converter","json-toolkit","xml-json-converter","yaml-json-converter","sql-formatter","sql-minifier"]],"utilita":["Everyday tools","Calculate, convert and generate codes.","M5 2h14v20H5z M8 5h8v4H8z M9 13h.2 M15 13h.2 M9 17h.2 M15 17h.2",["date-time-toolkit","international-tax-toolkit","unit-converter","qr-generator","qr-code-scanner-reader","barcode-generator","id-administrative"]],"privacy":["Privacy and security","Protect personal information and verify file integrity.","M12 2l9 4v5q-1 7-9 11-8-4-9-11V6z M8 12l3 3 5-6",["password-toolkit","file-hash-checker","hash-generator","image-metadata-exif-cleaner","image-redact-annotate","jwt-decoder","jwt-generator","http-header-analyzer"]],"sviluppo":["Development","Format code and work with web development tools.","M7 7l-5 5 5 5 M17 7l5 5-5 5 M14 4l-4 16",["json-toolkit","xml-formatter-validator","xml-json-converter","yaml-json-converter","sql-formatter","sql-minifier","javascript-formatter-minifier","html-minifier","css-minifier","regex-tester","url-toolkit","base64-toolkit","html-entity-encoder-decoder","uuid-generator","unix-timestamp-converter","user-agent-parser","meta-tag-generator","open-graph-generator","markup-generator","robots-generator","sitemap-generator","cron-expression-generator","htaccess-generator","env-generator","ai-brief-builder","ai-response-reviewer"]]},"routes":{"pdf-toolkit":["PDF tools","M5 3h9l5 5v13H5z M14 3v6h5 M8 14h8 M8 17h5"],"pdf-workspace":["PDF page editor","M4 4h16v16H4z M8 8h8 M8 12h8 M8 16h5"],"word-toolkit":["Word tools","M4 4h16v16H4z M7 8h10 M7 12l2 5 3-7 3 7 2-5"],"text-toolkit":["Text tools","M4 5h16 M12 5v14 M8 19h8 M7 9h10"],"image-to-text-ocr":["Extract text from images","M3 8V3h5 M16 3h5v5 M3 16v5h5 M16 21h5v-5 M8 8h8 M12 8v9"],"markdown-editor":["Markdown Editor","M2 5h20v14H2z M5 15V9l3 4 3-4v6 M17 9v6m-2-2 2 2 2-2"],"diff-checker":["Compare text","M3 6h7 M3 12h7 M3 18h7 M14 7h7 M14 16h7 M17.5 12.5v7"],"word-character-counter":["Count words and characters","M3 5h9 M7 5v14 M14 10h6 M14 16h6 M17 7v12"],"case-converter":["Change capitalization","M2 19 8 5l6 14 M5 13h6 M16 12q6-3 6 2v5 M22 15q-8-1-5 4h5"],"id-administrative":["ID document tools","M2 5h20v14H2z M6 10a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M5 16q3-5 6 0 M14 10h5 M14 14h4"],"lorem-ipsum-generator":["Generate sample text","M3 5h18 M3 10h13 M3 15h18 M3 20h8"],"image-toolkit":["Image tools","M3 4h18v16H3z M3 17l6-6 5 5 3-3 4 4 M16 8a1 1 0 1 0 .1 0"],"image-metadata-exif-cleaner":["Remove image metadata","M4 3h12v8 M4 3v18h7 M8 8h4 M8 12h2 M14 14l7 7 M21 14l-7 7"],"color-palette-extractor":["Extract colors from images","M4 4h6v16H4z M10 12l6-6 4 4-10 10 M14 16h7v4H8"],"color-toolkit":["Color tools","M12 3a9 9 0 1 0 0 18h2a2 2 0 0 0 1-4 2 2 0 0 1 1-4h1a4 4 0 0 0 4-4 8 8 0 0 0-9-6z M7 11h.1 M11 7h.1 M16 9h.1"],"svg-toolkit":["SVG tools","M3 3h4v4H3z M17 17h4v4h-4z M5 7q0 12 12 12 M7 5h11 M18 3v4"],"favicon-generator":["Create a favicon","M3 3h18v18H3z M12 6l2 4 4 1-3 3v4l-3-2-4 2 1-4-3-3 4-1z"],"storage-cleaner":["Free up storage space","M4 5h16v5H4z M4 14h7v5H4z M7 7h1 M14 17l3 3 5-7"],"file-toolkit":["File tools","M3 7h7l2 2h9v10H3z M3 11h18"],"file-hash-checker":["Check file hashes","M4 8h12 M4 14h9 M9 3 6 20 M15 3l-2 8 M13 18l3 3 6-7"],"base64-toolkit":["Base64 tools","M8 4H4v16h4 M16 4h4v16h-4 M9 9h6v6H9z"],"spreadsheet-toolkit":["Spreadsheet tools","M3 4h18v16H3z M3 10h18 M3 15h18 M10 10v10 M15 10v10"],"csv-viewer-editor":["View and edit CSV files","M3 4h15v6 M3 4v16h7 M3 9h15 M8 4v16 M12 20l1-4 7-7 3 3-7 7z"],"data-converter":["Data Converter","M3 6q8-6 16 0q-8 6-16 0v11q4 3 8 2 M19 6v5 M13 16h9l-3-3 M22 16l-3 3"],"json-toolkit":["JSON tools","M8 4H6a2 2 0 0 0-2 2v3a3 3 0 0 1-2 3 3 3 0 0 1 2 3v3a2 2 0 0 0 2 2h2 M16 4h2a2 2 0 0 1 2 2v3a3 3 0 0 0 2 3 3 3 0 0 0-2 3v3a2 2 0 0 1-2 2h-2"],"xml-json-converter":["Convert between XML and JSON","M6 6 2 12l4 6 M10 6l4 6-4 6 M21 4q-3 0-3 4t-2 4q2 0 2 4t3 4"],"yaml-json-converter":["Convert between YAML and JSON","M3 5l5 7 5-7 M8 12v7 M21 4q-3 0-3 4t-2 4q2 0 2 4t3 4"],"sql-formatter":["Format SQL","M3 6q9-6 18 0q-9 6-18 0v12q9 6 18 0V6 M3 12q9 6 18 0"],"sql-minifier":["Minify SQL","M3 10q9-5 18 0q-9 5-18 0v5q9 5 18 0v-5 M12 2v4 M12 22v-3"],"date-time-toolkit":["Date and time tools","M12 2a10 10 0 1 0 .1 0 M12 7v5l4 2"],"international-tax-toolkit":["Tax ID","M3 4h18v16H3z M7 9h9 M7 14l3 3 6-6"],"unit-converter":["Unit Converter","M4 7h16 M4 17h16 M8 4 4 7l4 3 M16 14l4 3-4 3"],"qr-generator":["Create a QR code","M3 3h6v6H3z M15 3h6v6h-6z M3 15h6v6H3z M14 14h3v3h4v4 M14 20h1"],"qr-code-scanner-reader":["Scan a QR code","M3 8V3h5 M16 3h5v5 M3 16v5h5 M16 21h5v-5 M2 12h20 M8 7h2 M14 17h2"],"barcode-generator":["Create a barcode","M3 5v14 M6 5v14 M10 5v11 M12 5v11 M17 5v14 M21 5v14"],"password-toolkit":["Password tools","M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3"],"hash-generator":["Generate hashes","M4 9h16 M4 15h16 M10 3 8 21 M16 3l-2 18"],"image-redact-annotate":["Hide details and annotate images","M3 5h10 M3 9h8 M3 14h5v4H3z M10 20l1-4L20 7l3 3-9 9z"],"jwt-decoder":["Decode a JWT","M5 11h14v10H5z M16 11V7a4 4 0 0 0-8 0 M12 15v2"],"jwt-generator":["Create a JWT","M4 11h16v10H4z M8 11V7a4 4 0 0 1 8 0v4 M9 16h6 M12 13v6"],"http-header-analyzer":["Analyze HTTP headers","M3 4h18v5H3z M3 13h5 M3 17h4 M11 15a4 4 0 1 0 8 0a4 4 0 1 0-8 0 M18 18l4 4"],"xml-formatter-validator":["Format and validate XML","M7 4 2 10l5 6 M13 4l5 6-3 3 M11 18l3 3 8-8"],"javascript-formatter-minifier":["Format and minify JavaScript","M3 3h18v18H3z M10 9v6q0 4-4 1 M18 10q-5-3-5 1t5 3q0 5-5 2"],"html-minifier":["Minify HTML","M8 7l-5 5 5 5 M16 7l5 5-5 5 M14 4l-4 16"],"css-minifier":["Format and minify CSS","M3 4h18l-2 15-7 2-7-2z M8 8h8l-1 8-3 1-3-1 M10 12h5"],"regex-tester":["Test regular expressions","M3 18h1 M14 4v16 M7 8l14 8 M7 16l14-8"],"url-toolkit":["URL tools","M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2 M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2"],"html-entity-encoder-decoder":["Encode and decode HTML entities","M6 7l-4 5 4 5 M18 7l4 5-4 5 M16 18 9 9q-1-5 4-3 3 2-2 5-7 7 1 7l4-5"],"uuid-generator":["Generate UUIDs","M3 8h18v8H3z M7 11v2 M10 11v2 M14 11v2 M17 11v2"],"unix-timestamp-converter":["Convert Unix timestamps","M3 12a9 9 0 1 1 9 9 M12 6v6l4 2 M2 17h7l-3-3 M9 17l-3 3"],"user-agent-parser":["Read a user agent string","M2 4h20v13H2z M8 21h8 M12 17v4 M2 8h20 M6 6h1"],"meta-tag-generator":["Create meta tags","M3 3h9l10 10-9 9L3 12z M8 8h1"],"open-graph-generator":["Create Open Graph tags","M3 8h12v12H3z M9 8V3h12v12h-6 M4 17l4-4 6 6"],"markup-generator":["Markup Generator","M9 3h6v5H9z M3 16h6v5H3z M15 16h6v5h-6z M12 8v4 M6 16v-4h12v4"],"robots-generator":["Create a robots.txt file","M4 7h16v13H4z M12 3v4 M8 12v1 M16 12v1 M9 17h6"],"sitemap-generator":["Create a sitemap","M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2z M9 3v15 M15 6v15"],"cron-expression-generator":["Create a cron expression","M3 5h17v5 M3 5v15h7 M7 3v4 M15 3v4 M3 10h9 M12 17a5 5 0 1 0 10 0a5 5 0 1 0-10 0 M17 14v3h2"],"htaccess-generator":["Create an .htaccess file","M12 2l9 4v6q0 6-9 10-9-4-9-10V6z M8 12h8"],"env-generator":["Create an .env file","M3 6h6 M13 6h8 M9 4h4v4H9z M3 17h11 M18 17h3 M14 15h4v4h-4z"],"ai-brief-builder":["Write instructions for AI","M3 4h18v13H9l-6 4z M7 9h10 M7 13h6"],"ai-response-reviewer":["Review AI responses","M3 4h18v13H9l-6 4z M8 10l3 3 5-6"]},"aliases":{"compose-pdf":"pdf-toolkit/compose","image-redact-annotate":"image-toolkit/redact","zip-manager":"file-toolkit/zip","bulk-rename":"file-toolkit/rename","smart-spreadsheet-compare":"spreadsheet-toolkit/compare","merge-pdf":"pdf-toolkit/merge","split-pdf":"pdf-toolkit/split","compress-pdf":"pdf-toolkit/compress","pdf-to-jpg":"pdf-toolkit/pdfjpg","resize-image":"image-toolkit/resize","compress-image":"image-toolkit/compress","convert-image":"image-toolkit/convert","csv-to-excel":"data-converter/csvxlsx","excel-to-csv":"data-converter/xlsxcsv","format-json":"json-toolkit/format","compare-json":"json-toolkit/compare","password-generator":"password-toolkit/generator","encode-url":"url-toolkit/encode","decode-url":"url-toolkit/decode","age-calculator":"date-time-toolkit/age"},"instructions":{"pdf-toolkit":"Select your files, check the page order and settings, then run the operation. Download the new PDF or archive before leaving.","word-toolkit":"Choose a DOCX file and process it. Review the selected view before copying or downloading the content.","text-toolkit":"Paste your text and choose the settings. Run the operation, then copy the result or reuse it in another operation.","image-toolkit":"Choose an image and adjust the settings. Process the image, then download it or use the result as your next input.","file-toolkit":"Select your files or archive. Review the file names and contents before downloading the result.","spreadsheet-toolkit":"Choose a spreadsheet and check the sheet and column settings. Review the result before exporting it.","json-toolkit":"Paste JSON or load a file. Run the selected operation and correct any reported errors before copying the result.","date-time-toolkit":"Enter the dates or times and check the units. Review the result with the selected time zone in mind.","password-toolkit":"Choose the length and character options for new passwords. Use sample values when checking password strength.","markdown-editor":"Write or paste Markdown. Check the preview and save a copy as Markdown or HTML.","csv-viewer-editor":"Open a CSV file or create a table. Edit the cells, then download a copy to keep your changes."}}, async () => {
  if (!window.xavertOperations) await import("/assets/js/toolkit-navigation.js");
  return window.xavertOperations;
});
