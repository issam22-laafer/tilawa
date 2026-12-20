import { create } from "zustand";
import { persist } from "zustand/middleware";
import { dueAt, gradeBase, nextInterval, type Grade, type ReviewEntry } from "./review";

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
  collection: string;
}

/** A saved hadith: where it is, and the start of its text (the Library lists it with no network). */
export interface SavedHadith {
  key: string; // "bukhari:1"
  book: string;
  number: number;
  text: string;
  at: number;
}

export interface Note {
  key: string;
  text: string;
  at: number;
}

interface LibraryState {
  lastRead: LastRead | null;
  /** The place the reader marked by hand («ضع علامة القراءة هنا»); "continue reading" goes here when set. */
  readingMark: LastRead | null;
  setReadingMark: (r: { surah: number; ayah: number } | null) => void;
  /** Furthest ayah reached per surah, for "45 / 110" in the index. */
  progress: Record<number, number>;
  /** Most recent first, one entry per surah. */
  history: LastRead[];
  bookmarks: Bookmark[];
  collections: string[];
  notes: Record<string, Note>;
  favoriteReciters: string[];
  savedHadith: SavedHadith[];
  toggleHadith: (h: { book: string; number: number; text: string }) => void;
  /** Memorization self-check per ayah ("2:255"): mastered, or needs review (the "للمراجعة" list). */
  review: Record<string, ReviewEntry>;
  setReview: (key: string, state: "ok" | "review" | null) => void;
  /** Self-grading in memorization: schedules the ayah in the review queue (Library › Review). */
  grade: (key: string, g: Grade) => void;
  setLastRead: (r: Omit<LastRead, "at">) => void;
  toggleBookmark: (key: string) => void;
  setBookmarkCollection: (key: string, collection: string) => void;
  addCollection: (name: string) => void;
  setNote: (key: string, text: string) => void;
  toggleFavoriteReciter: (id: string) => void;
}

export const DEFAULT_COLLECTION = "default";

export { nextInterval, reviewState, type Grade, type ReviewEntry, type ReviewState } from "./review";

export const useLibrary = create<LibraryState>()(
  persist(
    (set) => ({
      lastRead: null,
      readingMark: null,
      setReadingMark: (r) => set({ readingMark: r ? { ...r, at: Date.now() } : null }),
      progress: {},
      history: [],
      bookmarks: [],
      collections: [DEFAULT_COLLECTION],
      notes: {},
      favoriteReciters: [],
      savedHadith: [],
      toggleHadith: (h) =>
        set((s) => {
          const key = `${h.book}:${h.number}`;
          return s.savedHadith.some((x) => x.key === key)
            ? { savedHadith: s.savedHadith.filter((x) => x.key !== key) }
            : { savedHadith: [{ key, book: h.book, number: h.number, text: h.text.slice(0, 240), at: Date.now() }, ...s.savedHadith] };
        }),
      review: {},
      setReview: (key, state) =>
        set((s) => {
          const review = { ...s.review };
          if (state) review[key] = { state, at: Date.now() };
          else delete review[key];
          return { review };
        }),
      grade: (key, g) =>
        set((s) => {
          const now = Date.now();
          const base = gradeBase(s.review[key], now);
          const interval = nextInterval(base, g, now);
          const prev = base && { ...base, prev: undefined };
          return { review: { ...s.review, [key]: { state: g === "good" ? "ok" : "review", at: now, due: dueAt(interval, now), interval, last: g, prev } } };
        }),
      setLastRead: (r) =>
        set((s) => {
          const entry = { ...r, at: Date.now() };
          return {
            lastRead: entry,
            progress: { ...s.progress, [r.surah]: Math.max(s.progress[r.surah] ?? 0, r.ayah) },
            history: [entry, ...s.history.filter((h) => h.surah !== r.surah)].slice(0, 30),
          };
        }),
      toggleBookmark: (key) =>
        set((s) => ({
          bookmarks: s.bookmarks.some((b) => b.key === key)
            ? s.bookmarks.filter((b) => b.key !== key)
            : [{ key, at: Date.now(), collection: DEFAULT_COLLECTION }, ...s.bookmarks],
        })),
      setBookmarkCollection: (key, collection) =>
        set((s) => ({ bookmarks: s.bookmarks.map((b) => (b.key === key ? { ...b, collection } : b)) })),
      addCollection: (name) =>
        set((s) => (s.collections.includes(name) ? s : { collections: [...s.collections, name] })),
      setNote: (key, text) =>
        set((s) => {
          const notes = { ...s.notes };
          if (text.trim()) notes[key] = { key, text, at: Date.now() };
          else delete notes[key];
          return { notes };
        }),
      toggleFavoriteReciter: (id) =>
        set((s) => ({
          favoriteReciters: s.favoriteReciters.includes(id)
            ? s.favoriteReciters.filter((x) => x !== id)
            : [...s.favoriteReciters, id],
        })),
    }),
    {
      name: "rahiquna-library",
      version: 2,
      migrate: (state) => {
        const s = state as Partial<LibraryState>;
        return {
          ...s,
          bookmarks: (s.bookmarks ?? []).map((b) => ({ ...b, collection: b.collection ?? DEFAULT_COLLECTION })),
        } as LibraryState;
      },
    },
  ),
);
