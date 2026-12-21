    "use strict";

    (() => {
      const toolSearch = document.getElementById("toolSearch");
      const searchResults = document.getElementById("searchResults");
      const categories = Array.from(document.querySelectorAll(".tool-category"));
      const getCards = group => Array.from(group.querySelectorAll(".card-link"));
      const legacy = new URLSearchParams(location.search).get("category");
      const directory = document.getElementById("directory");
      const links = Array.from(directory.querySelectorAll(".card-link"));
      if (links.some(link => link.dataset.legacy === legacy)) {
        directory.open = true;
        for (const link of links) link.hidden = link.dataset.legacy !== legacy;
        for (const group of categories) group.hidden = !getCards(group).some(link => !link.hidden);
        directory.querySelector("summary").textContent = "Selezione precedente · Chiudi per mostrare tutto";
        directory.addEventListener("toggle", () => {
          if (directory.open) return;
          for (const item of [...links, ...categories]) item.hidden = false;
          directory.querySelector("summary").textContent = "Tutti gli strumenti";
          history.replaceState(null, "", "/#services");
        });
        directory.scrollIntoView();
      }

      // Every main tool is indexed from its existing homepage link.
      // Actions below use real modes exposed by eight multi-tool pages.
      // Never create a deep link unless that page supports ?tool=mode.
      const actionIndex = [
        {
                "title": "Merge PDF",
                "it": "unisci pdf",
                "category": "PDF Toolkit · Action",
                "href": "tools/pdf-toolkit.html?tool=merge",
                "keywords": "merge combine join multiple pdf documents",
                "action": true
        },
        {
                "title": "Split PDF",
                "it": "dividi pdf",
                "category": "PDF Toolkit · Action",
                "href": "tools/pdf-toolkit.html?tool=split",
                "keywords": "split separate divide pdf pages documents",
                "action": true
        },
        {
                "title": "Images to PDF",
                "it": "immagini in pdf",
                "category": "PDF Toolkit · Action",
                "href": "tools/pdf-toolkit.html?tool=images",
                "keywords": "images jpg jpeg png photos pictures to pdf",
                "action": true
        },
        {
                "title": "PDF to JPG",
                "it": "pdf in jpg",
                "category": "PDF Toolkit · Action",
                "href": "tools/pdf-toolkit.html?tool=pdfjpg",
                "keywords": "pdf to jpg pdf to jpeg export image",
                "action": true
        },
        {
                "title": "Rotate PDF",
                "it": "ruota pdf",
                "category": "PDF Toolkit · Action",
                "href": "tools/pdf-toolkit.html?tool=rotate",
                "keywords": "rotate pdf pages orientation sideways",
                "action": true
        },
        {
                "title": "Extract Pages",
                "it": "estrai pagine",
                "category": "PDF Toolkit · Action",
                "href": "tools/pdf-toolkit.html?tool=extract",
                "keywords": "extract select save pdf pages",
                "action": true
        },
        {
                "title": "Delete Pages",
                "it": "elimina pagine",
                "category": "PDF Toolkit · Action",
                "href": "tools/pdf-toolkit.html?tool=delete",
                "keywords": "remove delete pdf pages",
                "action": true
        },
        {
                "title": "PDF to PNG",
                "it": "pdf in png",
                "category": "PDF Toolkit · Action",
                "href": "tools/pdf-toolkit.html?tool=png",
                "keywords": "pdf to png convert pages to images",
                "action": true
        },
        {
                "title": "Watermark PDF",
                "it": "filigrana pdf",
                "category": "PDF Toolkit · Action",
                "href": "tools/pdf-toolkit.html?tool=watermark",
                "keywords": "watermark add logo text stamp pdf",
                "action": true
        },
        {
                "title": "Compress PDF",
                "it": "comprimi pdf",
                "category": "PDF Toolkit · Action",
                "href": "tools/pdf-toolkit.html?tool=compress",
                "keywords": "compress reduce shrink pdf file size",
                "action": true
        },
        {
                "title": "Reorder Pages",
                "it": "riordina pagine",
                "category": "PDF Toolkit · Action",
                "href": "tools/pdf-toolkit.html?tool=reorder",
                "keywords": "reorder rearrange move sort pdf pages",
                "action": true
        },
        {
                "title": "Add Page Numbers",
                "it": "aggiungi numeri di pagina",
                "category": "PDF Toolkit · Action",
                "href": "tools/pdf-toolkit.html?tool=numbers",
                "keywords": "add pdf page numbers numbering paginate",
                "action": true
        },
        {
                "title": "Sign PDF",
                "it": "firma pdf",
                "category": "PDF Toolkit · Action",
                "href": "tools/pdf-toolkit.html?tool=sign",
                "keywords": "sign a pdf signature place signature draw signature sign document handwritten autograph digital ink",
                "action": true
        },
        {
                "title": "PDF OCR & Text Extraction",
                "it": "estrai testo pdf ocr",
                "category": "PDF Toolkit · Action",
                "href": "tools/pdf-toolkit.html?tool=ocr",
                "keywords": "ocr scanned pdf extract recognize text",
                "action": true
        },
        {
                "title": "Compare PDFs",
                "it": "confronta pdf",
                "category": "PDF Toolkit · Action",
                "href": "tools/pdf-toolkit.html?tool=compare",
                "keywords": "compare pdf differences documents",
                "action": true
        },
        {
                "title": "Redact PDF",
                "it": "oscura pdf",
                "category": "PDF Toolkit · Action",
                "href": "tools/pdf-toolkit.html?tool=redact",
                "keywords": "redact cover hide censor sensitive private information pdf",
                "action": true
        },
        {
                "title": "Crop PDF",
                "it": "ritaglia pdf",
                "category": "PDF Toolkit · Action",
                "href": "tools/pdf-toolkit.html?tool=crop",
                "keywords": "crop trim margins pdf pages",
                "action": true
        },
        {
                "title": "Color Format Converter",
                "it": "converti formato colore",
                "category": "Color Toolkit · Action",
                "href": "tools/color-toolkit.html?tool=converter",
                "keywords": "convert colors color formats rgb hex hsl",
                "action": true
        },
        {
                "title": "Random Color Generator",
                "it": "genera colore casuale",
                "category": "Color Toolkit · Action",
                "href": "tools/color-toolkit.html?tool=generator",
                "keywords": "random color generate hexadecimal swatches",
                "action": true
        },
        {
                "title": "Contrast Checker",
                "it": "verifica contrasto",
                "category": "Color Toolkit · Action",
                "href": "tools/color-toolkit.html?tool=contrast",
                "keywords": "accessibility contrast check wcag colors",
                "action": true
        },
        {
                "title": "Palette Generator",
                "it": "genera palette",
                "category": "Color Toolkit · Action",
                "href": "tools/color-toolkit.html?tool=palette",
                "keywords": "generate color palette color combinations",
                "action": true
        },
        {
                "title": "Date Difference",
                "it": "differenza tra date",
                "category": "Date & Time Toolkit · Action",
                "href": "tools/date-time-toolkit.html?tool=difference",
                "keywords": "date difference between dates days",
                "action": true
        },
        {
                "title": "Age Calculator",
                "it": "calcola eta",
                "category": "Date & Time Toolkit · Action",
                "href": "tools/date-time-toolkit.html?tool=age",
                "keywords": "age calculate birthday years months days",
                "action": true
        },
        {
                "title": "Timestamp Converter",
                "it": "converti timestamp",
                "category": "Date & Time Toolkit · Action",
                "href": "tools/date-time-toolkit.html?tool=timestamp",
                "keywords": "convert epoch unix timestamp datetime",
                "action": true
        },
        {
                "title": "Time Zone Converter / World Time",
                "it": "fuso orario orologio mondiale",
                "category": "Date & Time Toolkit · Action",
                "href": "tools/date-time-toolkit.html?tool=timezone",
                "keywords": "convert time zones world clock international timezone",
                "action": true
        },
        {
                "title": "Add / Subtract Days",
                "it": "aggiungi sottrai giorni",
                "category": "Date & Time Toolkit · Action",
                "href": "tools/date-time-toolkit.html?tool=dateadd",
                "keywords": "add subtract days dates offset",
                "action": true
        },
        {
                "title": "Countdown Calculator",
                "it": "conto alla rovescia",
                "category": "Date & Time Toolkit · Action",
                "href": "tools/date-time-toolkit.html?tool=countdown",
                "keywords": "countdown remaining days timer to date",
                "action": true
        },
        {
                "title": "CSV to XLSX",
                "it": "csv in xlsx",
                "category": "Data Converter · Action",
                "href": "tools/data-converter.html?tool=csvxlsx",
                "keywords": "csv to excel xlsx spreadsheet conversion",
                "action": true
        },
        {
                "title": "XLSX to CSV",
                "it": "xlsx in csv",
                "category": "Data Converter · Action",
                "href": "tools/data-converter.html?tool=xlsxcsv",
                "keywords": "excel xlsx to csv spreadsheet conversion",
                "action": true
        },
        {
                "title": "XLSX to JSON",
                "it": "xlsx in json",
                "category": "Data Converter · Action",
                "href": "tools/data-converter.html?tool=xlsxjson",
                "keywords": "excel xlsx to json spreadsheet conversion",
                "action": true
        },
        {
                "title": "JSON to XLSX",
                "it": "json in xlsx",
                "category": "Data Converter · Action",
                "href": "tools/data-converter.html?tool=jsonxlsx",
                "keywords": "json to excel xlsx spreadsheet conversion",
                "action": true
        },
        {
                "title": "JSON to CSV",
                "it": "json in csv",
                "category": "Data Converter · Action",
                "href": "tools/data-converter.html?tool=jsoncsv",
                "keywords": "json to csv conversion",
                "action": true
        },
        {
                "title": "CSV to JSON",
                "it": "csv in json",
                "category": "Data Converter · Action",
                "href": "tools/data-converter.html?tool=csvjson",
                "keywords": "csv to json conversion",
                "action": true
        },
        {
                "title": "XML to JSON",
                "it": "xml in json",
                "category": "Data Converter · Action",
                "href": "tools/data-converter.html?tool=xmljson",
                "keywords": "xml to json conversion",
                "action": true
        },
        {
                "title": "JSON to XML",
                "it": "json in xml",
                "category": "Data Converter · Action",
                "href": "tools/data-converter.html?tool=jsonxml",
                "keywords": "json to xml conversion",
                "action": true
        },
        {
                "title": "JSON Formatter",
                "it": "formatta json",
                "category": "Data Converter · Action",
                "href": "tools/data-converter.html?tool=jsonformat",
                "keywords": "format beautify pretty print json",
                "action": true
        },
        {
                "title": "JSON Minifier",
                "it": "comprimi json",
                "category": "Data Converter · Action",
                "href": "tools/data-converter.html?tool=jsonminify",
                "keywords": "minify compress compact json",
                "action": true
        },
        {
                "title": "JSON Validator",
                "it": "valida json",
                "category": "Data Converter · Action",
                "href": "tools/data-converter.html?tool=jsonvalidate",
                "keywords": "validate check json syntax",
                "action": true
        },
        {
                "title": "XML Formatter",
                "it": "formatta xml",
                "category": "Data Converter · Action",
                "href": "tools/data-converter.html?tool=xmlformat",
                "keywords": "format beautify pretty print xml",
                "action": true
        },
        {
                "title": "XML Minifier",
                "it": "comprimi xml",
                "category": "Data Converter · Action",
                "href": "tools/data-converter.html?tool=xmlminify",
                "keywords": "minify compress compact xml",
                "action": true
        },
        {
                "title": "XML Validator",
                "it": "valida xml",
                "category": "Data Converter · Action",
                "href": "tools/data-converter.html?tool=xmlvalidate",
                "keywords": "validate check xml syntax",
                "action": true
        },
        {
                "title": "Resize Image",
                "it": "ridimensiona immagine",
                "category": "Image Toolkit · Action",
                "href": "tools/image-toolkit.html?tool=resize",
                "keywords": "resize image photo dimensions scale picture",
                "action": true
        },
        {
                "title": "Crop Image",
                "it": "ritaglia immagine",
                "category": "Image Toolkit · Action",
                "href": "tools/image-toolkit.html?tool=crop",
                "keywords": "crop trim image photo picture",
                "action": true
        },
        {
                "title": "Compress Image",
                "it": "comprimi immagine",
                "category": "Image Toolkit · Action",
                "href": "tools/image-toolkit.html?tool=compress",
                "keywords": "compress shrink image photo reduce filesize",
                "action": true
        },
        {
                "title": "Convert Image",
                "it": "converti immagine",
                "category": "Image Toolkit · Action",
                "href": "tools/image-toolkit.html?tool=convert",
                "keywords": "convert conversion image png jpg webp heic heif avif file format",
                "action": true
        },
        {
                "title": "Rotate Image",
                "it": "ruota immagine",
                "category": "Image Toolkit · Action",
                "href": "tools/image-toolkit.html?tool=rotate",
                "keywords": "rotate photo image orientation turn",
                "action": true
        },
        {
                "title": "Flip Image",
                "it": "capovolgi immagine",
                "category": "Image Toolkit · Action",
                "href": "tools/image-toolkit.html?tool=flip",
                "keywords": "flip image photo mirror horizontal vertical",
                "action": true
        },
        {
                "title": "Watermark Image",
                "it": "filigrana immagine",
                "category": "Image Toolkit · Action",
                "href": "tools/image-toolkit.html?tool=watermark",
                "keywords": "watermark photo image add text logo",
                "action": true
        },
        {
                "title": "Grayscale Image",
                "it": "immagine in bianco e nero",
                "category": "Image Toolkit · Action",
                "href": "tools/image-toolkit.html?tool=grayscale",
                "keywords": "grayscale black and white photo image",
                "action": true
        },
        {
                "title": "Clean Metadata",
                "it": "rimuovi metadati",
                "category": "Image Toolkit · Action",
                "href": "tools/image-toolkit.html?tool=metadata",
                "keywords": "remove clean image photo metadata exif privacy",
                "action": true
        },
        {
                "title": "Image to PDF",
                "it": "foto in pdf",
                "category": "Image Toolkit · Action",
                "href": "tools/image-toolkit.html?tool=pdf",
                "keywords": "image photo picture jpg png to pdf conversion",
                "action": true
        },
        {
                "title": "Password Generator",
                "it": "genera password",
                "category": "Password Toolkit · Action",
                "href": "tools/password-toolkit.html?tool=generator",
                "keywords": "generate random password secure",
                "action": true
        },
        {
                "title": "Password Strength Checker",
                "it": "verifica sicurezza password",
                "category": "Password Toolkit · Action",
                "href": "tools/password-toolkit.html?tool=checker",
                "keywords": "check password strength strength test",
                "action": true
        },
        {
                "title": "Passphrase Generator",
                "it": "genera frase segreta",
                "category": "Password Toolkit · Action",
                "href": "tools/password-toolkit.html?tool=passphrase",
                "keywords": "generate passphrase memorable secure words password",
                "action": true
        },
        {
                "title": "Hash Generator",
                "it": "genera hash",
                "category": "Password Toolkit · Action",
                "href": "tools/password-toolkit.html?tool=hash",
                "keywords": "password hash digest secure cryptographic hash",
                "action": true
        },
        {
                "title": "Word & Character Counter",
                "it": "conta parole e caratteri",
                "category": "Text Toolkit · Action",
                "href": "tools/text-toolkit.html?tool=counter",
                "keywords": "count words characters text statistics",
                "action": true
        },
        {
                "title": "Case Converter",
                "it": "maiuscole minuscole",
                "category": "Text Toolkit · Action",
                "href": "tools/text-toolkit.html?tool=case",
                "keywords": "convert text case upper lower title",
                "action": true
        },
        {
                "title": "Remove Extra Spaces",
                "it": "rimuovi spazi extra",
                "category": "Text Toolkit · Action",
                "href": "tools/text-toolkit.html?tool=spaces",
                "keywords": "remove extra spaces clean whitespace text",
                "action": true
        },
        {
                "title": "Remove Duplicate Lines",
                "it": "rimuovi righe duplicate",
                "category": "Text Toolkit · Action",
                "href": "tools/text-toolkit.html?tool=duplicates",
                "keywords": "remove duplicate lines repeated text",
                "action": true
        },
        {
                "title": "Sort Lines",
                "it": "ordina righe",
                "category": "Text Toolkit · Action",
                "href": "tools/text-toolkit.html?tool=sort",
                "keywords": "sort lines alphabetize text",
                "action": true
        },
        {
                "title": "Find & Replace",
                "it": "trova e sostituisci",
                "category": "Text Toolkit · Action",
                "href": "tools/text-toolkit.html?tool=findreplace",
                "keywords": "find and replace text search replace words",
                "action": true
        },
        {
                "title": "Text to Slug",
                "it": "testo in slug",
                "category": "Text Toolkit · Action",
                "href": "tools/text-toolkit.html?tool=slug",
                "keywords": "convert text to url slug web address",
                "action": true
        },
        {
                "title": "URL Encode / Decode",
                "it": "codifica decodifica url",
                "category": "Text Toolkit · Action",
                "href": "tools/text-toolkit.html?tool=url",
                "keywords": "encode decode url percent encoding text",
                "action": true
        },
        {
                "title": "Base64 Encode / Decode",
                "it": "codifica decodifica base64",
                "category": "Text Toolkit · Action",
                "href": "tools/text-toolkit.html?tool=base64",
                "keywords": "encode decode base64 text",
                "action": true
        },
        {
                "title": "URL Encode",
                "it": "codifica url",
                "category": "URL Toolkit · Action",
                "href": "tools/url-toolkit.html?tool=encode",
                "keywords": "url encode percent escape encode uri",
                "action": true
        },
        {
                "title": "URL Decode",
                "it": "decodifica url",
                "category": "URL Toolkit · Action",
                "href": "tools/url-toolkit.html?tool=decode",
                "keywords": "url decode percent unescape uri",
                "action": true
        },
        {
                "title": "Parse URL",
                "it": "analizza url",
                "category": "URL Toolkit · Action",
                "href": "tools/url-toolkit.html?tool=parse",
                "keywords": "parse inspect analyze URL parameters query",
                "action": true
        },
        {
                "title": "UTM Builder",
                "it": "crea utm",
                "category": "URL Toolkit · Action",
                "href": "tools/url-toolkit.html?tool=utm",
                "keywords": "utm campaign builder tracking url parameters",
                "action": true
        }
].map((entry) => ({
        ...entry,
        searchable: normalizeSearch(`${entry.title} ${entry.it} ${entry.category} ${entry.keywords}`),
        normalizedTitle: normalizeSearch(entry.title),
      }));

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
        "image-toolkit.html": "heic heif image format conversion converter jpeg jpg png webp photo editor",
        "id-administrative.html": "identita copie documenti allegati scanner pdf ocr codice fiscale partita iva",
        "compose-pdf.html": "compose arrange layout sheets pdf jpg png print millimetres",
        "smart-spreadsheet-compare.html": "compare spreadsheets excel xlsx csv diff differences rows keys confronto confronta fogli differenze",
        "image-redact-annotate.html": "blackout redact annotate privacy blur pixelate arrow highlight oscurare foto annotare",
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

      function normalizeSearch(value) {
        return String(value || "")
          .normalize("NFKD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLocaleLowerCase()
          .replace(/[^a-z0-9]+/g, " ")
          .replace(/\s+/g, " ")
          .trim();
      }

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
            category: categoryTitle,
            href,
            searchable: normalizeSearch(
              `${title} ${description} ${categoryTitle} ${card.dataset.en} ${keywords}`
            ),
          };
        });
      });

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
        const title = tool.normalizedTitle || normalizeSearch(tool.title);
        const terms = query.split(" ").filter(Boolean).filter(word => !["to", "a", "an", "the", "please", "how", "my", "for", "with"].includes(word));
        if (tool.it === query) return 175;
        if (title === query) return tool.action ? 160 : 170;
        // A broad search like "pdf" should find the PDF Toolkit, rather than
        // flood the suggestions with 18 separate PDF operations.
        if (tool.action && !terms.some(word => !["pdf", "tool", "toolkit", "converter", "conversion", "image", "images", "text", "data", "file", "files", "document", "documents", "color", "date", "time", "url", "password"].includes(word))) return 0;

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
        const query = normalizeSearch(toolSearch.value);
        const aliases = {
          unisci:"merge", unire:"merge", dividi:"split", dividere:"split", comprimi:"compress",
          comprimere:"compress", immagini:"images", foto:"image", ruota:"rotate", estrai:"extract",
          pagine:"pages", elimina:"remove", converti:"convert", convertire:"convert", testo:"text",
          confronta:"compare", confrontare:"compare", rimuovi:"remove", sfondo:"background",
          ridimensiona:"resize", genera:"generate", crea:"generate", pulisci:"clean"
        };
        const english = query.split(" ").map(word => Object.hasOwn(aliases, word) ? aliases[word] : word).join(" ");

        if (!query) {
          closeResults();
          return;
        }

        visibleResults = [...tools, ...actionIndex]
          .map((tool) => ({
            ...tool,
            score: Math.max(scoreTool(tool, query), scoreTool(tool, english)),
          }))
          .filter((tool) => tool.score > 0)
          .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))
          .slice(0, 8);

        activeIndex = -1;
        searchResults.innerHTML = "";

        if (!visibleResults.length) {
          const empty = document.createElement("div");
          empty.className = "search-empty";
          empty.textContent = "Nessun risultato. Prova con un altro termine.";
          searchResults.appendChild(empty);
        } else {
          visibleResults.forEach((tool, index) => {
            const link = document.createElement("a");
            link.className = "search-result-item";
            link.href = tool.href;
            link.id = `search-result-${index}`;
            link.setAttribute("role", "option");
            link.setAttribute("aria-selected", "false");

            const title = document.createElement("span");
            title.className = "search-result-title";
            title.textContent = tool.it === query ? tool.it.charAt(0).toUpperCase() + tool.it.slice(1) : tool.title;

            const meta = document.createElement("span");
            meta.className = "search-result-meta";
            meta.textContent = tool.category;

            link.append(title, meta);
            searchResults.appendChild(link);
          });
        }

        searchResults.hidden = false;
        toolSearch.setAttribute("aria-expanded", "true");
      }

      toolSearch.addEventListener("input", renderResults);

      document.addEventListener("keydown", (event) => {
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
          toolSearch.focus();
          toolSearch.select();
        }
      });

      toolSearch.addEventListener("focus", () => {
        if (toolSearch.value.trim()) {
          renderResults();
        }
      });

      toolSearch.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          toolSearch.select();
          closeResults();
          return;
        }

        if (searchResults.hidden || !visibleResults.length) {
          if (event.key === "Enter" && toolSearch.value.trim()) {
            renderResults();

            if (visibleResults.length) {
              window.location.href = visibleResults[0].href;
            }
          }

          return;
        }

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

        if (event.key === "Enter") {
          event.preventDefault();

          const target = visibleResults[activeIndex >= 0 ? activeIndex : 0];

          if (target) {
            window.location.href = target.href;
          }
        }
      });

      document.addEventListener("click", (event) => {
        if (event.target !== toolSearch && !searchResults.contains(event.target)) {
          closeResults();
        }
      });

    })();
