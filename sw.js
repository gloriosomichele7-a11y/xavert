"use strict";

// XAVERT PWA: a page that is unavailable offline must not silently become
// the home page. Keep assets fresh while preserving previously visited pages.
const CACHE_NAME = "xavert-shell-20261230-v58";
const CACHE_PREFIX = "xavert-shell-";
const OFFLINE_URL = "/offline.html";
const CORE_ASSETS = [
  "/assets/js/workspace.js",
  "/assets/css/workspace.css",
  "/assets/js/toolkit-navigation.js",
  "/assets/css/toolkit-navigation.css",
  "/assets/js/contact.js",
  "/assets/js/header-search.js",
  "/assets/js/mobile.js",
  "/assets/css/mobile.css",
  "/privacy-policy.html",
  "/terms-of-use.html",
  "/assets/css/site-footer.css",
  "/",
  "/index.html",
  "/favicon.svg?v=20261106",
  "/work/",
  "/ai/",
  "/offline.html",
  "/favicon.svg",
  "/logo-hero.svg",
  "/site.webmanifest?v=20261106",
  "/assets/images/apple-touch-icon.png?v=20261106",
  "/categorie/documenti.html",
  "/categorie/foto.html",
  "/categorie/file.html",
  "/categorie/dati.html",
  "/categorie/utilita.html",
  "/categorie/privacy.html",
  "/categorie/sviluppo.html",
  "/assets/css/directory.css",
  "/assets/css/xavert-smart.css",
  "/assets/css/global.css",
  "/assets/css/theme.css",
  "/assets/js/theme.js",
  "/assets/css/components.css",
  "/assets/css/responsive.css",
  "/assets/css/hub.css",
  "/assets/css/site-header.css",
  "/assets/js/index.js",
  "/assets/js/xavert-smart.js",
  "/assets/js/global.js",
  "/assets/js/hub-i18n.js",
  "/assets/js/pwa-install.js",
  "/assets/images/pwa-icon-192.png?v=20261106",
  "/assets/images/pwa-icon-512.png?v=20261106",
  "/assets/images/pwa-icon-maskable-512.png?v=20261106"
];
const TOOL_ASSETS = [
  "/tools/merge-pdf.html",
  "/tools/split-pdf.html",
  "/tools/compress-pdf.html",
  "/tools/pdf-to-jpg.html",
  "/tools/resize-image.html",
  "/tools/compress-image.html",
  "/tools/convert-image.html",
  "/tools/csv-to-excel.html",
  "/tools/excel-to-csv.html",
  "/tools/format-json.html",
  "/tools/compare-json.html",
  "/tools/password-generator.html",
  "/tools/encode-url.html",
  "/tools/decode-url.html",
  "/tools/age-calculator.html",
  "/assets/js/url-toolkit.js",
  "/assets/js/json-toolkit.js",
  "/assets/js/data-converter.js",
  "/assets/js/date-time-toolkit.js",
  "/assets/js/password-toolkit.js",
  "/tools/zip-manager.html",
  "/tools/bulk-rename.html",
  "/tools/image-redact-annotate.html",
  "/tools/smart-spreadsheet-compare.html",
  "/tools/id-administrative.html",
  "/assets/css/id-administrative.css",
  "/assets/js/id-administrative.js",
  "/assets/js/anpr-data.js",
  "/assets/js/tax-places.js",
  "/assets/js/id-scan.js",
  "/tools/international-tax-toolkit.html",
  "/assets/flags/it.svg",
  "/assets/flags/es.svg",
  "/assets/flags/pl.svg",
  "/assets/flags/br.svg",
  "/assets/flags/fr.svg",
  "/assets/flags/de.svg",
  "/assets/flags/pt.svg",
  "/assets/flags/nl.svg",
  "/assets/flags/gb.svg",
  "/assets/flags/us.svg",
  "/assets/flags/in.svg",
  "/assets/flags/ch.svg",
  "/assets/css/tax.css",
  "/assets/js/tax-rules.js",
  "/assets/js/tax-worker.js",
  "/assets/js/tax-ui.js",
  "/assets/js/tax-it.js",
  "/assets/js/vendor/pdf-lib.min.js",
  "/assets/js/vendor/pdfjs-dist/legacy/build/pdf.min.mjs",
  "/assets/js/vendor/pdfjs-dist/legacy/build/pdf.worker.min.mjs",
  "/assets/js/vendor/tesseract.js@7.0.0/tesseract.min.js",
  "/assets/js/vendor/tesseract.js@7.0.0/worker.min.js",
  "/assets/js/vendor/tesseract.js@7.0.0/tesseract-core-lstm.wasm.js",
  "/assets/js/vendor/tesseract.js@7.0.0/ita.traineddata.gz",
  "/assets/js/document-media.js",
  "/tools/compose-pdf.html",
  "/assets/css/editor.css",
  "/assets/css/pdf-compose.css",
  "/assets/js/vendor/jspdf@4.2.1/jspdf.umd.min.js",
  "/assets/js/pdf-compose.js",
  "/assets/js/pdf-toolkit.js",
  "/assets/js/compose-editor.js",
  "/assets/js/compose-interactions.js",
  "/tools/spreadsheet-toolkit.html",
  "/assets/js/spreadsheet-toolkit.js",
  "/assets/js/spreadsheet-compare.js",
  "/assets/js/compare-worker.js",
  "/tools/image-toolkit.html",
  "/assets/js/image-toolkit.js",
  "/assets/js/image-redact.js",
  "/assets/js/vendor/xlsx.full.min.js",
  "/assets/js/data-integrity.js",
  "/assets/js/pdf-merge-worker.js",
  "/assets/js/pdf-compose-worker.js",
  "/tools/pdf-toolkit.html",
  "/tools/data-converter.html",
  "/tools/word-toolkit.html",
  "/tools/image-to-text-ocr.html",
  "/assets/js/word-toolkit.js",
  "/assets/js/vendor/mammoth.browser.min.js",
  "/assets/js/vendor/underscore-umd-min.js",
  "/assets/js/image-to-text-ocr.js",
  "/tools/storage-cleaner.html",
  "/assets/js/storage-cleaner.js",
  "/assets/js/storage-worker.js",
  "/assets/css/storage-cleaner.css",
  "/assets/js/csv-safe.js",
  "/tools/file-toolkit.html",
  "/assets/js/file-core.js",
  "/assets/js/file-toolkit.js",
  "/assets/js/file-worker.js",
  "/assets/js/vendor/jszip.min.js",
  "/assets/js/zip-core.js",
  "/assets/js/utils.js",
  "/assets/js/related-tools.js"
];

const known = new Set([...CORE_ASSETS, ...TOOL_ASSETS]);
function staticKey(url) {
  const path = url.pathname;
  if (["/assets/js/vendor/heic-to@", "/assets/js/vendor/@upscalerjs-esrgan-", "/assets/js/vendor/onnx-community/ormbg-ONNX/", "/assets/js/vendor/@tensorflow-tfjs@", "/assets/js/vendor/@huggingface-transformers@", "/assets/js/vendor/upscaler@", "/assets/js/image-upscaler.js", "/assets/js/background-remover.js"].some(prefix => path.startsWith(prefix))) return;
  // New tools bypass the incompatible unversioned helper in pre-v42 workers.
  if (path === "/assets/js/utils.js" && url.search === "?api=2") return path;
  if (path === "/assets/js/vendor/dompurify@3.5.1/purify.min.js" && !url.search)
    return "/assets/js/vendor/dompurify@3.5.2/purify.min.js";
  if (path + url.search === "/assets/js/javascript-formatter-minifier.js?v=20261219-1") return path + url.search;
  if (known.has(path + url.search)) return path + url.search;
  if (path === "/tools/international-tax-toolkit.html" &&
      /^\?tool=(calculate|decode|validate|batch)&country=[A-Z]{2,3}$/.test(url.search)) return path;
  // Never store arbitrary query strings or responses generated for them.
  if (url.search && !(path.startsWith("/tools/") && /^\?tool=[a-z0-9_-]+$/i.test(url.search))) return;
  if (/\.(?:json|bin|onnx)$/.test(path) && !path.startsWith("/assets/js/vendor/")) return;
  if (known.has(path) || /^\/tools\/[a-z0-9-]+\.html$/.test(path) ||
      /^\/assets\/(?:js|css)\/[\w./@-]+\.(?:m?js|css|wasm|bcmap|pfb|ttf|icc|bin|onnx|json|traineddata\.gz)$/.test(path)) return path;
}

function valid(response, key) {
  if (response.status !== 200 || response.type !== "basic" || response.redirected ||
      /private|no-store/i.test(response.headers.get("cache-control") || "")) return false;
  const type = response.headers.get("content-type") || "";
  if (/\.m?js$/.test(key)) return /javascript|ecmascript/i.test(type);
  if (/\.css$/.test(key)) return /text\/css/i.test(type);
  return /text\/html/i.test(type) === /(?:\/|\.html)$/.test(key);
}

async function fill(cache, keys, migrating = false) {
  const retired = new Set();
  // Bound simultaneous downloads. Cache.put commits only complete responses.
  let cursor = 0;
  let stopped = false;
  async function next() {
    while (!stopped && cursor < keys.length) {
      const key = keys[cursor++];
      const existing = await cache.match(key);
      if (existing && valid(existing,key)) continue;
      // Keep the timeout active until the response body has been saved.
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 90000);
      try {
        const response = await fetch(key, {cache:"reload", signal:controller.signal});
        if (migrating && !known.has(key) && [404, 410].includes(response.status)) {
          retired.add(key);
          continue;
        }
        if (!valid(response, key)) throw Error("Invalid offline resource " + key);
        await cache.put(key, response);
      } finally {
        clearTimeout(timer);
      }
    }
  }
  const results = await Promise.allSettled(Array.from({length:4}, () => next().catch(error => {
    stopped = true;
    throw error;
  })));
  const failed = results.find(result => result.status === "rejected");
  if (failed) throw failed.reason;
  const saved = new Set((await cache.keys()).map(request => {
    const url = new URL(request.url);
    return url.pathname + url.search;
  }));
  if (!keys.every(key => retired.has(key) || saved.has(key))) throw Error("Incomplete offline cache");
}

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      await fill(cache, CORE_ASSETS);
      // Keep previously available tools through an upgrade. Never mix versions.
      for (const name of await caches.keys()) {
        if (!name.startsWith(CACHE_PREFIX) || name === CACHE_NAME) continue;
        const previous = await caches.open(name);
        const keys = (await previous.keys()).map(r => staticKey(new URL(r.url))).filter(Boolean);
        if (keys.includes("/assets/js/vendor/mammoth.browser.min.js")) keys.push("/assets/js/vendor/underscore-umd-min.js");
        if (keys.some(key => /\/(word-toolkit|spreadsheet-toolkit|data-converter|compare-worker)\.js$/.test(key)))
          keys.push("/assets/js/file-core.js","/assets/js/zip-core.js");
        await fill(cache, [...new Set(keys)], true);
      }
    } catch (error) {
      await caches.delete(CACHE_NAME);
      throw error;
    }
  })());
});

// Let open tabs finish with their own version before removing old resources.
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

let preparing;
self.addEventListener("message", event => {
  if (event.data !== "prepare") return;
  preparing ??= caches.open(CACHE_NAME).then(cache => fill(cache, [...known]))
    .finally(() => { preparing = null; });
  event.waitUntil(preparing.then(
    () => event.ports[0]?.postMessage({ok:true}),
    error => event.ports[0]?.postMessage({ok:false, reason:error.name})
  ));
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin ||
      request.headers.has("range") || request.headers.has("authorization")) return;
  const key = staticKey(url);
  const navigation = request.mode === "navigate";
  if (!key && !navigation) return;
  let save;
  const response = (async () => {
    const cache = await caches.open(CACHE_NAME).catch(() => null);
    const saved = key && await cache?.match(key).catch(() => null);
    if (saved && valid(saved,key)) return saved;
    try {
      // Route parameters are consumed by the static page, never stored.
      const alias = key && key !== url.pathname + url.search;
      const fresh = await fetch(alias ? key : request);
      if (key && cache && valid(fresh,key)) {
        save = cache.put(key, fresh.clone()).catch(error => console.warn("Offline storage unavailable",error.name));
      }
      return fresh;
    } catch {
      return (navigation && await cache?.match(OFFLINE_URL)) || Response.error();
    }
  })();
  event.respondWith(response);
  event.waitUntil(response.then(() => save));
});
