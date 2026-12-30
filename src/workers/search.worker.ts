/// <reference lib="webworker" />
import { copiedAyah, letterBones, normalizeArabic, withoutReference } from "@/lib/arabic-normalize";

/**
 * Offline Quran search over the bundled quran-simple-clean text (precached by the service worker).
 * A normalised substring scan, not a token index: Arabic attaches prefixes (و، ف، ب، ال…) to words,
 * so "الصبر" must also find "بالصبر" and "والصابرين"-style forms. 6236 short strings scan in a few ms.
 * The normalised copy is built lazily on first use and kept for the worker's lifetime.
 */

/** Three words the plain text writes with an alef, and the mushaf with a ya (5:31, 17:32, 39:56): found either way. */
const ALSO = [["ويلتى", "ويلتا"], ["الزنى", "الزنا"], ["حسرتى", "حسرتا"]] as const;

interface Chapter {
  id: number;
  verses_count: number;
}

let ready: Promise<{ texts: string[]; norm: string[]; refs: [number, number][] }> | null = null;

function load() {
  ready ??= (async () => {
    const [texts, chapters] = await Promise.all([
      fetch("/data/search/quran-clean.json").then((r) => r.json() as Promise<string[]>),
      fetch("/data/chapters.json").then((r) => r.json() as Promise<Chapter[]>),
    ]);
    const refs: [number, number][] = [];
    for (const c of chapters) for (let a = 1; a <= c.verses_count; a++) refs.push([c.id, a]);
    return { texts, norm: texts.map((t) => ` ${normalizeArabic(t)} ${ALSO.filter(([, plain]) => t.includes(plain)).map(([mushaf, plain]) => `${normalizeArabic(t.replace(plain, mushaf))} `).join("")}`), refs };
  })().catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}

self.onmessage = async (e: MessageEvent<{ id: number; q: string; limit: number }>) => {
  const { id, q, limit } = e.data;
  try {
    const { texts, norm, refs } = await load();
    const nq = normalizeArabic(withoutReference(q));
    const terms = nq.split(" ").filter(Boolean);
    if (!terms.length) return self.postMessage({ id, count: 0, matches: [] });
    const phrase: number[] = [];
    const loose: number[] = [];
    norm.forEach((t, i) => {
      if (t.includes(nq)) phrase.push(i);
      else if (terms.length > 1 && terms.every((w) => t.includes(w))) loose.push(i);
    });
    const copied = !phrase.length && copiedAyah(q);
    if (copied) texts.forEach((t, i) => letterBones(t).includes(copied) && !loose.includes(i) && phrase.push(i));
    const all = [...phrase, ...loose];
    self.postMessage({
      id,
      count: all.length,
      matches: all.slice(0, limit).map((i) => ({ text: texts[i], surah: refs[i][0], ayah: refs[i][1] })),
    });
  } catch (err) {
    self.postMessage({ id, error: String(err) });
  }
};
