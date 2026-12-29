import { create } from "zustand";
import { persist } from "zustand/middleware";
import { localDay } from "@/features/adhkar/store";
import { completePreset, uncompletePreset } from "@/features/habits/store";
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
  /** The wird of today, or of the day it was marked on a home screen widget. */
  markToday: (day?: string) => void;
  undoToday: (day?: string) => void;
  /** Another end date, from the page reached. */
  move: (target: string) => void;
  cancel: () => void;
}

const dayMs = 86_400_000;
const parse = (d: string) => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)));
export const addDays = (d: string, n: number) => new Date(parse(d) + n * dayMs).toISOString().slice(0, 10);

/** The pages a day the plan was made with. */
export function pace(plan: KhatmaPlan) {
  const first = Math.min(plan.page, ...Object.values(plan.done).map((d) => d.from));
  return Math.max(1, Math.ceil((TOTAL_PAGES - first + 1) / (Math.round((parse(plan.target) - parse(plan.start)) / dayMs) + 1)));
}

/** Today's wird: remaining pages spread evenly over remaining days (today included). Past the end date (`late`), it goes on at the plan's pace. */
export function todayWird(plan: KhatmaPlan, today = localDay()) {
  const doneToday = plan.done[today];
  const left = Math.round((parse(plan.target) - parse(today)) / dayMs) + 1;
  // Today's is read: the pages a day are those of the days after it.
  if (doneToday && left > 1 && plan.page <= TOTAL_PAGES)
    return { ...doneToday, perDay: Math.ceil((TOTAL_PAGES - plan.page + 1) / (left - 1)), daysLeft: left, late: false, doneToday: true };
  const page = doneToday ? doneToday.from : plan.page;
  const daysLeft = Math.max(1, left);
  const remaining = TOTAL_PAGES - page + 1;
  const perDay = left < 1 ? pace(plan) : Math.max(1, Math.ceil(remaining / daysLeft));
  return { from: page, to: Math.min(TOTAL_PAGES, page + perDay - 1), perDay, daysLeft, late: left < 1, doneToday: !!doneToday };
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

/** Rounded down, as on the widget: a hundred only once it is finished. */
export const khatmaPercent = (plan: KhatmaPlan) => Math.floor(((plan.page - 1) / TOTAL_PAGES) * 100);

export const useKhatma = create<KhatmaState>()(
  persist(
    (set, get) => ({
      plan: null,
      start: (target, fromPage = 1) => set({ plan: { start: localDay(), target, page: Math.max(1, Math.min(TOTAL_PAGES, fromPage)), done: {} } }),
      markToday: (day = localDay()) => {
        const plan = get().plan;
        if (!plan) return;
        const w = todayWird(plan, day);
        if (w.doneToday || plan.page > TOTAL_PAGES) return;
        set({ plan: { ...plan, page: w.to + 1, done: { ...plan.done, [day]: { from: w.from, to: w.to } } } });
        completePreset("quran", day);
      },
      undoToday: (day = localDay()) => {
        const plan = get().plan;
        const d = plan?.done[day];
        if (!plan || !d) return;
        const done = { ...plan.done };
        delete done[day];
        set({ plan: { ...plan, page: d.from, done } });
        uncompletePreset("quran", day);
      },
      move: (target) => set((s) => (s.plan ? { plan: { ...s.plan, target } } : s)),
      cancel: () => set({ plan: null }),
    }),
    { name: "rahiquna-khatma", version: 1 },
  ),
);
