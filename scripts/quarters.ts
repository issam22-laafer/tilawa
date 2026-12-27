/**
 * Where each part of a hizb begins, from the texts themselves. They mark one (۞) wherever it begins inside a surah:
 * the quarters in Hafs, the eighths in Warsh. One that opens with a surah has no mark, and is found from those around it.
 * Used by build-quarters.ts and check-quarters.ts.
 */
import { readFileSync } from "node:fs";
import { warshHizb } from "../src/lib/warsh-place.ts";

const data = (name: string) => JSON.parse(readFileSync(new URL(`../public/data/${name}`, import.meta.url), "utf8"));
export interface Ayah {
  key: string;
  surah: number;
  hizb: number;
  marked: boolean;
  first: boolean;
}

export const hafsAyahs = (): Ayah[] =>
  Array.from({ length: 114 }, (_, i) => i + 1).flatMap((surah) =>
    (data(`quran/${String(surah).padStart(3, "0")}.json`).verses as { n: number; u: string; h: number }[]).map((v) => ({ key: `${surah}:${v.n}`, surah, hizb: v.h, marked: v.u.includes("۞"), first: v.n === 1 })),
  );
export const warshAyahs = (): Ayah[] =>
  (data("warsh-10.json").surahs as [string, number, number][][]).flatMap((list, i) =>
    list.map(([text, , juz], k) => ({ key: `${i + 1}:${k + 1}`, surah: i + 1, hizb: warshHizb(i + 1, { ayah: k + 1, juz }), marked: text.includes("۞"), first: k === 0 })),
  );

/**
 * The surahs that open a quarter where the marks of Hafs leave more than one possible (rub_el_hizb_number of the
 * quran.com API, the source of the text).
 */
const OPENING: Record<string, number> = Object.fromEntries(
  [[30, 162], [33, 167], [49, 206], [56, 214], [65, 223], [66, 224], [68, 226], [69, 227], [75, 231], [80, 234], [82, 235], [84, 236], [90, 238], [94, 239]].map(([surah, rub]) => [`${surah}:1`, (rub - 1) * 2]),
);

/**
 * Each beginning, as an eighth counted from 0 through the 60 hizbs; -1 where the marks do not say which one it is.
 * `known`: places of which that is known already; `all`: every surah that opens one is among them.
 */
function beginnings(ayahs: Ayah[], step: 1 | 2, known: Record<string, number>, all = false): Record<string, number> {
  const out: Record<string, number> = {};
  for (let hizb = 1; hizb <= 60; hizb++) {
    const [start, ...rest] = ayahs.filter((a) => a.hizb === hizb);
    const from = (hizb - 1) * 8;
    out[start.key] = from;
    const may = rest.filter((a) => a.marked || a.first);
    const missing = 8 / step - 1 - may.filter((a) => a.marked).length;
    // In Warsh, one place in surah 15 has no mark at all.
    const gaps = Math.max(0, missing - may.filter((a) => !a.marked).length);
    // Every way to give the parts to the marks and to the surahs that begin here, in order.
    const ways: Map<Ayah, number>[] = [];
    const place = (at: number, slot: number, left: number, way: [Ayah, number][]) => {
      if (slot === 8) return void (may.slice(at).some((a) => a.marked || (all && known[a.key] != null)) || ways.push(new Map(way)));
      if (left) place(at, slot + step, left - 1, way);
      for (let i = at; i < may.length; i++) {
        const a = may[i];
        if ((known[a.key] ?? from + slot) === from + slot) place(i + 1, slot + step, left, [...way, [a, slot]]);
        if (a.marked || (all && known[a.key] != null)) break;
      }
    };
    place(0, step, gaps, []);
    if (!ways.length) throw new Error(`hizb ${hizb}: its parts cannot be placed`);
    for (const a of may) {
      const places = new Set(ways.map((w) => w.get(a)));
      const [only] = places;
      if (places.size === 1 && only) out[a.key] = from + only;
      else if (a.marked) out[a.key] = -1;
    }
  }
  return out;
}

export function quarters() {
  const hafs = beginnings(hafsAyahs(), 2, OPENING, true);
  // A place that begins a quarter in Hafs begins the same one in Warsh.
  const surahs = data("warsh-10.json").surahs as [string, number, number, number, number][][];
  const known: Record<string, number> = {};
  surahs.forEach((list, i) =>
    list.forEach(([, , , from, to], k) => {
      for (let a = from; a <= to; a++) if (hafs[`${i + 1}:${a}`] != null) known[`${i + 1}:${k + 1}`] = hafs[`${i + 1}:${a}`];
    }),
  );
  return { hafs, warsh: beginnings(warshAyahs(), 1, known) };
}
