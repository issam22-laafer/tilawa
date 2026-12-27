import { create } from "zustand";

interface ReaderUi {
  tafsirKey: string | null;
  /** Set by actions; the reader turns it into a URL change (?tafsir=…) so Back closes the drawer. */
  tafsirRequest: string | null;
  noteKey: string | null;
  imageKey: string | null;
  settingsOpen: boolean;
  /** The translations alone, from an ayah's "show translation". */
  translationsOpen: boolean;
  /** Memorization panel (MemoSheet). */
  memoOpen: boolean;
  /** The ayah it was opened from (as numbered in the text shown), else the one on screen. */
  memoFrom: number | null;
  /** Ayah key at the top of the viewport — drives last-read, indicator, keyboard shortcuts. */
  visibleKey: string | null;
  /** Ayah action sheet: which ayah, and the element it was opened from (desktop anchoring). */
  sheet: { key: string; rect: DOMRect | null } | null;
  /** Reading Warsh: the number, in Warsh, of the ayah the sheet was opened on (its Hafs key can stand for two). */
  warshPick: number | null;
  set: (p: Partial<ReaderUi>) => void;
}

export const useReaderUi = create<ReaderUi>()((set) => ({
  tafsirKey: null,
  tafsirRequest: null,
  noteKey: null,
  imageKey: null,
  settingsOpen: false,
  translationsOpen: false,
  memoOpen: false,
  memoFrom: null,
  visibleKey: null,
  sheet: null,
  warshPick: null,
  set: (p) => set(p),
}));

export const openAyahSheet = (key: string, el?: Element | null, warshPick: number | null = null) =>
  useReaderUi.getState().set({ sheet: { key, rect: el?.getBoundingClientRect() ?? null }, warshPick });
