/**
 * Which recording plays: pure rules shared by the engine, the reciter picker and the Listen pages
 * (checked by scripts/check-reciters.ts). Type-only imports, so the check runs under plain Node.
 */
import type { Reciter, Style } from "./reciters";

/** Curated reciters (quran.com, per-ayah files) have all 114 surahs; a library recording has its own list. */
export const hasSurah = (r: Reciter, surah: number) => r.engine !== "surah" || r.surahs.includes(surah);

/** The nearest surah after (dir 1) or before (dir -1) `from` that the reciter recorded, or null at either end. */
export function adjacentSurah(r: Reciter, from: number, dir: 1 | -1): number | null {
  for (let s = from + dir; s >= 1 && s <= 114; s += dir) if (hasSurah(r, s)) return s;
  return null;
}

/** Reading Hafs, a recording in another riwayah does not match it word for word. */
export const isHafs = (r: { rewaya_ar: string; rewaya_en: string }) => /حفص|hafs/i.test(`${r.rewaya_ar} ${r.rewaya_en}`);

export const isWarsh = (r: { rewaya_ar: string; rewaya_en: string }) => /ورش|warsh/i.test(`${r.rewaya_ar} ${r.rewaya_en}`);

export interface MoshafLike {
  id: string;
  surahs: number[];
  style: Style;
  rewaya_ar: string;
  rewaya_en: string;
}

/** Fewer than this is a handful of surahs, not a reciter's Quran. */
const SOME = 30;

/**
 * Better recording first: Hafs (it matches the text on screen) unless it is only a few surahs, then complete, then murattal (what people mean
 * by "play the surah"), then more surahs. Ties keep the catalogue's order.
 */
export function compareMoshaf(a: MoshafLike, b: MoshafLike): number {
  const score = (m: MoshafLike) => [isHafs(m) && m.surahs.length >= SOME ? 1 : 0, m.surahs.length >= 114 ? 1 : 0, isHafs(m) ? 1 : 0, m.style === "murattal" ? 1 : 0, m.surahs.length];
  const sa = score(a);
  const sb = score(b);
  for (let i = 0; i < sa.length; i++) if (sa[i] !== sb[i]) return sb[i] - sa[i];
  return 0;
}

/**
 * The recording a library reciter opens on: one the listener already uses (in `known`, most important first:
 * playing, default, favourites), otherwise the best one by compareMoshaf. Returns an index into `moshaf`.
 */
export function preferredMoshaf(moshaf: readonly MoshafLike[], known: readonly (string | null | undefined)[] = []): number {
  if (!moshaf.length) return 0;
  for (const id of known) {
    const i = id ? moshaf.findIndex((m) => m.id === id) : -1;
    if (i >= 0) return i;
  }
  let best = 0;
  for (let i = 1; i < moshaf.length; i++) if (compareMoshaf(moshaf[i], moshaf[best]) < 0) best = i;
  return best;
}
