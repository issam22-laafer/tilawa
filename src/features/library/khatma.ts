import { create } from "zustand";
import { persist } from "zustand/middleware";
import { localDay } from "@/features/adhkar/store";
import { completePreset } from "@/features/habits/store";
import { TOTAL_PAGES } from "@/lib/api/quran";

export interface KhatmaPlan {
  start: string; // YYYY-MM-DD
  target: string; // YYYY-MM-DD (inclusive)
  page: number; // next page to read
  done: Record<string, { from: number; to: number }>;
}

interface KhatmaState {
  plan: KhatmaPlan | null;
  start: (target: string, fromPage?: number) => void;
  markToday: () => void;
  undoToday: () => void;
  cancel: () => void;
}

const dayMs = 86_400_000;
const parse = (d: string) => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)));
export const addDays = (d: string, n: number) => new Date(parse(d) + n * dayMs).toISOString().slice(0, 10);

/** Today's wird: remaining pages spread evenly over remaining days (today included). */
export function todayWird(plan: KhatmaPlan, today = localDay()) {
  const doneToday = plan.done[today];
  const page = doneToday ? doneToday.from : plan.page;
  const daysLeft = Math.max(1, Math.round((parse(plan.target) - parse(today)) / dayMs) + 1);
  const remaining = TOTAL_PAGES - page + 1;
  const perDay = Math.max(1, Math.ceil(remaining / daysLeft));
  return { from: page, to: Math.min(TOTAL_PAGES, page + perDay - 1), perDay, daysLeft, doneToday: !!doneToday };
}

export function streak(plan: KhatmaPlan, today = localDay()) {
  let d = plan.done[today] ? today : addDays(today, -1);
  let n = 0;
  while (plan.done[d]) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

export const khatmaPercent = (plan: KhatmaPlan) => Math.round(((plan.page - 1) / TOTAL_PAGES) * 100);

export const useKhatma = create<KhatmaState>()(
  persist(
    (set, get) => ({
      plan: null,
      start: (target, fromPage = 1) => set({ plan: { start: localDay(), target, page: Math.max(1, Math.min(TOTAL_PAGES, fromPage)), done: {} } }),
      markToday: () => {
        const plan = get().plan;
        if (!plan) return;
        const w = todayWird(plan);
        if (w.doneToday) return;
        set({ plan: { ...plan, page: w.to + 1, done: { ...plan.done, [localDay()]: { from: w.from, to: w.to } } } });
        completePreset("quran");
      },
      undoToday: () => {
        const plan = get().plan;
        const d = plan?.done[localDay()];
        if (!plan || !d) return;
        const done = { ...plan.done };
        delete done[localDay()];
        set({ plan: { ...plan, page: d.from, done } });
      },
      cancel: () => set({ plan: null }),
    }),
    { name: "rahiquna-khatma", version: 1 },
  ),
);
