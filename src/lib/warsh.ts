import { useQuery } from "@tanstack/react-query";
import { getJson } from "./api/http";
import { queryClient, restored } from "./queryClient";

import { placed, warshDrawn, warshWritten } from "./warsh-place";

export { isAt, warshAt, warshGroup, warshHizb, warshToCopy, warshWritten } from "./warsh-place";

/**
 * The text in the riwayah of Warsh 'an Nafi' (built by scripts/build-warsh-data.ts), for reading. It has its own count
 * of ayahs; links, bookmarks and the last place read go by the Hafs numbers everywhere, so each ayah says where it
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
  /** Its place in links, bookmarks, notes and the last place read (warsh-place.ts): `from`, or a tenth more. */
  at: number;
}
interface WarshText {
  basmala: string;
  surahs: WarshAyah[][];
}

export const WARSH_FONT = '"KFGQPC Warsh", "Warsh Dot", "Amiri Quran", serif';

type Raw = { basmala: string; surahs: [string, number, number, number, number][][] };
const FILE = "/data/warsh-10b.json";
const query = {
  queryKey: ["warsh", "places"],
  queryFn: async (): Promise<WarshText> => {
    const d = await getJson<Raw>(FILE);
    return { basmala: d.basmala, surahs: d.surahs.map((s) => placed(s.map(([text, page, juz, from, to], i) => ({ ayah: i + 1, text: warshDrawn(text), page, juz, from, to })))) };
  },
  staleTime: Infinity,
};
/** One copy for the reader, the book and the player, kept on the device with the other queries (main.tsx). */
export const loadWarsh = () => restored.then(() => queryClient.fetchQuery(query));
export const useWarsh = (enabled: boolean) => useQuery({ ...query, enabled });

/**
 * For a reader of Warsh: its text on the device, to read offline. Choosing it fetches it, but on a first visit the
 * service worker does not see that request: it is put where the worker will look for it.
 */
export async function keepWarsh() {
  if (!("serviceWorker" in navigator) || !("caches" in window)) return;
  await navigator.serviceWorker.ready;
  if (!(await caches.match(FILE))) await (await caches.open("rahiquna-data-v1")).add(FILE);
}

// Text selected by hand and copied: as it is written, without the signs that only our font has.
document.addEventListener("copy", (e) => {
  const shown = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement ? "" : (getSelection()?.toString() ?? "");
  const written = warshWritten(shown);
  if (written === shown || !e.clipboardData) return;
  e.clipboardData.setData("text/plain", written);
  e.preventDefault();
});
