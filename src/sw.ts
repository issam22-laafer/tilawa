/// <reference lib="webworker" />
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from "workbox-precaching";
import { NavigationRoute, registerRoute } from "workbox-routing";
import { CacheFirst, NetworkOnly, StaleWhileRevalidate } from "workbox-strategies";
import { ExpirationPlugin } from "workbox-expiration";
import { CacheableResponsePlugin } from "workbox-cacheable-response";
import { RangeRequestsPlugin } from "workbox-range-requests";

declare const self: ServiceWorkerGlobalScope;

/**
 * Caching rules
 *  precache (versioned)  app shell, JS/CSS, fonts, icons, bundled Quran data + search text, default adhan
 *  navigations           → index.html (deep links like /surah/36/12 open offline)
 *  data-v1   CacheFirst  other /data files fetched on demand (cities list)
 *  api-v1    SWR         tafsir, translations, word meanings, recitation timings, reciter/adhkar catalogues
 *  NetworkOnly           Open-Meteo, BigDataCloud, Aladhan (the UI shows an offline fallback)
 *  audio-v1  CacheFirst  downloaded audio only, with range support so seeking works offline
 *  hadith-v1 CacheFirst  hadith-api files on jsDelivr (pinned @1, never change); LRU of 300 entries
 */
const CACHES = { data: "data-v1", api: "api-v1", audio: "audio-v1", hadith: "hadith-v1" };
const KEEP = new Set(Object.values(CACHES));

precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();

self.addEventListener("message", (e) => {
  if (e.data?.type === "SKIP_WAITING") void self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      // Carry downloads over from the pre-v1 audio cache, then drop every cache we no longer use.
      if (await caches.has("tilawa-audio")) {
        const from = await caches.open("tilawa-audio");
        const to = await caches.open(CACHES.audio);
        for (const req of await from.keys()) {
          const res = await from.match(req);
          if (res) await to.put(req, res);
        }
      }
      for (const name of await caches.keys()) {
        if (!KEEP.has(name) && !name.startsWith("workbox-precache")) await caches.delete(name);
      }
    })(),
  );
});

registerRoute(new NavigationRoute(createHandlerBoundToURL("/index.html"), { denylist: [/^\/sw\.js$/, /^\/manifest\.webmanifest$/] }));

// On-demand bundled data (not precached to keep the install small).
registerRoute(
  ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith("/data/"),
  new CacheFirst({ cacheName: CACHES.data, plugins: [new CacheableResponsePlugin({ statuses: [200] })] }),
);

// Location and online prayer checks: never cached (stale coordinates/times would be wrong).
registerRoute(({ url }) => ["geocoding-api.open-meteo.com", "api.bigdatacloud.net", "api.aladhan.com"].includes(url.hostname), new NetworkOnly());

// Content APIs viewed online stay readable offline.
const API_HOSTS = new Set(["api.quran.com", "api.alquran.cloud", "www.mp3quran.net", "www.hisnmuslim.com"]);
registerRoute(
  ({ url }) => API_HOSTS.has(url.hostname),
  new StaleWhileRevalidate({
    cacheName: CACHES.api,
    plugins: [
      new CacheableResponsePlugin({ statuses: [200] }),
      new ExpirationPlugin({ maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 60, purgeOnQuotaError: true }),
    ],
  }),
);

// Hadith texts (fawazahmed0/hadith-api@1 on jsDelivr): versioned and immutable, so cache-first.
registerRoute(
  ({ url }) => url.hostname === "cdn.jsdelivr.net" && url.pathname.startsWith("/gh/fawazahmed0/hadith-api@1/"),
  new CacheFirst({
    cacheName: CACHES.hadith,
    plugins: [new CacheableResponsePlugin({ statuses: [200] }), new ExpirationPlugin({ maxEntries: 300, purgeOnQuotaError: true })],
  }),
);

// Audio: served from the downloads cache when present (with Range support); streamed otherwise and
// never cached implicitly, so listening online doesn't fill the device.
const audioFromDownloads = new CacheFirst({ cacheName: CACHES.audio, plugins: [new RangeRequestsPlugin()] });
registerRoute(
  ({ request, url }) => request.destination === "audio" || /\.mp3$/i.test(url.pathname),
  async (options) => {
    const cache = await caches.open(CACHES.audio);
    if (await cache.match(options.request.url, { ignoreSearch: true })) return audioFromDownloads.handle(options);
    return fetch(options.request);
  },
);
