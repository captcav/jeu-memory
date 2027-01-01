// Service worker PWA du jeu de Memory.
const VERSION = "dev";
const CACHE = `memory-${VERSION}`;

const APP_FILES = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png"
];

// Installation : mise en cache des fichiers indispensables.
self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(APP_FILES.map((url) => new Request(url, { cache: "reload" })));
    await self.skipWaiting();
  })());
});

// Activation : suppression des anciennes versions de ce jeu.
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith("memory-") && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

// En local, le réseau passe d'abord : les changements apparaissent immédiatement.
// Hors ligne, le fichier est récupéré depuis le cache.
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin) return;

  event.respondWith(VERSION === "dev" ? networkFirst(request) : cacheFirst(request));
});

async function networkFirst(request) {
  try {
    return await fetchAndKeep(request);
  } catch (error) {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(request, { ignoreSearch: true });
    if (hit) return hit;
    throw error;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request, { ignoreSearch: true });
  return hit || fetchAndKeep(request);
}

async function fetchAndKeep(request) {
  const response = await fetch(request);
  if (response.ok && response.type === "basic") {
    const cache = await caches.open(CACHE);
    await cache.put(request, response.clone());
  }
  return response;
}
