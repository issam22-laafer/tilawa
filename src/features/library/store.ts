import { create } from "zustand";
import { persist } from "zustand/middleware";
import { dueAt, gradeBase, nextInterval, type Grade, type ReviewEntry } from "./review";

export interface LastRead {
  surah: number;
  ayah: number;
  juz?: number;
  page?: number;
  /** Read in the mushaf, page by page: "continue reading" opens it there. */
  book?: boolean;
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

export interface LibraryState {
  lastRead: LastRead | null;
  /** The place the reader marked by hand («ضع علامة القراءة هنا»); "continue reading" goes here when set. */
  readingMark: LastRead | null;
  setReadingMark: (r: { surah: number; ayah: number } | null) => void;
  /** Furthest ayah reached per surah, for "45 / 110" in the index: its place (warsh-place.ts), a tenth further for some of Warsh. */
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
  /** `reached`: the furthest ayah read in each surah, when a page holds several. */
  setLastRead: (r: Omit<LastRead, "at">, reached?: Record<number, number>) => void;
  toggleBookmark: (key: string) => void;
  /** Undo of a removal: back with its own date and place. */
  putBack: (what: { bookmark: Bookmark } | { hadith: SavedHadith }) => void;
  setBookmarkCollection: (key: string, collection: string) => void;
  addCollection: (name: string) => void;
  /** The ayahs in it follow. To the name of another one, the two become one. */
  renameCollection: (from: string, to: string) => void;
  /** Its ayahs stay saved, under "General". */
  removeCollection: (name: string) => void;
  /** Undo of a removal. */
  restoreCollection: (name: string, was: string[], ayahs: string[]) => void;
  setNote: (key: string, text: string) => void;
  toggleFavoriteReciter: (id: string) => void;
}

export const DEFAULT_COLLECTION = "default";

/** The start of a hadith, up to the end of a word. */
const opening = (text: string, max = 600) => (text.length <= max ? text : text.slice(0, text.lastIndexOf(" ", max)));

export { nextInterval, reviewState, type Grade, type ReviewEntry, type ReviewState } from "./review";

/** Ayahs of Warsh graded in the mushaf were kept as "2:255.1", which no review could find: under their Hafs ayah now. */
function wholeAyahs(review: Record<string, ReviewEntry>) {
  const out: Record<string, ReviewEntry> = {};
  for (const [k, v] of Object.entries(review)) {
    const key = k.replace(/\.\d+$/, "");
    if (!out[key] || v.at > out[key].at) out[key] = v;
  }
  return out;
}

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
            : { savedHadith: [{ key, book: h.book, number: h.number, text: opening(h.text), at: Date.now() }, ...s.savedHadith] };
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
      setLastRead: (r, reached = { [r.surah]: r.ayah }) =>
        set((s) => {
          const entry = { ...r, at: Date.now() };
          return {
            lastRead: entry,
            progress: { ...s.progress, ...Object.fromEntries(Object.entries(reached).map(([k, a]) => [k, Math.max(s.progress[Number(k)] ?? 0, a)])) },
            history: [entry, ...s.history.filter((h) => h.surah !== r.surah)].slice(0, 30),
          };
        }),
      toggleBookmark: (key) =>
        set((s) => ({
          bookmarks: s.bookmarks.some((b) => b.key === key)
            ? s.bookmarks.filter((b) => b.key !== key)
            : [{ key, at: Date.now(), collection: DEFAULT_COLLECTION }, ...s.bookmarks],
        })),
      putBack: (x) =>
        set((s) => {
          const at = <T extends { key: string; at: number }>(list: T[], one: T) => [...list.filter((y) => y.key !== one.key), one].sort((a, b) => b.at - a.at);
          return "bookmark" in x ? { bookmarks: at(s.bookmarks, x.bookmark) } : { savedHadith: at(s.savedHadith, x.hadith) };
        }),
      setBookmarkCollection: (key, collection) =>
        set((s) => ({ bookmarks: s.bookmarks.map((b) => (b.key === key ? { ...b, collection } : b)) })),
      addCollection: (name) =>
        set((s) => (s.collections.includes(name) ? s : { collections: [...s.collections, name] })),
      renameCollection: (from, to) =>
        set((s) => ({
          collections: [...new Set(s.collections.map((c) => (c === from ? to : c)))],
          bookmarks: s.bookmarks.map((b) => (b.collection === from ? { ...b, collection: to } : b)),
        })),
      removeCollection: (name) =>
        set((s) => ({
          collections: s.collections.filter((c) => c !== name),
          bookmarks: s.bookmarks.map((b) => (b.collection === name ? { ...b, collection: DEFAULT_COLLECTION } : b)),
        })),
      restoreCollection: (name, was, ayahs) =>
        set((s) => ({
          // In its place; one made since then stays.
          collections: [...new Set([...was, ...s.collections])],
          bookmarks: s.bookmarks.map((b) => (ayahs.includes(b.key) ? { ...b, collection: name } : b)),
        })),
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
      version: 3,
      migrate: (state) => {
        const s = state as Partial<LibraryState>;
        return {
          ...s,
          bookmarks: (s.bookmarks ?? []).map((b) => ({ ...b, collection: b.collection ?? DEFAULT_COLLECTION })),
          review: wholeAyahs(s.review ?? {}),
        } as LibraryState;
      },
    },
  ),
);
