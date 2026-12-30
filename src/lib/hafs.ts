import { getJson } from "./api/http";

/**
 * The King Fahd Complex's font of Hafs, the letters of the printed Madinah mushaf. It is made for the Complex's own
 * writing of the text (public/data/quran-hafs, scripts/build-hafs-data.ts) and no other: in the Unicode text its sukun
 * would be the sign of a silent letter. So the two are only ever used together, on the pages of the mushaf.
 */
export const HAFS_FONT = '"KFGQPC Hafs", "Amiri Quran", serif';

const surahs = new Map<number, Promise<string[][]>>();
/** The words of each ayah of a surah as the Complex writes them, one for each word of the Unicode text. */
export function loadHafsWords(surah: number) {
  let p = surahs.get(surah);
  if (!p) {
    p = getJson<string[][]>(`/data/quran-hafs/${String(surah).padStart(3, "0")}.json`);
    p.catch(() => surahs.delete(surah)); // allow retry after a failure
    surahs.set(surah, p);
  }
  return p;
}
