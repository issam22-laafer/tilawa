import { clear as clearIdb } from "idb-keyval";
import { AUDIO_CACHE } from "@/lib/offline";

const PREFIX = "tilawa-";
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
  return JSON.stringify({ app: "tilawa", version: 1, exportedAt: new Date().toISOString(), data }, null, 2);
}

export function importBackup(json: string): number {
  const parsed = JSON.parse(json) as { app?: string; data?: Record<string, unknown> };
  if (parsed.app !== "tilawa" || !parsed.data || typeof parsed.data !== "object") throw new Error("invalid");
  let n = 0;
  for (const [k, v] of Object.entries(parsed.data)) {
    if (!k.startsWith(PREFIX)) continue;
    localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v));
    n++;
  }
  return n;
}

export async function clearAllData() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith(PREFIX))
    .forEach((k) => localStorage.removeItem(k));
  await clearIdb();
  if ("caches" in window) {
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n === AUDIO_CACHE || ["data-v1", "api-v1"].includes(n) || n.startsWith("tilawa")).map((n) => caches.delete(n)));
  }
}
