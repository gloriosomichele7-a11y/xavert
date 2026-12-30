// =====================================
// XAVERT Related Tools
// =====================================

"use strict";

(() => {
  const TOOL_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

  // ---------------------------
  // Known Tool Metadata
  // ---------------------------

  const TOOL_CATALOG = Object.freeze({
    "zip-manager": Object.freeze({
      title: "ZIP file tools",
      description: "Create or extract ZIP archives locally.",
      path: "zip-manager.html",
    }),
    "spreadsheet-toolkit": Object.freeze({
      title: "Spreadsheet tools",
      description: "Edit and compare spreadsheets locally.",
    }),
    "file-toolkit": Object.freeze({
      title: "File tools",
      description: "Rename files, create ZIP archives and extract selected entries.",
    }),
    "image-redact": Object.freeze({
      title: "Hide details and annotate images",
      description: "Black out sensitive pixels and annotate images.",
      path: "image-redact-annotate.html",
    }),
    "spreadsheet-compare": Object.freeze({
      title: "Compare spreadsheets",
      description: "Compare XLSX and CSV rows by key and export changes.",
      path: "smart-spreadsheet-compare.html",
    }),
    "qr-generator": Object.freeze({
      title: "QR Generator",
      description: "Create customizable QR codes directly in your browser.",
    }),

    "barcode-generator": Object.freeze({
      title: "Create a barcode",
      description: "Generate downloadable barcodes directly in your browser.",
    }),

    "pdf-toolkit": Object.freeze({
      title: "PDF tools",
      description:
        "Compose, merge, split, crop and convert PDFs in your browser.",
    }),

    "word-toolkit": Object.freeze({
      title: "Word tools",
      description:
        "Preview, inspect and convert DOCX documents directly in your browser.",
    }),

    "storage-cleaner": Object.freeze({
      title: "Free up storage space",
      description: "Find duplicate files, similar photos and large videos.",
    }),
    "image-toolkit": Object.freeze({
      title: "Image tools",
      description:
        "Convert, resize and optimize images directly in your browser.",
    }),

    "background-remover": Object.freeze({
      title: "Remove image backgrounds",
      description:
        "Remove image backgrounds automatically with browser-based AI.",
    }),

    "image-to-text-ocr": Object.freeze({
      title: "Extract text from images",
      description:
        "Extract editable text from images with multilingual browser-based OCR.",
    }),

    "image-metadata-exif-cleaner": Object.freeze({
      title: "Remove image metadata",
      description:
        "Inspect image metadata and create a privacy-clean copy of supported images.",
    }),

    "svg-toolkit": Object.freeze({
      title: "SVG tools",
      description:
        "Inspect, sanitize, optimize and convert SVG graphics in your browser.",
    }),

    "image-upscaler": Object.freeze({
      title: "Enlarge images with AI",
      description:
        "Compare the enlarged image with the original.",
    }),

    "data-converter": Object.freeze({
      title: "Data Converter",
      description: "Convert structured data between useful formats.",
    }),

    "text-toolkit": Object.freeze({
      title: "Text tools",
      description:
        "Clean, transform and analyze text with practical utilities.",
    }),

    "password-toolkit": Object.freeze({
      title: "Password tools",
      description: "Generate and evaluate strong passwords locally.",
    }),

    "unit-converter": Object.freeze({
      title: "Unit Converter",
      description: "Convert common measurement units quickly and accurately.",
    }),

    "color-toolkit": Object.freeze({
      title: "Color tools",
      description: "Convert and inspect digital color values.",
    }),

    "color-palette-extractor": Object.freeze({
      title: "Extract colors from images",
      description:
        "Extract dominant colors from images and export ready-to-use palettes.",
    }),

    "date-time-toolkit": Object.freeze({
      title: "Date and time tools",
      description: "Calculate and convert dates, times and durations.",
    }),

    "file-hash-checker": Object.freeze({
      title: "Check file hashes",
      description: "Calculate file hashes locally for integrity verification.",
    }),

    "hash-generator": Object.freeze({
      title: "Generate hashes",
      description: "Generate text hashes locally using MD5 and SHA algorithms.",
    }),

    "htaccess-generator": Object.freeze({
      title: "Create an .htaccess file",
      description:
        "Generate common Apache .htaccess rules directly in your browser.",
    }),

    "html-entity-encoder-decoder": Object.freeze({
      title: "Encode and decode HTML entities",
      description: "Encode and decode HTML entities directly in your browser.",
    }),
    "env-generator": Object.freeze({
      title: "Create an .env file",
      description:
        "Generate .env files and secure keys directly in your browser.",
    }),

    "csv-viewer-editor": Object.freeze({
      title: "View and edit CSV files",
      description:
        "Inspect, edit and export CSV data directly in your browser.",
    }),

    "uuid-generator": Object.freeze({
      title: "Generate UUIDs",
      description: "Generate UUID v4 and UUID v7 identifiers instantly.",
    }),

    "base64-toolkit": Object.freeze({
      title: "Base64 tools",
      description: "Encode and decode Base64 text directly in your browser.",
    }),

    "regex-tester": Object.freeze({
      title: "Test regular expressions",
      description: "Test regular expressions and inspect matches in real time.",
    }),

    "cron-expression-generator": Object.freeze({
      title: "Create a cron expression",
      description: "Build, validate and understand standard cron schedules.",
    }),

    "css-minifier": Object.freeze({
      title: "CSS Minifier",
      description:
        "Minify, beautify and validate CSS directly in your browser.",
    }),

    "text-diff-checker": Object.freeze({
      title: "Compare text",
      description: "Compare two text versions and identify their differences.",
      path: "diff-checker.html",
    }),

    "json-toolkit": Object.freeze({
      title: "JSON tools",
      description: "Format, validate and process JSON data in your browser.",
    }),

    "html-minifier": Object.freeze({
      title: "HTML Minifier & Beautifier",
      description: "Minify and beautify HTML directly in your browser.",
    }),

    "http-header-analyzer": Object.freeze({
      title: "Analyze HTTP headers",
      description:
        "Analyze HTTP response headers, security policies, caching rules and server information.",
    }),

    "jwt-decoder": Object.freeze({
      title: "Decode a JWT",
      description:
        "Decode and inspect JSON Web Tokens directly in your browser.",
    }),

    "jwt-generator": Object.freeze({
      title: "Create a JWT",
      description: "Generate HS256 JSON Web Tokens directly in your browser.",
    }),

    "lorem-ipsum-generator": Object.freeze({
      title: "Generate sample text",
      description:
        "Generate customizable placeholder text directly in your browser.",
    }),

    "markdown-editor": Object.freeze({
      title: "Markdown Editor",
      description: "Write and preview Markdown directly in your browser.",
    }),

    "meta-tag-generator": Object.freeze({
      title: "Create meta tags",
      description: "Create common SEO meta tags for web pages.",
    }),

    "open-graph-generator": Object.freeze({
      title: "Create Open Graph tags",
      description: "Generate Open Graph metadata for social sharing.",
    }),

    "robots-generator": Object.freeze({
      title: "Create a robots.txt file",
      description: "Create robots.txt directives for search engine crawlers.",
    }),

    "sitemap-generator": Object.freeze({
      title: "Create a sitemap",
      description:
        "Generate XML sitemaps for websites directly in your browser.",
    }),

    "sql-formatter": Object.freeze({
      title: "Format SQL",
      description: "Format and beautify SQL queries directly in your browser.",
    }),

    "sql-minifier": Object.freeze({
      title: "Minify SQL",
      description: "Minify SQL while preserving quoted content.",
    }),

    "url-toolkit": Object.freeze({
      title: "URL tools",
      description:
        "Encode, decode, parse and build URLs directly in your browser.",
    }),

    "user-agent-parser": Object.freeze({
      title: "Read a user agent string",
      description:
        "Analyze browser, operating system, device and bot information from User-Agent strings.",
    }),

    "unix-timestamp-converter": Object.freeze({
      title: "Convert Unix timestamps",
      description:
        "Convert Unix timestamps and readable dates directly in your browser.",
    }),

    "word-character-counter": Object.freeze({
      title: "Count words and characters",
      description:
        "Count words, characters, sentences, paragraphs and reading time.",
    }),

    "case-converter": Object.freeze({
      title: "Change capitalization",
      description:
        "Convert text between uppercase, lowercase and programming case styles.",
    }),

    "xml-formatter-validator": Object.freeze({
      title: "Format and validate XML",
      description: "Format, minify and validate XML directly in your browser.",
    }),

    "xml-json-converter": Object.freeze({
      title: "XML \u2194 JSON Converter",
      description:
        "Convert XML and JSON in both directions directly in your browser.",
    }),

    "yaml-json-converter": Object.freeze({
      title: "YAML \u2194 JSON Converter",
      description:
        "Convert and validate YAML and JSON directly in your browser.",
    }),

    "favicon-generator": Object.freeze({
      title: "Create a favicon",
      description:
        "Create favicon, Apple touch and PWA icon assets from one image.",
    }),

    "markup-generator": Object.freeze({
      title: "Markup Generator",
      description:
        "Build structured JSON-LD for common Schema.org content types.",
    }),

    "javascript-formatter-minifier": Object.freeze({
      title: "Format and minify JavaScript",
      description:
        "Format, validate and minify JavaScript directly in your browser.",
    }),

    "qr-code-scanner-reader": Object.freeze({
      title: "Scan a QR code",
      description:
        "Scan and decode QR codes from images, clipboard content or a camera.",
    }),

    "ai-brief-builder": Object.freeze({
      title: "Write instructions for AI",
      description:
        "Turn a goal, source material and constraints into a reviewable AI instruction.",
    }),

    "ai-response-reviewer": Object.freeze({
      title: "Review AI responses",
      description:
        "Identify claims, figures and uncertainty that deserve human verification.",
    }),
  });
  // ---------------------------
  // Existing Tool Fallback Mapping
  // ---------------------------

  const RELATED_TOOL_FALLBACKS = Object.freeze({
    "base64-toolkit": Object.freeze([
      "text-toolkit",
      "json-toolkit",
      "data-converter",
      "file-hash-checker",
      "hash-generator",
    ]),

    "json-toolkit": Object.freeze([
      "data-converter",
      "base64-toolkit",
      "regex-tester",
      "text-diff-checker",
    ]),

    "regex-tester": Object.freeze([
      "text-toolkit",
      "text-diff-checker",
      "json-toolkit",
      "base64-toolkit",
      "htaccess-generator",
    ]),

    "text-diff-checker": Object.freeze([
      "text-toolkit",
      "regex-tester",
      "json-toolkit",
      "data-converter",
    ]),

    "text-toolkit": Object.freeze([
      "text-diff-checker",
      "regex-tester",
      "base64-toolkit",
      "json-toolkit",
      "hash-generator",
      "html-entity-encoder-decoder",
    ]),

    "data-converter": Object.freeze([
      "json-toolkit",
      "base64-toolkit",
      "text-toolkit",
      "unit-converter",
      "csv-viewer-editor",
    ]),

    "file-hash-checker": Object.freeze([
      "hash-generator",
      "base64-toolkit",
      "password-toolkit",
      "uuid-generator",
      "data-converter",
    ]),

    "hash-generator": Object.freeze([
      "file-hash-checker",
      "base64-toolkit",
      "password-toolkit",
      "uuid-generator",
      "text-toolkit",
    ]),

    "htaccess-generator": Object.freeze([
      "env-generator",
      "regex-tester",
      "text-toolkit",
      "base64-toolkit",
      "hash-generator",
    ]),

    "html-entity-encoder-decoder": Object.freeze([
      "base64-toolkit",
      "json-toolkit",
      "url-toolkit",
      "text-toolkit",
      "regex-tester",
    ]),

    "password-toolkit": Object.freeze([
      "file-hash-checker",
      "hash-generator",
      "uuid-generator",
      "base64-toolkit",
      "text-toolkit",
    ]),

    "uuid-generator": Object.freeze([
      "password-toolkit",
      "file-hash-checker",
      "hash-generator",
      "json-toolkit",
      "base64-toolkit",
    ]),

    "qr-generator": Object.freeze([
      "qr-code-scanner-reader",
      "barcode-generator",
      "image-toolkit",
      "text-toolkit",
      "data-converter",
    ]),

    "barcode-generator": Object.freeze([
      "qr-generator",
      "image-toolkit",
      "data-converter",
      "text-toolkit",
    ]),

    "image-toolkit": Object.freeze([
      "background-remover",
      "image-to-text-ocr",
      "image-metadata-exif-cleaner",
      "image-upscaler",
      "svg-toolkit",
      "favicon-generator",
      "color-palette-extractor",
      "color-toolkit",
      "qr-code-scanner-reader",
      "qr-generator",
      "pdf-toolkit",
    ]),

    "color-toolkit": Object.freeze([
      "color-palette-extractor",
      "image-toolkit",
      "background-remover",
      "qr-generator",
      "barcode-generator",
    ]),

    "color-palette-extractor": Object.freeze([
      "color-toolkit",
      "image-toolkit",
      "svg-toolkit",
      "image-upscaler",
      "image-metadata-exif-cleaner",
      "background-remover",
      "qr-generator",
      "barcode-generator",
    ]),

    "background-remover": Object.freeze([
      "image-toolkit",
      "image-upscaler",
      "image-to-text-ocr",
      "image-metadata-exif-cleaner",
      "color-palette-extractor",
      "color-toolkit",
      "pdf-toolkit",
      "base64-toolkit",
    ]),

    "image-to-text-ocr": Object.freeze([
      "image-toolkit",
      "image-upscaler",
      "image-metadata-exif-cleaner",
      "background-remover",
      "pdf-toolkit",
      "word-toolkit",
      "text-toolkit",
    ]),

    "image-metadata-exif-cleaner": Object.freeze([
      "image-toolkit",
      "image-upscaler",
      "background-remover",
      "image-to-text-ocr",
      "color-palette-extractor",
    ]),

    "svg-toolkit": Object.freeze([
      "image-toolkit",
      "favicon-generator",
      "color-toolkit",
      "color-palette-extractor",
      "base64-toolkit",
      "qr-generator",
      "image-upscaler",
    ]),

    "image-upscaler": Object.freeze([
      "image-toolkit",
      "background-remover",
      "image-metadata-exif-cleaner",
      "image-to-text-ocr",
      "color-palette-extractor",
      "svg-toolkit",
    ]),




    "pdf-toolkit": Object.freeze([
      "word-toolkit",
      "image-to-text-ocr",
      "image-toolkit",
      "text-toolkit",
      "file-hash-checker",
      "data-converter",
    ]),

    "word-toolkit": Object.freeze([
      "pdf-toolkit",
      "image-to-text-ocr",
      "markdown-editor",
      "text-toolkit",
      "data-converter",
    ]),


    "unit-converter": Object.freeze([
      "date-time-toolkit",
      "unix-timestamp-converter",
      "data-converter",
      "color-toolkit",
      "text-toolkit",
    ]),

    "date-time-toolkit": Object.freeze([
      "unix-timestamp-converter",
      "unit-converter",
      "data-converter",
      "uuid-generator",
      "text-toolkit",
    ]),

    "unix-timestamp-converter": Object.freeze([
      "date-time-toolkit",
      "unit-converter",
      "uuid-generator",
      "text-toolkit",
    ]),

    "word-character-counter": Object.freeze([
      "text-toolkit",
      "case-converter",
      "text-diff-checker",
      "regex-tester",
    ]),

    "case-converter": Object.freeze([
      "text-toolkit",
      "word-character-counter",
      "text-diff-checker",
      "regex-tester",
    ]),

    "env-generator": Object.freeze([
      "password-toolkit",
      "file-hash-checker",
      "hash-generator",
      "htaccess-generator",
      "base64-toolkit",
      "uuid-generator",
    ]),

    "cron-expression-generator": Object.freeze([
      "date-time-toolkit",
      "regex-tester",
      "text-toolkit",
      "json-toolkit",
    ]),

    "csv-viewer-editor": Object.freeze([
      "data-converter",
      "json-toolkit",
      "text-toolkit",
      "regex-tester",
    ]),

    "css-minifier": Object.freeze([
      "javascript-formatter-minifier",
      "html-minifier",
      "json-toolkit",
      "regex-tester",
      "text-toolkit",
    ]),

    "favicon-generator": Object.freeze([
      "image-toolkit",
      "svg-toolkit",
      "color-toolkit",
      "color-palette-extractor",
      "image-metadata-exif-cleaner",
    ]),

    "markup-generator": Object.freeze([
      "json-toolkit",
      "meta-tag-generator",
      "open-graph-generator",
      "html-minifier",
      "javascript-formatter-minifier",
    ]),

    "javascript-formatter-minifier": Object.freeze([
      "html-minifier",
      "css-minifier",
      "json-toolkit",
      "regex-tester",
      "base64-toolkit",
    ]),

    "qr-code-scanner-reader": Object.freeze([
      "qr-generator",
      "image-toolkit",
      "image-to-text-ocr",
      "barcode-generator",
      "url-toolkit",
    ]),
  });

  // ---------------------------
  // Metadata Helpers
  // ---------------------------

  const ACRONYMS = new Map([
    ["api", "API"],
    ["base64", "Base64"],
    ["csv", "CSV"],
    ["css", "CSS"],
    ["env", "ENV"],
    ["html", "HTML"],
    ["htaccess", "HTACCESS"],
    ["json", "JSON"],
    ["js", "JS"],
    ["pdf", "PDF"],
    ["qr", "QR"],
    ["regex", "Regex"],
    ["url", "URL"],
    ["uuid", "UUID"],
    ["xml", "XML"],
    ["xlsx", "XLSX"],
  ]);

  function isValidToolId(toolId) {
    return typeof toolId === "string" && TOOL_ID_PATTERN.test(toolId);
  }

  function titleFromToolId(toolId) {
    return toolId
      .split("-")
      .filter(Boolean)
      .map((part) => {
        const known = ACRONYMS.get(part.toLowerCase());

        if (known) {
          return known;
        }

        return part.charAt(0).toUpperCase() + part.slice(1);
      })
      .join(" ");
  }

  function getToolMetadata(toolId) {
    const known = TOOL_CATALOG[toolId];

    if (known) {
      return {
        title: known.title,
        description: known.description,
        path: known.path ?? `${toolId}.html`,
      };
    }

    const title = titleFromToolId(toolId);

    return {
      title,
      description: `Open the XAVERT ${title} tool.`,
      path: `${toolId}.html`,
    };
  }

  function parseRelatedTools(body, currentTool) {
    const declared = body.dataset.relatedTools
      ?.split(",")
      .map((toolId) => toolId.trim())
      .filter(Boolean);

    const source = declared?.length
      ? declared
      : (RELATED_TOOL_FALLBACKS[currentTool] ?? []);

    return [...new Set(source)].filter(
      (toolId) => toolId !== currentTool && !["background-remover", "image-upscaler"].includes(toolId) && isValidToolId(toolId),
    );
  }

  // ---------------------------
  // Rendering
  // ---------------------------

  function hideRelatedSection(container, section) {
    container.replaceChildren();

    if (section) {
      section.hidden = true;
    }
  }

  function createRelatedCard(toolId) {
    const metadata = getToolMetadata(toolId);

    const link = document.createElement("a");

    const titleElement = document.createElement("span");

    const descriptionElement = document.createElement("span");

    link.className = "related-tool-card";

    link.href = metadata.path;

    titleElement.className = "related-tool-title";

    titleElement.textContent = metadata.title;

    descriptionElement.className = "related-tool-description";

    descriptionElement.textContent = metadata.description;

    link.append(titleElement, descriptionElement);

    return link;
  }

  function renderRelatedTools() {
    const container = document.getElementById("related-tools");

    if (!container) {
      return;
    }

    const section = container.closest("section");

    const currentTool = document.body.dataset.tool ?? "";

    if (!isValidToolId(currentTool)) {
      hideRelatedSection(container, section);

      return;
    }

    const relatedIds = parseRelatedTools(document.body, currentTool);

    if (!relatedIds.length) {
      hideRelatedSection(container, section);

      return;
    }

    const navigation = document.createElement("nav");

    navigation.className = "related-tools-grid";

    navigation.setAttribute("aria-label", "Related tools");

    relatedIds.forEach((toolId) => {
      navigation.append(createRelatedCard(toolId));
    });

    container.replaceChildren(navigation);

    if (section) {
      section.hidden = false;
    }
  }

  function init() {
    renderRelatedTools();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
