import { clear as clearIdb } from "idb-keyval";
import { BRAND } from "@/config/brand";
import { useAdhkar, useAdhkarDisplay, useTasbih } from "@/features/adhkar/store";
import { useHabits } from "@/features/habits/store";
import { useHadithSettings } from "@/features/hadith/store";
import { useKhatma } from "@/features/library/khatma";
import { useLibrary } from "@/features/library/store";
import { usePlayer } from "@/features/player/store";
import { useLocation } from "@/features/prayer/locationStore";
import { usePrayerLog } from "@/features/prayer/logStore";
import { usePrayerSettings } from "@/features/prayer/prayerStore";
import { useSettings } from "@/features/settings/store";
import { idbStore, mapKey, mergeLibrary, parseStore, PREFIX, readBackup } from "@/lib/storage";

// The query cache lives in IndexedDB and is rebuilt from the APIs — never part of a backup.

export function exportBackup(): string {
  const data: Record<string, unknown> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)!;
    if (!k.startsWith(PREFIX)) continue;
    try {
      data[k] = JSON.parse(localStorage.getItem(k)!);
    } catch {
      data[k] = localStorage.getItem(k);
    }
  }
  return JSON.stringify({ app: BRAND.storagePrefix, version: 1, exportedAt: new Date().toISOString(), data }, null, 2);
}

/** What stays with a phone: the files of its downloads, and what it was told about installing. */
const OWN = ["downloads", "pwa", "review-session"].map((k) => PREFIX + k);

/** The stores as they are with nothing in them: what a field of each has to be. */
const EMPTY: Record<string, () => object> = {
  library: useLibrary.getInitialState,
  settings: useSettings.getInitialState,
  prayer: usePrayerSettings.getInitialState,
  location: useLocation.getInitialState,
  "prayer-log": usePrayerLog.getInitialState,
  habits: useHabits.getInitialState,
  khatma: useKhatma.getInitialState,
  adhkar: useAdhkar.getInitialState,
  tasbih: useTasbih.getInitialState,
  "adhkar-display": useAdhkarDisplay.getInitialState,
  hadith: useHadithSettings.getInitialState,
  player: usePlayer.getInitialState,
};

const kind = (v: unknown) => (Array.isArray(v) ? "list" : typeof v);
/** Leaves out of a damaged file the fields that would stop a page: of another kind than theirs, or with holes in a list. */
function sound(store: string, state: Record<string, unknown>) {
  const empty = EMPTY[store.slice(PREFIX.length)]?.() as Record<string, unknown> | undefined;
  if (!empty) return state;
  return Object.fromEntries(
    Object.entries(state).flatMap(([k, v]) => {
      const own = empty[k];
      if (own == null) return [[k, v]];
      if (v == null || kind(v) !== kind(own)) return [];
      if (Array.isArray(v)) return [[k, v.filter((x) => x != null)]];
      return [[k, typeof v === "object" ? Object.fromEntries(Object.entries(v).filter(([, x]) => x != null)) : v]];
    }),
  );
}

export interface ReadBackup {
  /** When it was made. */
  at?: string;
  stores: Record<string, string>;
}

/** Reads a backup file, of any of the app's names; throws on anything else. Nothing is written yet. */
export function openBackup(json: string): ReadBackup {
  const backup = readBackup(JSON.parse(json));
  const stores: Record<string, string> = {};
  for (const [k, v] of Object.entries(backup.data)) {
    const to = mapKey(k);
    if (!to || OWN.includes(to) || v == null) continue;
    // A store is an object with its state; the rest are lists and short texts.
    if (typeof v === "object" && !Array.isArray(v) && "state" in v && (typeof v.state !== "object" || !v.state)) continue;
    const store = parseStore(v);
    stores[to] = store?.state ? JSON.stringify({ ...store, state: sound(to, store.state) }) : typeof v === "string" ? v : JSON.stringify(v);
  }
  if (!Object.keys(stores).length) throw new Error("empty backup");
  return { at: Number.isNaN(Date.parse(backup.exportedAt ?? "")) ? undefined : backup.exportedAt, stores };
}

/** From here to the reload nothing is written: the open stores would put back what they had. */
const freeze = () => (Storage.prototype.setItem = () => {});

/**
 * Puts a backup on this phone: favourites, notes and places are joined with those here, the rest takes their place.
 * All of it or nothing: false when the phone has no room, with everything as it was.
 */
export function restoreBackup({ stores }: ReadBackup) {
  const LIBRARY = `${PREFIX}library`;
  const next = Object.entries(stores).map(([k, v]) => {
    const here = k === LIBRARY ? parseStore(localStorage.getItem(k)) : null;
    const inc = here && parseStore(v);
    return [k, here?.state && inc?.state ? JSON.stringify({ ...inc, state: mergeLibrary(here.state, inc.state) }) : v] as const;
  });
  const before = next.map(([k]) => [k, localStorage.getItem(k)] as const);
  for (const [k, v] of next) {
    // A write that fails is only told of, not thrown (guardStorage).
    localStorage.setItem(k, v);
    if (localStorage.getItem(k) === v) continue;
    for (const [key] of before) localStorage.removeItem(key);
    for (const [key, was] of before) if (was != null) localStorage.setItem(key, was);
    return false;
  }
  freeze();
  return true;
}

export async function clearAllData() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith(PREFIX) || k.startsWith(`${BRAND.storagePrefix}:`))
    .forEach((k) => localStorage.removeItem(k));
  freeze();
  await clearIdb(idbStore);
  if ("caches" in window) {
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith(PREFIX)).map((n) => caches.delete(n)));
  }
}
