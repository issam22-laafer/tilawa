import { create } from "zustand";

interface ReaderUi {
  tafsirKey: string | null;
  noteKey: string | null;
  imageKey: string | null;
  settingsOpen: boolean;
  /** Ayah key at the top of the viewport — drives last-read, indicator, keyboard shortcuts. */
  visibleKey: string | null;
  set: (p: Partial<ReaderUi>) => void;
}

export const useReaderUi = create<ReaderUi>()((set) => ({
  tafsirKey: null,
  noteKey: null,
  imageKey: null,
  settingsOpen: false,
  visibleKey: null,
  set: (p) => set(p),
}));
