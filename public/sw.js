/* Zenith service worker — offline-first shell.
 * Strategy:
 *   - /_next/static/* and other immutable assets: cache-first
 *   - page navigations: network-first with cached fallback (updates arrive fast, offline still works)
 *   - everything else (same-origin GET): stale-while-revalidate
 * The scope is derived from the registration scope, so the same file serves the
 * Vercel root deployment and the /zenith GitHub Pages deployment unchanged.
 */
const VERSION = "zenith-v1";
const CACHE = `${VERSION}`;

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith("zenith-") && k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })()
  );
});

function scopePath() {
  return new URL(self.registration.scope).pathname;
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(CACHE);
    cache.put(request, response.clone());
  }
  return response;
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((response) => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch(() => undefined);
  return cached || (await network) || Response.error();
}

async function networkFirstNavigation(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    const cached = (await cache.match(request)) || (await cache.match(scopePath()));
    if (cached) return cached;
    return new Response("<h1>Offline</h1><p>Zenith is offline and this page has not been cached yet.</p>", {
      status: 503,
      headers: { "Content-Type": "text/html" },
    });
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const scope = scopePath();
  const path = url.pathname;
  const isImmutableAsset = path.startsWith(`${scope}_next/static/`) || /\.(css|js|png|svg|webmanifest|ico|woff2?)$/.test(path);

  if (isImmutableAsset) {
    event.respondWith(cacheFirst(request));
    return;
  }
  if (request.mode === "navigate") {
    event.respondWith(networkFirstNavigation(request));
    return;
  }
  event.respondWith(staleWhileRevalidate(request));
});
