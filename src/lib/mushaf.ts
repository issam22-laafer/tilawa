import { getJson } from "./api/http";
import type { Verse } from "./api/quran";
import { loadChapters, loadJuzs, loadSurah } from "./quran-local";
import { ayahNumber } from "./format";
import { isAt, loadWarsh, warshAt, warshHizb, type WarshAyah } from "./warsh";
import { loadHafsWords } from "./hafs";
import { juzStart, loadQuarters, partOf, type Part } from "./quarters";
import { isSajda, isSakta, signApart } from "./signs";
import type { Riwaya } from "@/features/settings/store";

/**
 * The mushaf as a book of 604 pages. Hafs: the words of the bundled text set in the 15 lines of the printed Madinah
 * mushaf (scripts/build-mushaf-lines.ts). Warsh: its own text on the pages and lines the Complex gives it
 * (scripts/build-warsh-lines.ts). Both are set to one width by the reader (features/mushaf/setLines.ts).
 */
export const PAGES = 604;

export interface Token {
  /** Which ayah (PageAyah.id). */
  id: string;
  text: string;
  /** Place in the ayah, from 1; 0 for the ayah's number. */
  word: number;
}
export interface PageAyah {
  id: string; // "2:255": the surah and the ayah's own number
  surah: number;
  /** Its number in the text shown. */
  ayah: number;
  /** The Hafs ayahs it covers: links, bookmarks and the last place read go by these. */
  from: number;
  to: number;
  /** Its place (warsh-place.ts); in Hafs, its number. */
  at: number;
  warsh?: boolean;
  key: string; // `${surah}:${at}`
  text: string;
  /** Whether its first and last words are on this page. */
  begins: boolean;
  ends: boolean;
}
export type Line = { kind: "title"; surah: number; juz: number; hizb: number; /** The part of a hizb that begins with the surah. */ part?: Part } | { kind: "basmala" } | { kind: "text"; tokens: Token[]; /** The last line of a surah. */ last?: boolean };

export interface BookPage {
  page: number;
  juz: number;
  /** The hizb its first ayah is in. */
  hizb: number;
  /** What the margin of a printed page would say: the part of a hizb that begins on it, its sajdah and its saktah. */
  part?: Part;
  sajda?: PageAyah;
  sakta?: PageAyah;
  /** The text is that of Warsh. */
  warsh: boolean;
  lines: Line[];
  ayahs: PageAyah[];
  basmala: string;
}

const once = <T>(load: () => Promise<T>) => {
  let p: Promise<T> | undefined;
  return () =>
    (p ??= load().catch((e: unknown) => {
      p = undefined; // allow retry after a failure
      throw e;
    }));
};
const loadLines = once(() => getJson<number[][]>("/data/mushaf-lines.json"));
const loadWarshLines = once(() => getJson<number[][]>("/data/mushaf-lines-warsh.json"));

/** Of the parts that begin on a page, the one to name: a juz before a hizb, a half before a quarter. */
const largest = (parts: (Part | undefined)[]) => {
  const rank = (p: Part) => (juzStart(p) ? 5 : p.part < 0 ? 0 : p.part === 0 ? 4 : p.part === 4 ? 3 : p.part % 2 ? 1 : 2);
  return parts.filter((p) => !!p).sort((a, b) => rank(b) - rank(a))[0];
};

const surahs = new Map<number, Promise<Verse[]>>();
function verses(surah: number) {
  let p = surahs.get(surah);
  if (!p) {
    p = loadSurah(surah);
    p.catch(() => surahs.delete(surah));
    surahs.set(surah, p);
  }
  return p;
}

async function hafsPage(page: number): Promise<BookPage> {
  const [chapters, all, { hafs: parts }] = await Promise.all([loadChapters(), loadLines(), loadQuarters()]);
  // The chapter list goes by another printing, a page off for some short surahs: the words themselves decide.
  const here = chapters.filter((c) => c.pages[0] <= page + 1 && c.pages[1] >= page - 1);
  const [texts, written, fatiha] = await Promise.all([Promise.all(here.map((c) => verses(c.id))), Promise.all(here.map((c) => loadHafsWords(c.id))), verses(1)]);
  const tokens: Token[] = [];
  const ayahs: PageAyah[] = [];
  const begun: (Part | undefined)[] = [];
  let sajda: PageAyah | undefined;
  let sakta: PageAyah | undefined;
  let juz = 0;
  let hizb = 0;
  here.forEach((c, i) => {
    for (const v of texts[i]) {
      const mine = v.words.filter((w) => w.page_number === page);
      if (!mine.length) continue;
      juz ||= v.juz_number;
      hizb ||= v.hizb_number;
      const id = v.verse_key;
      ayahs.push({
        id,
        surah: c.id,
        ayah: v.verse_number,
        from: v.verse_number,
        at: v.verse_number,
        to: v.verse_number,
        key: id,
        text: v.text_uthmani,
        begins: mine[0].position === 1,
        ends: mine[mine.length - 1] === v.words[v.words.length - 1],
      });
      const added = ayahs[ayahs.length - 1];
      if (added.begins) begun.push(partOf(parts[id], v.hizb_number));
      if (mine.some((w) => isSajda(w.text_uthmani))) sajda = added;
      if (mine.some((w) => isSakta(w.text_uthmani))) sakta = added;
      for (const w of mine) tokens.push(w.char_type_name === "end" ? { id, word: 0, text: ayahNumber(v.verse_number) } : { id, word: w.position, text: signApart(written[i][v.verse_number - 1][w.position - 1]) });
    }
  });
  // A title can stand at the foot of the page before its surah.
  const heads = new Map(await Promise.all(all[page - 1].filter((n) => n < 0).map(async (n) => [-n, (await verses(-n))[0]] as const)));
  const title = (surah: number): Line => ({ kind: "title", surah, juz: heads.get(surah)!.juz_number, hizb: heads.get(surah)!.hizb_number, part: partOf(parts[`${surah}:1`], heads.get(surah)!.hizb_number) });
  let at = 0;
  const lines = all[page - 1].map((n): Line => (n < 0 ? title(-n) : n === 0 ? { kind: "basmala" } : { kind: "text", tokens: tokens.slice(at, (at += n)) }));
  for (const line of lines) {
    if (line.kind !== "text") continue;
    const end = line.tokens[line.tokens.length - 1];
    const [s, a] = end.id.split(":").map(Number);
    line.last = !end.word && a === chapters[s - 1].verses_count;
  }
  return { page, juz, hizb, part: largest(begun), sajda, sakta, warsh: false, lines, ayahs, basmala: fatiha[0].text_uthmani };
}

/** What each page of Warsh begins with: a surah, an ayah and its word (an ayah can go on from the page before). */
let warshStarts: [surah: number, ayah: number, word: number][] | undefined;
function startsOf(lines: number[][], surahs: WarshAyah[][]) {
  let [s, a, w] = [0, 0, 0];
  return lines.map((page): [number, number, number] => {
    const start: [number, number, number] = [s, a, w];
    for (let n = page.reduce((sum, x) => sum + Math.max(0, x), 0); n > 0; ) {
      // Its words, then its number.
      const left = surahs[s][a].text.split(" ").length + 1 - w;
      if (n < left) {
        w += n;
        break;
      }
      n -= left;
      w = 0;
      if (++a === surahs[s].length) [s, a] = [s + 1, 0];
    }
    return start;
  });
}

async function warshPage(page: number): Promise<BookPage> {
  const [text, all, { warsh: parts }] = await Promise.all([loadWarsh(), loadWarshLines(), loadQuarters()]);
  warshStarts ??= startsOf(all, text.surahs);
  const here = all[page - 1];
  const begun: (Part | undefined)[] = [];
  let sajda: PageAyah | undefined;
  const ayahs: PageAyah[] = [];
  const tokens: Token[] = [];
  let juz = 0;
  let hizb = 0;
  let [s, a, w] = warshStarts[page - 1];
  for (let left = here.reduce((sum, n) => sum + Math.max(0, n), 0); left > 0; ) {
    const surah = s + 1;
    const v = text.surahs[s][a];
    const words = v.text.split(" ");
    const last = Math.min(words.length + 1, w + left);
    const mine = words.slice(w, last);
    juz ||= v.juz;
    hizb ||= warshHizb(surah, v);
    const id = `${surah}:${v.ayah}`;
    const added: PageAyah = { id, surah, ayah: v.ayah, from: v.from, to: v.to, at: v.at, warsh: true, key: `${surah}:${v.at}`, text: v.text, begins: w === 0, ends: last > words.length };
    ayahs.push(added);
    if (added.begins) begun.push(partOf(parts[id], warshHizb(surah, v)));
    if (mine.some(isSajda)) sajda = added;
    mine.forEach((t, k) => tokens.push({ id, word: w + k + 1, text: signApart(t) }));
    if (added.ends) tokens.push({ id, word: 0, text: ayahNumber(v.ayah) });
    left -= last - w;
    w = 0;
    if (++a === text.surahs[s].length) [s, a] = [s + 1, 0];
  }
  let at = 0;
  const lines = here.map((n): Line => {
    if (n === 0) return { kind: "basmala" };
    if (n > 0) return { kind: "text", tokens: tokens.slice(at, (at += n)) };
    const first = text.surahs[-n - 1][0];
    return { kind: "title", surah: -n, juz: first.juz, hizb: warshHizb(-n, first), part: partOf(parts[`${-n}:1`], warshHizb(-n, first)) };
  });
  for (const line of lines) {
    if (line.kind !== "text") continue;
    const end = line.tokens[line.tokens.length - 1];
    const [surah, ayah] = end.id.split(":").map(Number);
    line.last = !end.word && ayah === text.surahs[surah - 1].length;
  }
  return { page, juz, hizb, part: largest(begun), sajda, warsh: true, lines, ayahs, basmala: text.basmala };
}

export const bookPage = (page: number, riwaya: Riwaya) => ({
  queryKey: ["mushaf-page", riwaya, page],
  queryFn: () => (riwaya === "warsh" ? warshPage(page) : hafsPage(page)),
  staleTime: Infinity,
  networkMode: "always" as const,
});

/** The page an ayah (its Hafs number) begins on, or that a word of it is on. `warshAyah`: which one, where it stands for two. */
export async function pageOfAyah(riwaya: Riwaya, surah: number, ayah: number, at: { word?: number | null; warshAyah?: number | null } = {}): Promise<number> {
  if (riwaya === "warsh") {
    const list = (await loadWarsh()).surahs[surah - 1];
    return ((at.warshAyah && list[at.warshAyah - 1]) || warshAt(list, ayah)).page;
  }
  const v = (await verses(surah))[Math.floor(ayah) - 1];
  return (at.word && v?.words[at.word - 1]?.page_number) || v?.words[0].page_number || 1;
}

/** The page a juz begins on, and its first ayah (Hafs number). */
export async function pageOfJuz(riwaya: Riwaya, juz: number): Promise<{ page: number; key: string }> {
  if (riwaya === "warsh") {
    const all = (await loadWarsh()).surahs;
    const s = all.findIndex((list) => list.some((v) => v.juz === juz));
    const v = all[s].find((x) => x.juz === juz)!;
    return { page: v.page, key: `${s + 1}:${v.at}` };
  }
  const [surah, range] = Object.entries((await loadJuzs()).find((j) => j.juz_number === juz)!.verse_mapping)[0];
  const ayah = Number(range.split("-")[0]);
  return { page: await pageOfAyah(riwaya, Number(surah), ayah), key: `${surah}:${ayah}` };
}

/** What stands for a page as "the last place read": the first ayah that begins on it. */
export const firstAyah = (p: BookPage) => p.ayahs.find((a) => a.begins) ?? p.ayahs[0];

/** Whether a saved place (it may be one of Warsh, within an ayah of Hafs) is this ayah's in the text shown. */
export const isPlaced = (a: PageAyah, place: number) => (a.warsh ? isAt(a, place) : Math.floor(place) === a.ayah);
