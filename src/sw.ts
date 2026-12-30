/// <reference lib="webworker" />
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from "workbox-precaching";
import { NavigationRoute, registerRoute } from "workbox-routing";
import { CacheFirst, NetworkOnly, StaleWhileRevalidate } from "workbox-strategies";
import { ExpirationPlugin } from "workbox-expiration";
import { CacheableResponsePlugin } from "workbox-cacheable-response";
import { RangeRequestsPlugin } from "workbox-range-requests";
import { BRAND } from "./config/brand";
import { RECITE_CACHE, RECITE_CODE_CACHE } from "./config/recite";

declare const self: ServiceWorkerGlobalScope;

/**
 * Caching rules
 *  precache (versioned)  app shell, JS/CSS, fonts, icons, bundled Quran data + search text, default adhan
 *  navigations           → index.html (deep links like /surah/36/12 open offline)
 *  rahiquna-data-v1    SWR         other /data files fetched on demand (cities list, the text of Warsh)
 *  rahiquna-api-v1     SWR         tafsir, translations, word meanings, recitation timings, reciter/adhkar catalogues
 *  NetworkOnly                    Open-Meteo, Aladhan (the UI shows an offline fallback)
 *  rahiquna-audio-v1   CacheFirst  downloaded audio only, with range support so seeking works offline
 *  rahiquna-hadith-v1  CacheFirst  hadith-api files on jsDelivr (pinned @1, never change); LRU of 300 entries
 *  rahiquna-recite-v1   (page)     tasmee' by voice: its models, kept by the page itself (features/recite)
 *  rahiquna-recite-code-v1  (page)     the code that runs them, kept once it was used and served from here
 * The names changed with each rename (tilawa → rahiqna → rahiquna): downloaded audio is carried over from the old caches.
 */
const CACHES = { data: "rahiquna-data-v1", api: "rahiquna-api-v1", audio: "rahiquna-audio-v1", hadith: "rahiquna-hadith-v1", recite: RECITE_CACHE, reciteCode: RECITE_CODE_CACHE };
const KEEP = new Set(Object.values(CACHES));
const OLD_AUDIO = ["audio-v1", "tilawa-audio", "rahiqna-audio-v1"];

/**
 * On the old host (tilawa-website.vercel.app) this is the last build: no app, no caches. It takes over at once,
 * drops every cache, and lets navigations reach the network, where Vercel serves moved.html (the hand-off page).
 */
if ((BRAND.legacyHosts as readonly string[]).includes(self.location.hostname)) {
  self.addEventListener("install", () => void self.skipWaiting());
  self.addEventListener("activate", (event) => {
    event.waitUntil(
      (async () => {
        await Promise.all((await caches.keys()).map((n) => caches.delete(n)));
        await self.clients.claim();
        // Open windows of the installed app reload into the hand-off page.
        for (const c of await self.clients.matchAll({ type: "window" })) void (c as WindowClient).navigate(c.url).catch(() => {});
      })(),
    );
  });
} else {
  serveApp();
}

function serveApp() {
  precacheAndRoute(self.__WB_MANIFEST);
  cleanupOutdatedCaches();

  self.addEventListener("message", (e) => {
    if (e.data?.type === "SKIP_WAITING") void self.skipWaiting();
  });

  // A new version may correct a file kept on demand: fetched again before this version is used. Without a connection the
  // kept one stays, and is compared at its next use (below).
  self.addEventListener("install", (event) => {
    event.waitUntil(
      (async () => {
        const kept = await caches.open(CACHES.data);
        await Promise.all(
          (await kept.keys()).map(async (req) => {
            const res = await fetch(req.url, { cache: "no-cache" }).catch(() => undefined);
            if (res?.ok) await kept.put(req, res);
          }),
        );
      })().catch(() => {}),
    );
  });

  self.addEventListener("activate", (event) => {
    event.waitUntil(
      (async () => {
        // Carry downloads over from the older audio caches, then drop every cache we no longer use.
        for (const name of OLD_AUDIO) {
          if (!(await caches.has(name))) continue;
          const from = await caches.open(name);
          const to = await caches.open(CACHES.audio);
          for (const req of await from.keys()) {
            const res = await from.match(req);
            if (res) await to.put(req, res);
          }
        }
        // The text of Warsh before its corrections.
        await (await caches.open(CACHES.data)).delete("/data/warsh-10.json");
        for (const name of await caches.keys()) {
          if (!KEEP.has(name) && !name.startsWith("workbox-precache")) await caches.delete(name);
        }
      })(),
    );
  });

  registerRoute(new NavigationRoute(createHandlerBoundToURL("/index.html"), { denylist: [/^\/sw\.js$/, /^\/manifest\.webmanifest$/] }));

  // On-demand bundled data (not precached to keep the install small).
  // They may be corrected under the same name (the text of Warsh was): what is kept is compared with the site's at each use.
  registerRoute(({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith("/data/"), new StaleWhileRevalidate({ cacheName: CACHES.data, fetchOptions: { cache: "no-cache" }, plugins: [new CacheableResponsePlugin({ statuses: [200] })] }));

  // Tasmee' by voice: kept out of the install (15 MB); the page keeps it once it is used. The names hold a hash.
  registerRoute(
    ({ url, sameOrigin }) => sameOrigin && /^\/assets\/(recite-.*\.js|.*\.wasm)$/.test(url.pathname),
    async ({ request }) => (await caches.match(request.url, { cacheName: CACHES.reciteCode })) ?? fetch(request),
  );

  // Location and online prayer checks: never cached (stale coordinates/times would be wrong).
  registerRoute(({ url }) => ["geocoding-api.open-meteo.com", "api.aladhan.com"].includes(url.hostname), new NetworkOnly());

  // Whole books that the page keeps itself (lib/offline.ts, lib/tafsir.ts): not a second copy here.
  registerRoute(({ url }) => (url.hostname === "api.quran.com" && url.pathname.includes("/by_chapter/") && url.pathname.includes("/tafsirs/")) || (url.hostname === "api.alquran.cloud" && url.pathname.startsWith("/v1/quran/")), new NetworkOnly());

  // Content APIs viewed online stay readable offline.
  const API_HOSTS = new Set(["api.quran.com", "api.alquran.cloud", "www.mp3quran.net", "www.hisnmuslim.com"]);
  registerRoute(
    ({ url }) => API_HOSTS.has(url.hostname),
    new StaleWhileRevalidate({
      cacheName: CACHES.api,
      plugins: [new CacheableResponsePlugin({ statuses: [200] }), new ExpirationPlugin({ maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 60, purgeOnQuotaError: true })],
    }),
  );

  // Hadith texts (fawazahmed0/hadith-api@1 on jsDelivr): versioned and immutable, so cache-first.
  registerRoute(
    ({ url }) => url.hostname === "cdn.jsdelivr.net" && url.pathname.startsWith("/gh/fawazahmed0/hadith-api@1/"),
    new CacheFirst({ cacheName: CACHES.hadith, plugins: [new CacheableResponsePlugin({ statuses: [200] }), new ExpirationPlugin({ maxEntries: 300, purgeOnQuotaError: true })] }),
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

  // Tapping a notification brings the app forward on the notification's page (or opens it there).
  self.addEventListener("notificationclick", (event) => {
    event.notification.close();
    const path = (event.notification.data as { url?: string } | null)?.url ?? "/prayer-times";
    event.waitUntil(
      (async () => {
        const wins = (await self.clients.matchAll({ type: "window", includeUncontrolled: true })) as WindowClient[];
        const win = wins.find((w) => new URL(w.url).origin === self.location.origin);
        if (win) {
          // The app routes it in place (no reload, so an adhan that is playing keeps playing).
          win.postMessage({ type: "OPEN_PATH", url: path });
          return void (await win.focus());
        }
        await self.clients.openWindow(path);
      })(),
    );
  });
}
