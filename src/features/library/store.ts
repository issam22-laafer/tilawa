import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface LastRead {
  surah: number;
  ayah: number;
  juz?: number;
  page?: number;
  at: number;
}

export interface Bookmark {
  key: string; // "2:255"
  at: number;
}

interface LibraryState {
  lastRead: LastRead | null;
  bookmarks: Bookmark[];
  setLastRead: (r: Omit<LastRead, "at">) => void;
  toggleBookmark: (key: string) => void;
}

// Extended in phases 2 and 5 (notes, history, khatma).
export const useLibrary = create<LibraryState>()(
  persist(
    (set) => ({
      lastRead: null,
      bookmarks: [],
      setLastRead: (r) => set({ lastRead: { ...r, at: Date.now() } }),
      toggleBookmark: (key) =>
        set((s) => ({
          bookmarks: s.bookmarks.some((b) => b.key === key)
            ? s.bookmarks.filter((b) => b.key !== key)
            : [{ key, at: Date.now() }, ...s.bookmarks],
        })),
    }),
    { name: "tilawa-library", version: 1 },
  ),
);
