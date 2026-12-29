import i18n from "i18next";
import { createStore, entries, setMany } from "idb-keyval";
import { BRAND, LEGACY } from "@/config/brand";
import { parseBackup, type Backup } from "./backupFormat";

/**
 * Storage names after the renames (تلاوة "tilawa" → "rahiqna" → "rahiquna") and the one-time moves from the old names.
 *  localStorage   "rahiquna-<store>" (was "rahiqna-<store>", before that "tilawa-<store>"; recent searches were unprefixed)
 *  IndexedDB      database "rahiquna-db" (was "rahiqna-db", before that idb-keyval's default "keyval-store")
 *  Cache Storage  "rahiquna-*-v1" (renamed in the service worker, which carries downloaded audio over)
 */
export const PREFIX = `${BRAND.storagePrefix}-`;
const OLD_PREFIXES = LEGACY.prefixes.map((p) => `${p}-`);
const MIGRATED = `${BRAND.storagePrefix}:migrated-v1`;
/** Set when a hand-off brought data from the old site: Settings › Downloads shows a one-time note. */
export const AUDIO_NOTE = `${BRAND.storagePrefix}:audio-note`;
/** sessionStorage: the result of a hand-off, shown as a toast once the app has started. */
export const TRANSFER_RESULT = `${BRAND.storagePrefix}:transfer`;

export const idbStore = createStore(`${BRAND.storagePrefix}-db`, "keyval");

const UNPREFIXED: Record<string, string> = { "palette-recent": "palette-recent", "search-recent": "search-recent" };

/** New key for an old one ("rahiqna-library" or "tilawa-library" → "rahiquna-library"), the key itself if already new, or null to drop it. */
export function mapKey(k: string): string | null {
  if (k.startsWith(PREFIX)) return k;
  const old = OLD_PREFIXES.find((p) => k.startsWith(p));
  if (old) return PREFIX + k.slice(old.length);
  if (k in UNPREFIXED) return PREFIX + UNPREFIXED[k];
  return null;
}

/** Synchronous, before any store hydrates (imported first by main.tsx): old localStorage keys move to the new names. */
export function migrateLocalStorage() {
  try {
    if (localStorage.getItem(MIGRATED)) return;
    for (const k of Object.keys(localStorage)) {
      const to = mapKey(k);
      if (!to || to === k) continue;
      if (localStorage.getItem(to) === null) localStorage.setItem(to, localStorage.getItem(k)!);
      localStorage.removeItem(k);
    }
    localStorage.removeItem("update-later-until");
    localStorage.setItem(MIGRATED, "1");
  } catch {
    /* storage blocked (private mode): nothing to migrate */
  }
}

/** Background: offline text packs and saved timings move from the older databases to "rahiquna-db"; the query cache is rebuilt. */
export async function migrateIndexedDb() {
  const flag = `${MIGRATED}:idb`;
  if (localStorage.getItem(flag) || typeof indexedDB === "undefined") return;
  try {
    const names = (await indexedDB.databases?.())?.map((d) => d.name);
    for (const db of ["keyval-store", ...LEGACY.prefixes.map((p) => `${p}-db`)]) {
      if (names && !names.includes(db)) continue;
      const old = createStore(db, "keyval");
      const rows = (await entries(old)).filter(([k]) => !/-query-cache/.test(String(k)));
      if (rows.length) await setMany(rows, idbStore);
      indexedDB.deleteDatabase(db);
    }
    localStorage.setItem(flag, "1");
  } catch {
    /* try again next start */
  }
}

/** The backup file and the hand-off payload: same shape, from either brand. */
export const readBackup = (v: unknown): Backup => parseBackup(v, [BRAND.storagePrefix, ...LEGACY.apps]);

/**
 * When the phone gives no more room, writing throws: a tap would then break off half-way. The change stays on screen
 * and the reader is told, once in a while, that it is not kept.
 */
export function guardStorage() {
  const write = Storage.prototype.setItem;
  let told = 0;
  Storage.prototype.setItem = function (key, value) {
    try {
      write.call(this, key, value);
    } catch (e) {
      if (this !== localStorage) return; // where a page was scrolled to, and the like
      console.warn(e);
      if (Date.now() - told < 60_000) return;
      told = Date.now();
      void import("@/components/ui/Toast").then(({ toast }) => toast(i18n.t("common.storageFull"), { duration: 8000 }));
    }
  };
}

type Persisted = { state?: Record<string, unknown>; version?: number };
type Stamped = { at?: number };

export const parseStore = (v: unknown): Persisted | null => {
  try {
    return (typeof v === "string" ? JSON.parse(v) : v) as Persisted;
  } catch {
    return null;
  }
};
const newer = <T extends Stamped>(a: T | undefined, b: T | undefined) => ((b?.at ?? 0) > (a?.at ?? 0) ? b : a);

/** Library: union of bookmarks, notes, history, collections and favourites; furthest progress; newest last-read. */
export function mergeLibrary(cur: Record<string, unknown>, inc: Record<string, unknown>) {
  const byKey = <T extends Stamped>(a: T[] = [], b: T[] = [], key: (x: T) => string) => {
    const m = new Map<string, T>();
    for (const x of [...a, ...b]) m.set(key(x), newer(m.get(key(x)), x)!);
    return [...m.values()];
  };
  type B = Stamped & { key: string };
  type H = Stamped & { surah: number };
  const newest = (a: unknown, b: unknown) => {
    const out = { ...(b as Record<string, Stamped>) };
    for (const [k, v] of Object.entries((a as Record<string, Stamped>) ?? {})) out[k] = newer(out[k], v)!;
    return out;
  };
  const progress: Record<string, number> = { ...(inc.progress as Record<string, number>) };
  for (const [k, v] of Object.entries((cur.progress as Record<string, number>) ?? {})) progress[k] = Math.max(progress[k] ?? 0, v);
  const union = (a: unknown, b: unknown) => [...new Set([...((a as string[]) ?? []), ...((b as string[]) ?? [])])];
  return {
    ...inc,
    ...cur,
    bookmarks: byKey(cur.bookmarks as B[], inc.bookmarks as B[], (b) => b.key),
    notes: newest(cur.notes, inc.notes),
    progress,
    history: byKey(cur.history as H[], inc.history as H[], (h) => String(h.surah)).sort((a, b) => (b.at ?? 0) - (a.at ?? 0)),
    lastRead: newer(cur.lastRead as Stamped | undefined, inc.lastRead as Stamped | undefined) ?? null,
    readingMark: newer(cur.readingMark as Stamped | undefined, inc.readingMark as Stamped | undefined) ?? null,
    collections: union(cur.collections, inc.collections),
    favoriteReciters: union(cur.favoriteReciters, inc.favoriteReciters),
    savedHadith: byKey(cur.savedHadith as B[], inc.savedHadith as B[], (h) => h.key),
    review: newest(cur.review, inc.review),
  };
}

/**
 * Writes a hand-off into this origin without losing anything already here: missing stores are added, the
 * library is merged, and for every other store the data already on this device wins (it is the newer one).
 * Downloads are skipped (audio files cannot cross origins); returns how many stores changed.
 */
export function mergeInto(data: Record<string, unknown>): number {
  let n = 0;
  for (const [k, v] of Object.entries(data)) {
    const to = mapKey(k);
    if (!to || to === `${PREFIX}pwa`) continue;
    if (to === `${PREFIX}downloads`) {
      const items = (parseStore(v)?.state?.items ?? {}) as Record<string, { kind?: string }>;
      if (Object.values(items).some((i) => i.kind !== "text")) localStorage.setItem(AUDIO_NOTE, "1");
      continue;
    }
    const raw = typeof v === "string" ? v : JSON.stringify(v);
    const existing = localStorage.getItem(to);
    if (existing === null) {
      localStorage.setItem(to, raw);
      n++;
    } else if (to === `${PREFIX}library`) {
      const cur = parseStore(existing);
      const inc = parseStore(v);
      if (cur?.state && inc?.state) {
        localStorage.setItem(to, JSON.stringify({ ...cur, state: mergeLibrary(cur.state, inc.state) }));
        n++;
      }
    }
  }
  return n;
}

/** base64url → gzip → JSON (the old site's moved.html encodes it the other way). */
async function decodePayload(s: string): Promise<unknown> {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  return JSON.parse(await new Response(stream).text());
}

/**
 * "#transfer=<payload>" from the old site: merge it, drop the fragment and report the result for a toast.
 * Returns true when the page must reload so the stores pick up the merged data.
 */
export async function receiveTransfer(): Promise<boolean> {
  if (!location.hash.startsWith("#transfer=")) return false;
  const payload = location.hash.slice("#transfer=".length);
  history.replaceState(history.state, "", location.pathname + location.search);
  try {
    const backup = readBackup(await decodePayload(payload));
    mergeInto(backup.data);
    sessionStorage.setItem(TRANSFER_RESULT, "ok");
  } catch {
    sessionStorage.setItem(TRANSFER_RESULT, "error");
  }
  return true;
}
