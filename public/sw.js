// FieldCare service worker: app shell works offline, never stale after a deploy.
//
// The two placeholders below are filled in at build time by the plugin in
// vite.config.js: BUILD_ASSETS is the hashed JS and CSS Vite emitted, and
// CACHE_VERSION is derived from those filenames. Precaching the bundle on
// install is what makes one online visit enough for offline use. Before
// this, only index, manifest and favicon were precached, and the bundle
// was cached only if a later fetch passed through the worker, so going
// offline after a first visit could give a blank page.
// On activation, every older cache is deleted, so a new deploy replaces
// the old shell instead of serving it forever.
// Navigation (index.html) is network-first, so a deploy is picked up at
// once. The JS and CSS bundles have hashed filenames from Vite, so a new
// deploy means a new filename, and caching them is safe: the fresh
// index.html always points at the fresh bundle.
const CACHE_VERSION = /* __CACHE_VERSION__ */ "dev";
const CACHE_NAME = "fieldcare-" + CACHE_VERSION;
const BUILD_ASSETS = /* __PRECACHE_ASSETS__ */ [];
const SHELL_URLS = ["/index.html", "/manifest.json", "/favicon.svg", ...BUILD_ASSETS];
const OPTIONAL_URLS = ["/icon-192.png", "/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      // The shell and bundle are all or nothing. If any of them cannot be
      // fetched, install fails and the browser retries on a later visit,
      // rather than leaving a half cached shell that loads blank offline.
      await cache.addAll(SHELL_URLS);
      // Icons are best effort. A missing icon must not block the app shell.
      await Promise.allSettled(OPTIONAL_URLS.map((url) => cache.add(url)));
      await self.skipWaiting();
    })
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

function isSameOrigin(url) {
  return url.origin === self.location.origin;
}

function isShellAsset(url) {
  return (
    url.pathname.endsWith(".js") ||
    url.pathname.endsWith(".css") ||
    url.pathname === "/manifest.json" ||
    url.pathname === "/favicon.svg" ||
    url.pathname === "/icon-192.png" ||
    url.pathname === "/icon-512.png"
  );
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (!isSameOrigin(url)) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put("/index.html", copy));
          return response;
        })
        .catch(() => caches.match("/index.html"))
    );
    return;
  }

  if (isShellAsset(url)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return response;
        });
      })
    );
  }
});
