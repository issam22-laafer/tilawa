import { create } from "zustand";
import { persist } from "zustand/middleware";

/** Hadith reading preferences and "continue reading", on this device only. */
interface HadithState {
  /** null = by UI language (on for en/fr, off for ar). */
  showTranslation: boolean | null;
  /** Show the chain of narrators; off = folded away, matn only (a button on each hadith opens it). */
  showIsnad: boolean;
  size: number;
  last: { book: string; section?: number; number?: number; at: number } | null;
  set: (p: Partial<Omit<HadithState, "set">>) => void;
}

export const useHadithSettings = create<HadithState>()(
  persist(
    (set) => ({
      showTranslation: null,
      showIsnad: true,
      size: 20,
      last: null,
      set: (p) => set(p),
    }),
    { name: "rahiquna-hadith", version: 1 },
  ),
);

export const translationOn = (pref: boolean | null, lang: string) => pref ?? lang !== "ar";
