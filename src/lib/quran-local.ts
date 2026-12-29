import { getJson } from "./api/http";
import { splitWords } from "./quran-words";
import type { Chapter, Juz, Verse, Word } from "./api/quran";

/**
 * Bundled, precached Quran data (public/data, built by scripts/build-quran-data.ts).
 * Everything here works offline after the first visit; nothing is fetched from an API.
 */

interface RawVerse {
  n: number;
  id: number;
  u: string;
  p: number;
  j: number;
  h: number;
  s?: number;
  pb?: [number, number][];
  w?: string[];
}

const memo = new Map<string, Promise<unknown>>();
const once = <T>(url: string): Promise<T> => {
  let p = memo.get(url) as Promise<T> | undefined;
  if (!p) {
    p = getJson<T>(url).catch((e) => {
      memo.delete(url); // allow retry after a failure
      throw e;
    });
    memo.set(url, p);
  }
  return p;
};

export const loadChapters = () => once<Chapter[]>("/data/chapters.json");
export const loadJuzs = () => once<Juz[]>("/data/juz.json");
export const loadCleanText = () => once<string[]>("/data/search/quran-clean.json");

/** Rebuild the reader's Verse shape (words with positions and pages) from the compact file. */
function toVerse(surah: number, r: RawVerse): Verse {
  const texts = r.w ?? splitWords(r.u);
  let page = r.p;
  const breaks = new Map(r.pb ?? []);
  const words: Word[] = texts.map((t, i) => {
    page = breaks.get(i) ?? page;
    return { position: i + 1, char_type_name: "word", text_uthmani: t, page_number: page, line_number: 0 };
  });
  words.push({ position: texts.length + 1, char_type_name: "end", text_uthmani: String(r.n), page_number: page, line_number: 0 });
  return {
    id: r.id,
    verse_number: r.n,
    verse_key: `${surah}:${r.n}`,
    text_uthmani: r.u,
    page_number: r.p,
    juz_number: r.j,
    hizb_number: r.h,
    sajdah_number: r.s ?? null,
    words,
  };
}

export async function loadSurah(surah: number): Promise<Verse[]> {
  const d = await once<{ verses: RawVerse[] }>(`/data/quran/${String(surah).padStart(3, "0")}.json`);
  return d.verses.map((v) => toVerse(surah, v));
}

export async function loadVerse(key: string): Promise<Verse | undefined> {
  const [s, a] = key.split(":").map(Number);
  return (await loadSurah(s))[Math.floor(a) - 1]; // a place of Warsh can be within an ayah
}

/** First ayah key on a mushaf page (khatma "continue"): earliest surah reaching the page, first
 * ayah with a word on it. The list can be a page off for some short surahs, so the ones around it are looked at too. */
export async function pageStartKey(page: number, riwaya: "hafs" | "warsh" = "hafs"): Promise<string> {
  if (riwaya === "warsh") {
    const { surahs } = await (await import("./warsh")).loadWarsh();
    const s = surahs.findIndex((list) => list[list.length - 1].page >= page);
    return `${s + 1}:${surahs[s].find((v) => v.page >= page)!.at}`;
  }
  const chapters = await loadChapters();
  for (const c of chapters.filter((x) => x.pages[0] <= page + 1 && x.pages[1] >= page - 1)) {
    const hit = (await loadSurah(c.id)).find((v) => v.words.some((w) => w.page_number === page));
    if (hit) return hit.verse_key;
  }
  throw new Error(`page ${page}`);
}

/** Global ayah number (1..6236) → surah/ayah, using the bundled chapter list. */
export async function fromGlobal(id: number): Promise<{ surah: number; ayah: number }> {
  const chapters = await loadChapters();
  let n = id;
  for (const c of chapters) {
    if (n <= c.verses_count) return { surah: c.id, ayah: n };
    n -= c.verses_count;
  }
  throw new Error(`ayah ${id}`);
}
