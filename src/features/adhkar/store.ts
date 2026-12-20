import { create } from "zustand";
import { persist } from "zustand/middleware";

export const localDay = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

interface AdhkarState {
  day: string;
  counts: Record<string, number>; // "morning:3" → taps today
  tap: (key: string, max: number) => number;
  /** Undo the last count on one dhikr. */
  untap: (key: string) => void;
  resetCategory: (slug: string) => void;
}

/** Progress resets each calendar day. */
export const useAdhkar = create<AdhkarState>()(
  persist(
    (set, get) => ({
      day: localDay(),
      counts: {},
      tap: (key, max) => {
        const today = localDay();
        const counts = get().day === today ? get().counts : {};
        const next = Math.min(max, (counts[key] ?? 0) + 1);
        set({ day: today, counts: { ...counts, [key]: next } });
        return next;
      },
      untap: (key) => {
        const today = localDay();
        const counts = get().day === today ? get().counts : {};
        set({ day: today, counts: { ...counts, [key]: Math.max(0, (counts[key] ?? 0) - 1) } });
      },
      resetCategory: (slug) =>
        set((s) => ({
          counts: Object.fromEntries(Object.entries(s.counts).filter(([k]) => !k.startsWith(`${slug}:`))),
        })),
    }),
    { name: "rahiquna-adhkar", version: 1 },
  ),
);

/** Today's counts (stale days read as empty without waiting for a write). */
export function useTodayCounts() {
  const day = useAdhkar((s) => s.day);
  const counts = useAdhkar((s) => s.counts);
  return day === localDay() ? counts : {};
}

interface TasbihState {
  preset: string; // preset id or "custom"
  customLabel: string;
  customTarget: number;
  count: number;
  /** The count each other dhikr was left at, so switching between them never loses one. */
  saved?: Record<string, number>;
  /** After-prayer set: 33 → 33 → 34 moves to the next phrase automatically. */
  autoAdvance: boolean;
  history: Record<string, number>; // day → total taps
  /** Soft click on each tap (off by default). */
  sound?: boolean;
  /** Free counting, no target. */
  noTarget?: boolean;
  tap: () => void;
  /** Remove the last count. */
  undo: () => void;
  reset: () => void;
  /** Switch dhikr: the current count is kept for it, and the chosen one resumes where it was left (or from 0). */
  choose: (preset: string, fresh?: boolean) => void;
  set: (p: Partial<TasbihState>) => void;
}

export const useTasbih = create<TasbihState>()(
  persist(
    (set) => ({
      preset: "subhanallah",
      customLabel: "",
      customTarget: 100,
      count: 0,
      autoAdvance: true,
      history: {},
      tap: () =>
        set((s) => {
          const d = localDay();
          return { count: s.count + 1, history: { ...s.history, [d]: (s.history[d] ?? 0) + 1 } };
        }),
      undo: () =>
        set((s) => {
          if (!s.count) return {};
          const d = localDay();
          return { count: s.count - 1, history: { ...s.history, [d]: Math.max(0, (s.history[d] ?? 0) - 1) } };
        }),
      reset: () => set({ count: 0 }),
      choose: (preset, fresh = false) =>
        set((s) =>
          s.preset === preset && !fresh
            ? {}
            : { preset, count: fresh ? 0 : (s.saved?.[preset] ?? 0), saved: { ...s.saved, [s.preset]: s.count, ...(fresh ? { [preset]: 0 } : {}) } },
        ),
      set: (p) => set(p),
    }),
    { name: "rahiquna-tasbih", version: 1 },
  ),
);

/** Display options for the adhkar pages (Aa): text size and which parts show. */
interface AdhkarDisplay {
  size: number; // px, 18–36
  translation: boolean | null; // null = default (on in English and French)
  virtue: boolean;
  source: boolean;
  autoAdvance: boolean;
  set: (p: Partial<Omit<AdhkarDisplay, "set">>) => void;
}

export const useAdhkarDisplay = create<AdhkarDisplay>()(
  persist(
    (set) => ({ size: 22, translation: null, virtue: true, source: true, autoAdvance: true, set: (p) => set(p) }),
    { name: "rahiquna-adhkar-display", version: 1 },
  ),
);
