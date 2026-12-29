"use strict";

(() => {
    const getCards = group => Array.from(group.querySelectorAll(".card-link"));
    function setupSearch(source, toolSearch, searchResults, navigate) {
      const categories = Array.from(source.querySelectorAll(".tool-category"));

      // Previous search names and keywords, keyed by the existing operation route.
      const operationAliases = {
        "pdf-toolkit/merge": ["Merge PDF","unisci pdf","merge combine join multiple pdf documents"],
        "pdf-toolkit/split": ["Split PDF","dividi pdf","split separate divide pdf pages documents"],
        "pdf-toolkit/images": ["Images to PDF","immagini in pdf","images jpg jpeg png photos pictures to pdf"],
        "pdf-toolkit/pdfjpg": ["PDF to JPG","pdf in jpg","pdf to jpg pdf to jpeg export image"],
        "pdf-toolkit/rotate": ["Rotate PDF","ruota pdf","rotate pdf pages orientation sideways"],
        "pdf-toolkit/extract": ["Extract Pages","estrai pagine","extract select save pdf pages"],
        "pdf-toolkit/delete": ["Delete Pages","elimina pagine","remove delete pdf pages"],
        "pdf-toolkit/png": ["PDF to PNG","pdf in png","pdf to png convert pages to images"],
        "pdf-toolkit/watermark": ["Watermark PDF","filigrana pdf","watermark add logo text stamp pdf"],
        "pdf-toolkit/compress": ["Compress PDF","comprimi pdf","compress reduce shrink pdf file size"],
        "pdf-toolkit/reorder": ["Reorder Pages","riordina pagine","reorder rearrange move sort pdf pages"],
        "pdf-toolkit/numbers": ["Add Page Numbers","aggiungi numeri di pagina","add pdf page numbers numbering paginate"],
        "pdf-toolkit/sign": ["Sign PDF","firma pdf","sign a pdf signature place signature draw signature sign document handwritten autograph digital ink"],
        "pdf-toolkit/ocr": ["PDF OCR & Text Extraction","estrai testo pdf ocr","ocr scanned pdf extract recognize text"],
        "pdf-toolkit/compare": ["Compare PDFs","confronta pdf","compare pdf differences documents"],
        "pdf-toolkit/redact": ["Redact PDF","oscura pdf","redact cover hide censor sensitive private information pdf"],
        "pdf-toolkit/crop": ["Crop PDF","ritaglia pdf","crop trim margins pdf pages"],
        "color-toolkit/converter": ["Color Format Converter","converti formato colore","convert colors color formats rgb hex hsl"],
        "color-toolkit/generator": ["Random Color Generator","genera colore casuale","random color generate hexadecimal swatches"],
        "color-toolkit/contrast": ["Contrast Checker","verifica contrasto","accessibility contrast check wcag colors"],
        "color-toolkit/palette": ["Palette Generator","genera palette","generate color palette color combinations"],
        "date-time-toolkit/difference": ["Date Difference","differenza tra date","date difference between dates days"],
        "date-time-toolkit/age": ["Age Calculator","calcola eta","age calculate birthday years months days"],
        "date-time-toolkit/timestamp": ["Timestamp Converter","converti timestamp","convert epoch unix timestamp datetime"],
        "date-time-toolkit/timezone": ["Time Zone Converter / World Time","fuso orario orologio mondiale","convert time zones world clock international timezone"],
        "date-time-toolkit/dateadd": ["Add / Subtract Days","aggiungi sottrai giorni","add subtract days dates offset"],
        "date-time-toolkit/countdown": ["Countdown Calculator","conto alla rovescia","countdown remaining days timer to date"],
        "data-converter/csvxlsx": ["CSV to XLSX","csv in xlsx","csv to excel xlsx spreadsheet conversion"],
        "data-converter/xlsxcsv": ["XLSX to CSV","xlsx in csv","excel xlsx to csv spreadsheet conversion"],
        "data-converter/xlsxjson": ["XLSX to JSON","xlsx in json","excel xlsx to json spreadsheet conversion"],
        "data-converter/jsonxlsx": ["JSON to XLSX","json in xlsx","json to excel xlsx spreadsheet conversion"],
        "data-converter/jsoncsv": ["JSON to CSV","json in csv","json to csv conversion"],
        "data-converter/csvjson": ["CSV to JSON","csv in json","csv to json conversion"],
        "data-converter/xmljson": ["XML to JSON","xml in json","xml to json conversion"],
        "data-converter/jsonxml": ["JSON to XML","json in xml","json to xml conversion"],
        "data-converter/jsonformat": ["JSON Formatter","formatta json","format beautify pretty print json"],
        "data-converter/jsonminify": ["JSON Minifier","comprimi json","minify compress compact json"],
        "data-converter/jsonvalidate": ["JSON Validator","valida json","validate check json syntax"],
        "data-converter/xmlformat": ["XML Formatter","formatta xml","format beautify pretty print xml"],
        "data-converter/xmlminify": ["XML Minifier","comprimi xml","minify compress compact xml"],
        "data-converter/xmlvalidate": ["XML Validator","valida xml","validate check xml syntax"],
        "image-toolkit/resize": ["Resize Image","ridimensiona immagine","resize image photo dimensions scale picture"],
        "image-toolkit/crop": ["Crop Image","ritaglia immagine","crop trim image photo picture"],
        "image-toolkit/compress": ["Compress Image","comprimi immagine","compress shrink image photo reduce filesize"],
        "image-toolkit/convert": ["Convert Image","converti immagine","convert conversion image png jpg webp avif file format"],
        "image-toolkit/rotate": ["Rotate Image","ruota immagine","rotate photo image orientation turn"],
        "image-toolkit/flip": ["Flip Image","capovolgi immagine","flip image photo mirror horizontal vertical"],
        "image-toolkit/watermark": ["Watermark Image","filigrana immagine","watermark photo image add text logo"],
        "image-toolkit/grayscale": ["Grayscale Image","immagine in bianco e nero","grayscale black and white photo image"],
        "image-toolkit/metadata": ["Clean Metadata","rimuovi metadati","remove clean image photo metadata exif privacy"],
        "image-toolkit/pdf": ["Image to PDF","foto in pdf","image photo picture jpg png to pdf conversion"],
        "password-toolkit/generator": ["Password Generator","genera password","generate random password secure"],
        "password-toolkit/checker": ["Password Strength Checker","verifica sicurezza password","check password strength strength test"],
        "password-toolkit/passphrase": ["Passphrase Generator","genera frase segreta","generate passphrase memorable secure words password"],
        "password-toolkit/hash": ["Hash Generator","genera hash","password hash digest secure cryptographic hash"],
        "text-toolkit/counter": ["Word & Character Counter","conta parole e caratteri","count words characters text statistics"],
        "text-toolkit/case": ["Case Converter","maiuscole minuscole","convert text case upper lower title"],
        "text-toolkit/spaces": ["Remove Extra Spaces","rimuovi spazi extra","remove extra spaces clean whitespace text"],
        "text-toolkit/duplicates": ["Remove Duplicate Lines","rimuovi righe duplicate","remove duplicate lines repeated text"],
        "text-toolkit/sort": ["Sort Lines","ordina righe","sort lines alphabetize text"],
        "text-toolkit/findreplace": ["Find & Replace","trova e sostituisci","find and replace text search replace words"],
        "text-toolkit/slug": ["Text to Slug","testo in slug","convert text to url slug web address"],
        "text-toolkit/url": ["URL Encode / Decode","codifica decodifica url","encode decode url percent encoding text"],
        "text-toolkit/base64": ["Base64 Encode / Decode","codifica decodifica base64","encode decode base64 text"],
        "url-toolkit/encode": ["URL Encode","codifica url","url encode percent escape encode uri"],
        "url-toolkit/decode": ["URL Decode","decodifica url","url decode percent unescape uri"],
        "url-toolkit/parse": ["Parse URL","analizza url","parse inspect analyze URL parameters query"],
        "url-toolkit/utm": ["UTM Builder","crea utm","utm campaign builder tracking url parameters"]
      };

      const taxAliases = [
        "tax", "tax id", "tax ids", "tax number", "tax identifier", "tax identification number",
        "codice fiscale", "codice fiscale inverso", "partita iva", "vat", "vat number",
        "tin", "cf", "iva", "dni", "nie", "cpf", "pesel", "tva", "ust idnr",
        "btw", "nif", "uid", "utr", "ein", "pan", "belfiore", "omocodia",
        "numéro fiscal", "identifiant fiscal", "código fiscal", "número de identificación fiscal",
        "steueridentifikationsnummer", "steuernummer", "código tributário", "رقم التعريف الضريبي", "纳税人识别号"
      ];
      const extraSearchTerms = {
        "json-toolkit.html": "json editor json formatter validator minifier beautifier compare escape unescape",
        "xml-json-converter.html": "xml json convert transform both ways",
        "xml-formatter-validator.html": "xml formatting validation minifier",
        "yaml-json-converter.html": "yaml to json json to yaml yml",
        "markdown-editor.html": "markdown edit render live preview to html",
        "jwt-decoder.html": "decode json web token inspect jwt",
        "jwt-generator.html": "create jwt token sign generate",
        "meta-tag-generator.html": "seo meta title description html head tags",
        "open-graph-generator.html": "open graph og tags social sharing twitter card",
        "markup-generator.html": "schema markup json ld structured data faq recipe product",
        "robots-generator.html": "robots txt generate seo indexing crawler",
        "sitemap-generator.html": "sitemap xml sitemap seo urls",
        "lorem-ipsum-generator.html": "placeholder dummy text filler",
        "css-minifier.html": "compress minify format css beautify",
        "html-minifier.html": "compress minify html source markup",
        "javascript-formatter-minifier.html": "beautify pretty print minify javascript js",
        "sql-formatter.html": "sql format beautify query pretty",
        "sql-minifier.html": "sql minify compact shrink query",
        "cron-expression-generator.html": "cron schedule task expression scheduler",
        "htaccess-generator.html": "apache htaccess rewrite redirect force https security headers",
        "env-generator.html": "environment env variables dotenv secrets config",
        "regex-tester.html": "regular expression regex tester pattern matching",
        "base64-toolkit.html": "base64 encode decode convert text",
        "html-entity-encoder-decoder.html": "html entities encode decode special symbols escape",
        "uuid-generator.html": "generate uuid guid random identifier",
        "file-hash-checker.html": "hash file verify checksum sha256 sha512 digest integrity",
        "hash-generator.html": "hash text md5 sha1 sha256 sha512",
        "diff-checker.html": "compare texts text diff differences",
        "http-header-analyzer.html": "inspect response http security headers server cache",
        "user-agent-parser.html": "user agent parse device browser detector",
        "image-toolkit.html": "image format conversion converter jpeg jpg png webp photo editor",
        "international-tax-toolkit.html": "TIN tax identifier Italy CF Belfiore omocodia VAT Spain DNI NIE Brazil CPF Poland PESEL France TVA Germany USt IdNr Netherlands BTW Portugal NIF Switzerland UID UK UTR US EIN India PAN batch validation XLSX tax id tax number codice fiscale partita iva",
        "id-administrative.html": "identita copie documenti allegati scanner pdf ocr",
        "compose-pdf.html": "compose arrange layout sheets pdf jpg png print millimetres",
        "smart-spreadsheet-compare.html": "compare spreadsheets excel xlsx csv diff differences rows keys confronto confronta fogli differenze",
        "image-redact-annotate.html": "blackout redact annotate privacy blur pixelate arrow highlight oscurare foto annotare",
        "storage-cleaner.html": "free up space duplicate files similar photos large videos screenshots blurry images iphone android pc pulizia memoria foto simili video pesanti",
        "bulk-rename.html": "batch rename files prefix suffix numbering rinomina file multipli",
        "zip-manager.html": "zip archive unzip extract folder create compress files estrai cartelle archivio",
        "word-toolkit.html": "word docx document preview convert to html markdown txt extract text",
        "background-remover.html": "remove background photo transparent background picture",
        "image-to-text-ocr.html": "scan image ocr extract text picture",
        "image-metadata-exif-cleaner.html": "exif remove metadata gps photo privacy",
        "svg-toolkit.html": "svg optimize sanitize convert vector png",
        "favicon-generator.html": "favicon ico pwa icon logo generator apple touch",
        "image-upscaler.html": "upscale enlarge photo super resolution image ai",
        "color-palette-extractor.html": "extract photo colors color palette",
        "qr-generator.html": "qr generator create code wifi vcard",
        "qr-code-scanner-reader.html": "scan read decode qr barcode image camera",
        "barcode-generator.html": "barcode generate code128 ean13 product labels",
        "unix-timestamp-converter.html": "epoch timestamp unix convert seconds datetime",
        "unit-converter.html": "unit convert km miles kilograms pounds celsius fahrenheit",
        "word-character-counter.html": "word counter characters length text",
        "case-converter.html": "snake case kebab camel title upper lower case",
        "spreadsheet-toolkit.html": "excel spreadsheet xlsx csv ods edit clean merge remove duplicates",
        "csv-viewer-editor.html": "csv viewer spreadsheet editor tables",
        "ai-brief-builder.html": "ai prompt task instructions structured brief",
        "ai-response-reviewer.html": "verify check ai response facts review claims"
};

      const {normalizeSearch} = AppShell;

      const tools = categories.flatMap((category) => {
        const categoryTitle =
          category.querySelector(".category-title")?.textContent.trim() || "XAVERT";

        return getCards(category).map((card) => {
          const title = card.querySelector("h3")?.textContent.trim() || "Tool";
          const description =
            card.querySelector("p")?.textContent.replace(/\s+/g, " ").trim() || "";
          const href = card.getAttribute("href") || "#";

          const keywords = extraSearchTerms[href.slice(6)] || "";
          return {
            title,
            previous: card.dataset.previous,
            operation: card.dataset.operation,
            heading: card.querySelector("h3"),
            names: [title, ...(href === "tools/international-tax-toolkit.html" ? taxAliases : []), card.dataset.previous, card.dataset.it, ...(href === "tools/storage-cleaner.html"
              ? ["duplicate files", "similar photos", "large videos", "foto duplicate", "libera spazio"] : [])].map(normalizeSearch),
            category: categoryTitle,
            href,
            searchable: normalizeSearch(
              `${title} ${card.dataset.previous || ""} ${description} ${card.dataset.terms || ""} ${categoryTitle} ${card.dataset.it || ""} ${keywords}`
            ),
          };
        });
      });

      const synonyms = {
        "pdf-toolkit/images": ["jpg to pdf", "jpeg to pdf", "png to pdf", "photos to pdf", "jpg in pdf", "jpeg in pdf", "png in pdf"],
        "pdf-toolkit/pdfjpg": ["pdf to jpeg", "pdf in jpeg"],
        "pdf-toolkit/compare": ["compare pdf", "compare pdf files", "compare pdf documents", "confronta file pdf"],

        "pdf-toolkit/watermark": ["watermark"],
        "image-toolkit/watermark": ["watermark"],
        "pdf-toolkit/merge": ["join pdf", "combine pdf", "merge pdf files", "fusionner des pdf", "unir pdf", "pdf zusammenfügen", "połącz pdf", "دمج pdf", "合并pdf"],
        "pdf-toolkit/ocr": ["pdf ocr", "ocr pdf", "extract text from pdf"],
        "pdf-toolkit/delete": ["remove pdf pages"],
        "image-toolkit/resize": ["resize photo", "resize picture"],
        "image-toolkit/redact": ["redact image", "annotate image"],
        "json-toolkit/format": ["beautify json", "pretty print json"],
        "json-toolkit/escape": ["escape json", "unescape json"],
        "file-toolkit/open": ["unzip", "extract zip", "open zip"],
        "file-toolkit/zip": ["create zip", "zip files"],
        "word-toolkit/preview": ["view docx", "open docx"],
        "word-toolkit/text": ["docx to text", "word to text"],
        "word-toolkit/html": ["docx to html", "word to html"],
        "word-toolkit/markdown": ["docx to markdown", "word to markdown"],
        "word-toolkit/assets": ["extract word images", "extract docx images"],
        "spreadsheet-toolkit/compare": ["compare excel files", "compare xlsx"],
        "spreadsheet-toolkit/edit": ["edit xlsx", "edit excel"],
        "javascript-formatter-minifier/beautify": ["js formatter", "format js"],
        "javascript-formatter-minifier/minify": ["js minifier", "minify js"],
        "yaml-json-converter/yaml-json": ["yml to json"],
        "yaml-json-converter/json-yaml": ["json to yml"],
        "text-toolkit/case": ["change capitalisation"],
        "color-toolkit/converter": ["convert a colour"],
        "color-toolkit/generator": ["random colour"]
      };
      const catalog = [...tools];
      for (const operation of window.xavertOperations || []) {
        const { slug, key, title, description, href } = operation;
        const parent = tools.find(tool => tool.href === href.split("?")[0]);
        const id = slug + "/" + key;
        const [previous, alias, keywords] = operationAliases[id] || [];
        const category = parent?.title || slug.replaceAll("-", " ");
        const names = [title, category + " " + title, parent?.previous && parent.previous + " " + title, previous, alias, ...(synonyms[id] || [])].filter(Boolean).map(normalizeSearch);
        const published = tools.find(tool => tool.operation === id);
        if (published) {
          published.names.push(...names);
          published.searchable += " " + normalizeSearch([...names, description, keywords, key].join(" "));
          continue;
        }
        catalog.push({
          title, href, category, names, action: true,
          searchable: normalizeSearch([...names, description, category, keywords, key].join(" "))
        });
      }

      let visibleResults = [];
      let activeIndex = -1;

      function closeResults() {
        visibleResults = [];
        activeIndex = -1;
        searchResults.innerHTML = "";
        searchResults.hidden = true;
        toolSearch.setAttribute("aria-expanded", "false");
        toolSearch.removeAttribute("aria-activedescendant");
      }

      function scoreTool(tool, query) {
        const title = tool.names[0];
        const displayed = tool.heading && normalizeSearch(tool.heading.textContent);
        if (displayed === query) return 190;

        const terms = query.split(" ").filter(Boolean).filter(word => !["to", "a", "an", "the", "please", "how", "my", "for", "with"].includes(word));
        if (tool.names.includes(query)) return 190;
        if (displayed && displayed !== title && displayed.includes(query)) return 110;
        // A broad search like "pdf" should find the PDF Toolkit, rather than
        // flood the suggestions with 18 separate PDF operations.
        if (tool.action && !terms.some(word => !["pdf", "tool", "toolkit", "converter", "conversion", "image", "images", "text", "data", "file", "files", "document", "documents", "color", "date", "time", "url", "password"].includes(word))) return 0;

        if ((tool.action || tool.operation) && tool.names.some(name => name.split(" ").length === 2 &&
            name.split(" ").reverse().join(" ") === query)) return 155;
        const meaningful = term => !["a","an","the","to","from","of","and","for","with"].includes(term);
        const words = title.split(" ").filter(meaningful);
        const requested = query.split(" ").filter(meaningful);
        if ((tool.action || tool.operation) && requested.length > 1 && words.length === requested.length &&
            words.every(word => requested.includes(word)) && !title.includes(" to ")) return 155;
        if (title.startsWith(query)) return tool.action ? 135 : 140;
        if (title.includes(query)) return tool.action ? 115 : 110;
        if (terms.length && terms.every(word => title.split(" ").includes(word))) return tool.action ? 105 : 100;
        if (tool.searchable.includes(query)) return 80;
        if (terms.length && terms.every(word => tool.searchable.split(" ").some(term => term.startsWith(word)))) return 65;
        return 0;
      }

      function setActive(index) {
        const items = Array.from(
          searchResults.querySelectorAll(".search-result-item"),
        );

        if (!items.length) {
          activeIndex = -1;
          return;
        }

        activeIndex = Math.max(0, Math.min(index, items.length - 1));

        items.forEach((item, itemIndex) => {
          const active = itemIndex === activeIndex;
          item.classList.toggle("is-active", active);
          item.setAttribute("aria-selected", String(active));
        });

        const activeItem = items[activeIndex];

        if (activeItem) {
          toolSearch.setAttribute("aria-activedescendant", activeItem.id);
          activeItem.scrollIntoView({ block: "nearest" });
        }
      }

      function renderResults() {
        const raw = normalizeSearch(toolSearch.value);
        const query = raw.replace(/^(?:how (?:can|do) i|can you|please|come posso|vorrei|comment|como puedo) /, "").replace(/ (?:please|per favore|por favor)$/, "") || raw;
        const aliases = {
          unisci:"merge", unire:"merge", dividi:"split", dividere:"split", comprimi:"compress",
          comprimere:"compress", immagini:"images", foto:"image", ruota:"rotate", estrai:"extract",
          pagine:"pages", elimina:"remove", converti:"convert", convertire:"convert", testo:"text",
          confronta:"compare", confrontare:"compare", rimuovi:"remove", sfondo:"background",
          ridimensiona:"resize", genera:"generate", crea:"generate", pulisci:"clean"
        };
        const english = query.replace(/^(?:convert|converti|convertire) (.+ (?:to|in) .+)$/, "$1").split(" ").map(word => Object.hasOwn(aliases, word) ? aliases[word] : word).join(" ");

        if (!query) {
          closeResults();
          return;
        }

        visibleResults = catalog
          .map((tool) => ({
            ...tool,
            score: Math.max(scoreTool(tool, query), scoreTool(tool, english)),
          }))
          .filter((tool) => tool.score > 0)
          .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))
          .slice(0, 8);

        // Keep reverse conversions and loose keyword matches out of exact results.
        if (visibleResults[0]?.score === 190) {
          visibleResults = visibleResults.filter(tool => tool.score === 190);
        }
        activeIndex = -1;
        toolSearch.removeAttribute("aria-activedescendant");
        searchResults.innerHTML = "";

        if (!visibleResults.length) {
          const empty = document.createElement("div");
          empty.className = "search-empty";
          empty.setAttribute("role", "status");
          empty.textContent = "No tools found. Try another tool name or task.";
          searchResults.appendChild(empty);
        } else {
          visibleResults.forEach((tool, index) => {
            const link = document.createElement("a");
            link.className = "search-result-item";
            link.href = source === document ? tool.href : "/" + tool.href;
            link.tabIndex = -1;
            link.id = `search-result-${index}`;
            link.setAttribute("role", "option");
            link.setAttribute("aria-selected", "false");

            const title = document.createElement("span");
            title.className = "search-result-title";
            title.textContent = tool.heading?.textContent.trim() || tool.title;

            const meta = document.createElement("span");
            meta.className = "search-result-meta";
            meta.textContent = tool.category;

            link.append(title, meta);
            searchResults.appendChild(link);
          });
        }

        searchResults.scrollTop = 0;
        searchResults.hidden = false;
        toolSearch.setAttribute("aria-expanded", "true");
      }

      toolSearch.addEventListener("input", renderResults);

      toolSearch.addEventListener("focus", () => {
        if (toolSearch.value.trim()) {
          renderResults();
        }
      });

      toolSearch.addEventListener("keydown", (event) => {
        if (event.isComposing || event.keyCode === 229) return;
        if (event.key === "Escape") {
          event.preventDefault();
          toolSearch.select();
          closeResults();
          return;
        }

        if (event.key === "Enter") {
          event.preventDefault();
          if (searchResults.hidden) renderResults();
          const [first, second] = visibleResults;
          const unique = first?.score >= 155 && (!second || first.score > second.score);
          const target = activeIndex >= 0 ? visibleResults[activeIndex] : unique ? first : null;
          if (target) navigate(target.href);
          return;
        }
        if (searchResults.hidden || !visibleResults.length) return;

        if (event.key === "ArrowDown") {
          event.preventDefault();
          setActive(activeIndex + 1);
          return;
        }

        if (event.key === "ArrowUp") {
          event.preventDefault();
          setActive(
            activeIndex <= 0 ? visibleResults.length - 1 : activeIndex - 1,
          );
          return;
        }

      });

      return { renderResults, closeResults };
    }

    function setupDirectory() {
      const toolSearch = document.getElementById("toolSearch");
      const searchResults = document.getElementById("searchResults");
      const categories = Array.from(document.querySelectorAll(".tool-category"));
      const legacy = new URLSearchParams(location.search).get("category");
      const directory = document.getElementById("directory");
      const links = Array.from(directory.querySelectorAll(".card-link"));
      if (links.some(link => link.dataset.legacy === legacy)) {
        directory.open = true;
        for (const link of links) link.hidden = link.dataset.legacy !== legacy;
        for (const group of categories) group.hidden = !getCards(group).some(link => !link.hidden);
        directory.querySelector("summary").textContent = "Previous selection · Close to show all tools";
        directory.addEventListener("toggle", () => {
          if (directory.open) return;
          for (const item of [...links, ...categories]) item.hidden = false;
          directory.querySelector("summary").textContent = "All tools";
          history.replaceState(null, "", "/#services");
        });
        directory.scrollIntoView();
      }

      const {closeResults} = setupSearch(document, toolSearch, searchResults, href => window.location.assign(href));
      document.addEventListener("keydown", (event) => {
        if (event.defaultPrevented || event.isComposing || event.altKey || document.querySelector("dialog[open]")) return;
        const target = event.target;
        const isTyping =
          target instanceof HTMLInputElement ||
          target instanceof HTMLTextAreaElement ||
          target instanceof HTMLSelectElement ||
          target?.isContentEditable;

        if (
          (!isTyping && event.key === "/") ||
          ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k")
        ) {
          event.preventDefault();
          if (document.documentElement.classList.contains("show-saved")) location.hash = "search";
          toolSearch.focus();
          toolSearch.select();
        }
      });

      document.addEventListener("click", (event) => {
        if (event.target !== toolSearch && !searchResults.contains(event.target)) {
          closeResults();
        }
      });

    }

    if (document.getElementById("toolSearch")) setupDirectory();
    else window.xavertSearch = setupSearch;
})();
