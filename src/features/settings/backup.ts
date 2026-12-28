import { clear as clearIdb } from "idb-keyval";
import { BRAND } from "@/config/brand";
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
    stores[to] = typeof v === "string" ? v : JSON.stringify(v);
  }
  if (!Object.keys(stores).length) throw new Error("empty backup");
  return { at: backup.exportedAt, stores };
}

/** From here to the reload nothing is written: the open stores would put back what they had. */
const freeze = () => (Storage.prototype.setItem = () => {});

/** Puts a backup on this phone: favourites, notes and places are joined with those here, the rest takes their place. */
export function restoreBackup({ stores }: ReadBackup) {
  const LIBRARY = `${PREFIX}library`;
  for (const [k, v] of Object.entries(stores)) {
    const here = k === LIBRARY ? parseStore(localStorage.getItem(k)) : null;
    const inc = here && parseStore(v);
    localStorage.setItem(k, here?.state && inc?.state ? JSON.stringify({ ...inc, state: mergeLibrary(here.state, inc.state) }) : v);
  }
  freeze();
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
