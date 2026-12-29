import { isAt } from "@/lib/warsh-place";
import type { Bookmark, LibraryState } from "./store";

/**
 * What is saved for an ayah in either text: Hafs and Warsh divide some ayahs differently, so the same words can have been
 * saved under another key (Hafs 2:2 is within Warsh 2:1).
 */
interface Shown {
  surah: number;
  /** Its number in Hafs, or in Warsh its place and the last Hafs ayah it holds. */
  ayah: number;
  warsh?: { at: number; to: number };
}
const fits = ({ surah, ayah, warsh }: Shown, key: string) => {
  if (!key.startsWith(`${surah}:`)) return false;
  const a = Number(key.slice(key.indexOf(":") + 1));
  return warsh ? isAt(warsh, a) : Math.floor(a) === ayah;
};
const own = (x: Shown) => `${x.surah}:${x.warsh?.at ?? x.ayah}`;

export function bookmarkAt(s: Pick<LibraryState, "bookmarks">, x: Shown): Bookmark | undefined {
  let near: Bookmark | undefined;
  for (const b of s.bookmarks) {
    if (b.key === own(x)) return b;
    if (!near && fits(x, b.key)) near = b;
  }
  return near;
}
/** The key its note is under. */
export function noteAt(s: Pick<LibraryState, "notes">, x: Shown): string | undefined {
  if (s.notes[own(x)]) return own(x);
  for (const key in s.notes) if (fits(x, key)) return key;
}
