"use strict";

// XAVERT PWA: a page that is unavailable offline must not silently become
// the home page. Keep assets fresh while preserving previously visited pages.
const CACHE_NAME = "xavert-shell-20261226-v36";
const CACHE_PREFIX = "xavert-shell-";
const OFFLINE_URL = "/offline.html";
const CORE_ASSETS = [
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
  OFFLINE_URL,
  "/tools/storage-cleaner.html",
  "/assets/js/storage-cleaner.js",
  "/assets/js/storage-worker.js",
  "/assets/css/storage-cleaner.css",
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
  "/assets/css/toolkit-navigation.css",
  "/assets/js/toolkit-navigation.js",
  "/assets/css/xavert-smart.css",
  "/assets/css/global.css",
  "/assets/css/theme.css",
  "/assets/js/theme.js",
  "/assets/js/csv-safe.js",
  "/tools/spreadsheet-toolkit.html",
  "/assets/js/spreadsheet-toolkit.js",
  "/assets/js/spreadsheet-compare.js",
  "/assets/js/compare-worker.js",
  "/tools/image-toolkit.html",
  "/assets/js/image-toolkit.js",
  "/assets/js/image-redact.js",
  "/tools/file-toolkit.html",
  "/tools/file-toolkit.html?tool=rename",
  "/tools/file-toolkit.html?tool=zip",
  "/tools/image-toolkit.html?tool=redact",
  "/assets/js/file-core.js",
  "/assets/js/file-toolkit.js",
  "/assets/js/file-worker.js",
  "/assets/js/zip-core.js",
  "/assets/js/vendor/jszip.min.js",
  "/assets/js/vendor/xlsx.full.min.js",
  "/assets/js/utils.js",
  "/assets/js/related-tools.js",
  "/assets/css/components.css",
  "/assets/css/responsive.css",
  "/assets/css/hub.css",
  "/assets/css/site-header.css",
  "/assets/js/index.js",
  "/assets/js/xavert-smart.js",
  "/assets/js/global.js",
  "/assets/js/pdf-compose-worker.js",
  "/assets/js/hub-i18n.js",
  "/assets/js/pwa-install.js",
  "/assets/images/pwa-icon-192.png?v=20261106",
  "/assets/images/pwa-icon-512.png?v=20261106",
  "/assets/images/pwa-icon-maskable-512.png?v=20261106"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

function mayCache(response) {
  // Do not cache errors, redirects or opaque responses.
  return Boolean(response && response.ok && response.type === "basic" && !response.redirected);
}

async function networkFirst(request, event, fallbackNavigation = false, forceRevalidate = false) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request, forceRevalidate ? { cache: "no-cache" } : undefined);
    if (mayCache(response)) {
      const save = cache.put(request, response.clone()).catch(() => {});
      event.waitUntil(save);
    }
    return response;
  } catch {
    const saved = await cache.match(request);
    if (saved) return saved;
    // Query parameters select a client-side operation on the same static tool.
    const url = new URL(request.url);
    if (fallbackNavigation && url.pathname.startsWith("/tools/") && url.searchParams.has("tool")) {
      const tool = await cache.match(url.pathname, { ignoreSearch: true });
      if (tool) return tool;
    }
    if (fallbackNavigation) return (await cache.match(OFFLINE_URL)) || Response.error();
    return Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (!/^https?:$/.test(url.protocol) || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request, event, true));
    return;
  }

  // SVG assets are brand-critical: use the network when online, with an offline fallback.
  // Revalidation avoids indefinitely showing the old XAVERT logo from the PWA cache.
  const svgAsset = /\.svg$/i.test(url.pathname);
  const mutable = /\.(?:css|m?js)$/i.test(url.pathname) || svgAsset || url.pathname === "/site.webmanifest";
  if (mutable) {
    event.respondWith(networkFirst(request, event, false, svgAsset));
    return;
  }

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const saved = await cache.match(request);
      if (saved) return saved;
      return networkFirst(request, event);
    })
  );
});
