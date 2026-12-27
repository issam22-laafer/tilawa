import { useQuery } from "@tanstack/react-query";
import { getJson } from "./api/http";

export { warshAt, warshGroup, warshHizb } from "./warsh-place";

/**
 * The text in the riwayah of Warsh 'an Nafi' (built by scripts/build-warsh-data.ts), for reading. It has its own count
 * of ayahs; links, bookmarks and the last place read keep the Hafs numbers everywhere, so each ayah says where it
 * stands there. Fetched when Warsh is chosen; the service worker then keeps it for offline use.
 */
export interface WarshAyah {
  /** Its number in the mushaf of Warsh. */
  ayah: number;
  text: string;
  page: number;
  juz: number;
  /** The Hafs ayahs it covers, whole or in part. */
  from: number;
  to: number;
}
interface WarshText {
  basmala: string;
  surahs: WarshAyah[][];
}

export const WARSH_FONT = '"KFGQPC Warsh", "Amiri Quran", serif';

type Raw = { basmala: string; surahs: [string, number, number, number, number][][] };
const FILE = "/data/warsh-10.json";
let loaded: Promise<WarshText> | undefined;
export function loadWarsh(): Promise<WarshText> {
  loaded ??= getJson<Raw>(FILE).then(
    (d) => ({ basmala: d.basmala, surahs: d.surahs.map((s) => s.map(([text, page, juz, from, to], i) => ({ ayah: i + 1, text, page, juz, from, to }))) }),
    (e) => {
      loaded = undefined; // allow retry after a failure
      throw e;
    },
  );
  return loaded;
}
export const useWarsh = (enabled: boolean) => useQuery({ queryKey: ["warsh"], enabled, queryFn: loadWarsh, staleTime: Infinity });

/**
 * For a reader of Warsh: its text on the device, to read offline. Choosing it fetches it, but on a first visit the
 * service worker does not see that request, so nothing would be kept.
 */
export async function keepWarsh() {
  if (!("serviceWorker" in navigator) || !("caches" in window)) return;
  await navigator.serviceWorker.ready;
  if (navigator.serviceWorker.controller && !(await caches.match(FILE))) await fetch(FILE);
}
