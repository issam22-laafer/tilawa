import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { delMany as idbDelMany, get as idbGet, keys as idbAll, set as idbSet } from "idb-keyval";
import { idbStore } from "@/lib/storage";

/**
 * Offline downloads (no backend). Audio goes to Cache Storage ("rahiquna-audio-v1", served CacheFirst with
 * Range support by the service worker); text packs go to IndexedDB. Plain fetch with progress,
 * cancel and retry — Background Fetch is not used (see README).
 */
export const AUDIO_CACHE = "rahiquna-audio-v1";

export interface DownloadItem {
  id: string; // "audio:<reciter>:<surah>" | "text:<edition>" | "tafsir:<id>" | "adhan:<file>"
  kind: "audio" | "text";
  title: string;
  size: number; // bytes stored
  urls: string[]; // audio files in the cache (empty for text packs)
  idbKeys: string[]; // IndexedDB entries owned by this item
  at: number;
}

export interface ActiveDownload {
  title: string;
  received: number;
  total: number; // 0 when unknown
  /** Part done (0 to 1) of a download of many files. */
  share?: number;
  status: "running" | "error";
  error?: string;
  retry: () => void;
}

interface DownloadsState {
  items: Record<string, DownloadItem>;
  active: Record<string, ActiveDownload>;
  set: (p: Partial<Pick<DownloadsState, "items" | "active">>) => void;
}

/** Only the finished items are kept, so a download on its way writes nothing. */
let written: unknown;
const keep = createJSONStorage<Pick<DownloadsState, "items">>(() => localStorage)!;
const onlyItems: typeof keep = {
  ...keep,
  setItem: (name, value) => {
    if (value.state.items === written) return;
    written = value.state.items;
    return keep.setItem(name, value);
  },
};

export const useDownloads = create<DownloadsState>()(
  persist((set) => ({ items: {}, active: {}, set: (p) => set(p) }), {
    name: "rahiquna-downloads",
    version: 2,
    storage: onlyItems,
    partialize: (s) => ({ items: s.items }),
    // v1 stored one entry per audio URL.
    migrate: (state, version) => {
      const s = state as { items?: Record<string, { url: string; title: string; size: number; at: number }> };
      if (version < 2 && s.items) {
        const items: Record<string, DownloadItem> = {};
        for (const old of Object.values(s.items))
          items[`audio:${old.url}`] = { id: `audio:${old.url}`, kind: "audio", title: old.title, size: old.size, urls: [old.url], idbKeys: [], at: old.at };
        return { items } as DownloadsState;
      }
      return state as DownloadsState;
    },
  }),
);

const reason = (e: Error) => (e.name === "QuotaExceededError" ? "space" : e.message);
const controllers = new Map<string, AbortController>();
/** Files fetched for downloads that are not complete. */
const halves = new Map<string, string[]>();
async function dropHalf(id: string) {
  const urls = halves.get(id) ?? [];
  halves.delete(id);
  await dropFiles(id, urls);
}
/** Deletes files, but for those another item uses (e.g. the same surah in a full-mushaf download). */
async function dropFiles(id: string, urls: string[]) {
  if (!urls.length) return;
  const cache = await caches.open(AUDIO_CACHE);
  const used = new Set(Object.values(st().items).filter((x) => x.id !== id).flatMap((x) => x.urls));
  for (const url of urls) if (!used.has(url)) await cache.delete(url);
}
/** A download that could not even begin: shown as failed, with "retry". */
export function downloadFailed(id: string, title: string, retry: () => void) {
  patchActive(id, { title, received: 0, total: 0, status: "error", retry });
}
/** How far a download is, 0 to 1; null while that isn't known. */
export const progressOf = (a?: ActiveDownload) => (!a ? null : a.share ?? (a.total ? Math.min(0.99, a.received / a.total) : null));
const st = () => useDownloads.getState();
function patchActive(id: string, p: Partial<ActiveDownload> | null) {
  const active = { ...st().active };
  if (p === null) delete active[id];
  else active[id] = { ...active[id], ...p } as ActiveDownload;
  st().set({ active });
}
/** The bytes that came, a few times a second: each piece on its own would redraw the page hundreds of times. */
const told = new Map<string, number>();
function patchReceived(id: string, received: number) {
  const now = performance.now();
  if (now - (told.get(id) ?? -1000) < 250) return;
  told.set(id, now);
  patchActive(id, { received });
}

const stops = new Map<string, number>();
let allStops = 0;
/** For a download still being prepared: tells later whether it was cancelled meanwhile. */
export function watchStop(id: string) {
  const one = stops.get(id);
  const all = allStops;
  return () => stops.get(id) !== one || allStops !== all;
}

/** Ask the browser not to evict our storage (after install or the first download). */
export async function requestPersistence() {
  try {
    if (navigator.storage?.persisted && !(await navigator.storage.persisted())) await navigator.storage.persist();
  } catch {
    /* unsupported */
  }
}

export async function storageEstimate(): Promise<{ usage: number; quota: number } | null> {
  try {
    const e = await navigator.storage?.estimate?.();
    return e ? { usage: e.usage ?? 0, quota: e.quota ?? 0 } : null;
  } catch {
    return null;
  }
}

export async function remoteSize(url: string): Promise<number | null> {
  try {
    const res = await fetch(url, { method: "HEAD" });
    const len = Number(res.headers.get("content-length"));
    return len > 0 ? len : null;
  } catch {
    return null;
  }
}

/** Only hosts that send CORS headers can be cached as full, range-servable responses. */
const CORS_AUDIO_HOSTS = ["download.quranicaudio.com", "everyayah.com", "cdn.mp3quran.net", "server"];
export function canDownloadAudio(url: string): boolean {
  const host = new URL(url).hostname;
  return CORS_AUDIO_HOSTS.some((h) => (h === "server" ? /^server\d+\.mp3quran\.net$/.test(host) : host === h));
}

/**
 * Download a set of audio files as one item. `extra` lets callers store small companions in
 * IndexedDB (e.g. recitation timestamps, so ayah highlighting works offline).
 */
export function downloadAudio(id: string, title: string, urls: string[], extra: [string, unknown][] = [], expectedTotal = 0): Promise<boolean> {
  if (controllers.has(id)) return Promise.resolve(false);
  const ctrl = new AbortController();
  controllers.set(id, ctrl);
  const retry = () => downloadAudio(id, title, urls, extra, expectedTotal);
  patchActive(id, { title, received: 0, total: expectedTotal, status: "running", error: undefined, retry });
  void requestPersistence();

  return (async () => {
    const cache = await caches.open(AUDIO_CACHE);
    let received = 0;
    // One file per ayah: their sizes aren't known ahead, so the progress is by files.
    let done = 0;
    const byFiles = urls.length > 1 && !expectedTotal;
    for (const url of urls) {
      if (byFiles) patchActive(id, { share: done++ / urls.length });
      const hit = await cache.match(url);
      if (hit) {
        received += Number(hit.headers.get("content-length")) || 0;
        continue;
      }
      const res = await fetch(url, { mode: "cors", signal: ctrl.signal });
      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
      // The sign-in page of a public Wi-Fi answers to every address.
      if (/^(text|application\/(json|xhtml))/.test(res.headers.get("content-type") ?? "")) throw new Error("not a recording");
      if (!byFiles && !expectedTotal) patchActive(id, { total: Number(res.headers.get("content-length")) || 0 });
      halves.set(id, [...(halves.get(id) ?? []), url]);
      const reader = res.body.getReader();
      const chunks: Uint8Array[] = [];
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        received += value.length;
        patchReceived(id, received);
      }
      const blob = new Blob(chunks as BlobPart[], { type: res.headers.get("content-type") ?? "audio/mpeg" });
      // Store a full 200 response; the service worker answers Range requests from it.
      await cache.put(url, new Response(blob, { status: 200, headers: { "content-type": blob.type, "content-length": String(blob.size), "accept-ranges": "bytes" } }));
    }
    for (const [k, v] of extra) await idbSet(k, v, idbStore);
    const items = { ...st().items, [id]: { id, kind: "audio" as const, title, size: received, urls, idbKeys: extra.map(([k]) => k), at: Date.now() } };
    st().set({ items });
    halves.delete(id);
    patchActive(id, null);
    return true;
  })()
    .catch(async (e: Error) => {
      // Cancelled: nothing of it stays. Failed: what came stays, so a new try goes on from there.
      if (e.name === "AbortError") await dropHalf(id).finally(() => patchActive(id, null));
      else patchActive(id, { status: "error", error: reason(e) });
      return false;
    })
    .finally(() => controllers.delete(id));
}

/** Runs a download of texts: its progress, cancel and retry, and the item it leaves. True when it is all there. */
export function runDownload(id: string, title: string, total: number, retry: () => void, run: (signal: AbortSignal, received: (bytes: number) => void) => Promise<{ size: number; idbKeys: string[] }>): Promise<boolean> {
  if (controllers.has(id)) return Promise.resolve(false);
  const ctrl = new AbortController();
  controllers.set(id, ctrl);
  patchActive(id, { title, received: 0, total, status: "running", error: undefined, retry });
  void requestPersistence();
  return run(ctrl.signal, (received) => patchReceived(id, received))
    .then((done) => {
      st().set({ items: { ...st().items, [id]: { id, kind: "text", title, urls: [], at: Date.now(), ...done } } });
      patchActive(id, null);
      return true;
    })
    .catch((e: Error) => {
      if (ctrl.signal.aborted) patchActive(id, null);
      else patchActive(id, { status: "error", error: reason(e) });
      return false;
    })
    .finally(() => controllers.delete(id));
}

/** Text pack: one request for the whole Quran (alquran.cloud edition), stored in IndexedDB. */
export function downloadText(edition: string, title: string): Promise<boolean> {
  return runDownload(`text:${edition}`, title, 0, () => void downloadText(edition, title), async (signal, received) => {
    const res = await fetch(`https://api.alquran.cloud/v1/quran/${edition}`, { signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const raw = await res.text();
    received(raw.length);
    const d = JSON.parse(raw) as { data: { surahs: { ayahs: { text: string }[] }[] } };
    const texts = d.data.surahs.flatMap((s) => s.ayahs.map((a) => a.text));
    if (texts.length !== 6236) throw new Error(`incomplete edition (${texts.length})`);
    const key = `text:${edition}`;
    await idbSet(key, texts, idbStore);
    return { size: raw.length, idbKeys: [key] };
  });
}

/** Downloaded text pack (6236 strings, index = global ayah number − 1) or undefined. */
export const getTextPack = (edition: string) => idbGet<string[]>(`text:${edition}`, idbStore);

export function cancelDownload(id: string) {
  stops.set(id, (stops.get(id) ?? 0) + 1);
  controllers.get(id)?.abort();
}

export async function removeDownload(id: string) {
  const item = st().items[id];
  if (!item) {
    await dropHalf(id);
    return patchActive(id, null);
  }
  await dropFiles(id, item.urls);
  await idbDelMany(item.idbKeys, idbStore);
  const items = { ...st().items };
  delete items[id];
  st().set({ items });
}

/** Deletes downloads only — never bookmarks, notes or settings. */
export async function removeAllDownloads() {
  allStops++;
  for (const c of controllers.values()) c.abort();
  halves.clear();
  await caches.delete(AUDIO_CACHE);
  // With what is left of tafsirs whose download stopped halfway.
  const parts = (await idbAll(idbStore)).filter((k) => String(k).startsWith("tafsir:"));
  await idbDelMany([...Object.values(st().items).flatMap((i) => i.idbKeys), ...parts], idbStore);
  st().set({ items: {}, active: {} });
}

/** When the app starts: files of downloads that were cut off by closing it, which no list shows. */
export async function dropLeftovers() {
  if (typeof caches === "undefined" || !(await caches.has(AUDIO_CACHE))) return;
  const cache = await caches.open(AUDIO_CACHE);
  const files = await cache.keys();
  if (controllers.size) return;
  const used = new Set(Object.values(st().items).flatMap((i) => i.urls.map((url) => new URL(url, location.origin).href)));
  for (const { url } of files) if (!used.has(url)) await cache.delete(url);
}

export const isDownloaded = (id: string) => !!useDownloads.getState().items[id];

export function formatBytes(bytes: number, n: (v: number) => string) {
  if (bytes < 1024 * 1024) return `${n(Math.max(1, Math.round(bytes / 1024)))} KB`;
  if (bytes < 1024 ** 3) return `${n(Math.round((bytes / 1024 / 1024) * 10) / 10)} MB`;
  return `${n(Math.round((bytes / 1024 ** 3) * 100) / 100)} GB`;
}
