import { clear as clearIdb } from "idb-keyval";
import { BRAND } from "@/config/brand";
import { BackupSchema, idbStore, mapKey, PREFIX } from "@/lib/storage";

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

/** Restores a backup over this device's data. Files from before the rename (app: "tilawa") map to the new keys. */
export function importBackup(json: string): number {
  const parsed = BackupSchema.safeParse(JSON.parse(json));
  if (!parsed.success) throw new Error("invalid");
  let n = 0;
  for (const [k, v] of Object.entries(parsed.data.data)) {
    const to = mapKey(k);
    if (!to) continue;
    localStorage.setItem(to, typeof v === "string" ? v : JSON.stringify(v));
    n++;
  }
  return n;
}

export async function clearAllData() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith(PREFIX) || k.startsWith(`${BRAND.storagePrefix}:`))
    .forEach((k) => localStorage.removeItem(k));
  await clearIdb(idbStore);
  if ("caches" in window) {
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith(PREFIX)).map((n) => caches.delete(n)));
  }
}
