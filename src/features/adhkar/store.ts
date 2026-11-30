import { create } from "zustand";
import { persist } from "zustand/middleware";

export const localDay = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

interface AdhkarState {
  day: string;
  counts: Record<string, number>; // "morning:3" → taps today
  tap: (key: string, max: number) => number;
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
      resetCategory: (slug) =>
        set((s) => ({
          counts: Object.fromEntries(Object.entries(s.counts).filter(([k]) => !k.startsWith(`${slug}:`))),
        })),
    }),
    { name: "tilawa-adhkar", version: 1 },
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
  /** After-prayer set: 33 → 33 → 34 moves to the next phrase automatically. */
  autoAdvance: boolean;
  history: Record<string, number>; // day → total taps
  tap: () => void;
  reset: () => void;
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
      reset: () => set({ count: 0 }),
      set: (p) => set(p),
    }),
    { name: "tilawa-tasbih", version: 1 },
  ),
);
