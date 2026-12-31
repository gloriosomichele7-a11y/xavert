"use strict";
// Use a dedicated origin. Cache only the fixed application allowlist.
const prefix = "lime-atlas:" + self.registration.scope + ":";
const name = prefix + "59";
const urls = ["./","index.html","style.css","app.js","config.js","shell.js","files.js","workspace.js","workspace.css","site.webmanifest"]
  .map(path => new URL(path, self.registration.scope).href);
self.addEventListener("install", event => {
  event.waitUntil(caches.open(name).then(cache => cache.addAll(urls.map(url => new Request(url, {cache:"reload"})))));
});
self.addEventListener("activate", event => event.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key.startsWith(prefix) && key !== name) await caches.delete(key);
  }
  await self.clients.claim();
})()));
self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  url.hash = "";
  if (request.method !== "GET" || !urls.includes(url.href) || request.headers.has("authorization") || request.headers.has("range")) return;
  event.respondWith(caches.open(name).then(cache => cache.match(url.href)).then(hit => hit || fetch(request)));
});
