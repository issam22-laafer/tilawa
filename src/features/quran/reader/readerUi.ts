import { create } from "zustand";

interface ReaderUi {
  tafsirKey: string | null;
  /** Set by actions; the reader turns it into a URL change (?tafsir=…) so Back closes the drawer. */
  tafsirRequest: string | null;
  noteKey: string | null;
  imageKey: string | null;
  settingsOpen: boolean;
  /** Memorization panel (MemoSheet). */
  memoOpen: boolean;
  /** Ayah key at the top of the viewport — drives last-read, indicator, keyboard shortcuts. */
  visibleKey: string | null;
  /** Ayah action sheet: which ayah, and the element it was opened from (desktop anchoring). */
  sheet: { key: string; rect: DOMRect | null } | null;
  set: (p: Partial<ReaderUi>) => void;
}

export const useReaderUi = create<ReaderUi>()((set) => ({
  tafsirKey: null,
  tafsirRequest: null,
  noteKey: null,
  imageKey: null,
  settingsOpen: false,
  memoOpen: false,
  visibleKey: null,
  sheet: null,
  set: (p) => set(p),
}));

export const openAyahSheet = (key: string, el?: Element | null) =>
  useReaderUi.getState().set({ sheet: { key, rect: el?.getBoundingClientRect() ?? null } });
