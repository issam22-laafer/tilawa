/// <reference lib="webworker" />
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from "workbox-precaching";
import { NavigationRoute, registerRoute } from "workbox-routing";
import { StaleWhileRevalidate } from "workbox-strategies";
import { ExpirationPlugin } from "workbox-expiration";
import { CacheableResponsePlugin } from "workbox-cacheable-response";
import { createPartialResponse } from "workbox-range-requests";

declare const self: ServiceWorkerGlobalScope;

// App shell, route chunks, fonts, icons and the two bundled adhan files.
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
self.addEventListener("message", (e) => {
  if (e.data?.type === "SKIP_WAITING") void self.skipWaiting();
});

// SPA: every navigation gets the shell.
registerRoute(new NavigationRoute(createHandlerBoundToURL("/index.html")));

// Public APIs: serve from cache instantly, refresh in the background.
const API_HOSTS = new Set([
  "api.quran.com",
  "api.alquran.cloud",
  "api.aladhan.com",
  "www.mp3quran.net",
  "www.hisnmuslim.com",
  "geocoding-api.open-meteo.com",
]);
registerRoute(
  ({ url }) => API_HOSTS.has(url.hostname),
  new StaleWhileRevalidate({
    cacheName: "tilawa-api",
    plugins: [
      new CacheableResponsePlugin({ statuses: [200] }),
      new ExpirationPlugin({ maxEntries: 800, maxAgeSeconds: 60 * 60 * 24 * 60, purgeOnQuotaError: true }),
    ],
  }),
);

// Audio: CacheFirst only for files the user explicitly downloaded (Settings → Downloads).
// Streaming playback is never cached implicitly. Range requests are answered from the cached file.
registerRoute(
  ({ request, url }) => request.destination === "audio" || /\.mp3$/i.test(url.pathname),
  async ({ request }) => {
    const cache = await caches.open("tilawa-audio");
    const cached = await cache.match(request.url);
    if (cached) return request.headers.has("range") ? createPartialResponse(request, cached) : cached;
    return fetch(request);
  },
);
