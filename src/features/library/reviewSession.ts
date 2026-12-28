import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { useSettings } from "@/features/settings/store";
import { useMemoReveal } from "@/features/quran/reader/memo";
import { useLibrary } from "./store";
import type { Grade } from "./review";

/**
 * A review session: the ayahs to review, in order, and the grades given so far. The reader walks through it
 * (ReviewBar): each grade moves on to the next ayah, across surahs. Kept for the tab only (sessionStorage).
 */
interface ReviewSession {
  queue: string[];
  done: Record<string, Grade>;
  /** Bumped on every grade in the session, so the bar knows to move on. */
  tick: number;
  start: (keys: string[]) => void;
  skip: () => void;
  end: () => void;
}

export const useReviewSession = create<ReviewSession>()(
  persist(
    (set) => ({
      queue: [],
      done: {},
      tick: 0,
      start: (keys) => {
        useMemoReveal.getState().reset();
        const s = useSettings.getState();
        // Hidden for the session only, unless the reader had it so.
        s.set({ hideText: true, hiddenForReview: s.hideText ? s.hiddenForReview : true });
        set({ queue: keys, done: {}, tick: 0 });
      },
      // Not now: to the end of the queue.
      skip: () =>
        set((s) => {
          const cur = currentKey(s);
          return cur ? { queue: [...s.queue.filter((k) => k !== cur), cur] } : s;
        }),
      end: () => {
        set({ queue: [], done: {}, tick: 0 });
        showAgain();
      },
    }),
    { name: "rahiquna-review-session", storage: createJSONStorage(() => sessionStorage), partialize: (s) => ({ queue: s.queue, done: s.done }) },
  ),
);

function showAgain() {
  const s = useSettings.getState();
  if (s.hiddenForReview) s.set({ hideText: false, hiddenForReview: false });
}
// The app was closed during a session, which is gone with it.
if (!useReviewSession.getState().queue.length) showAgain();

/** The ayah being reviewed: the first in the queue not graded yet (null once all are). */
export const currentKey = (s: Pick<ReviewSession, "queue" | "done">) => s.queue.find((k) => !s.done[k]) ?? null;

/**
 * The ayah a grade is for. One of Warsh can hold several of Hafs (`to`: the last): in a session it stands for the one
 * under review.
 */
export function reviewKey(s: Pick<ReviewSession, "queue" | "done">, key: string, to?: number) {
  const cur = currentKey(s);
  if (!cur || !to || s.queue.includes(key)) return key;
  const [[cs, ca], [ks, ka]] = [cur, key].map((k) => k.split(":").map(Number));
  return cs === ks && ca >= ka && ca <= to ? cur : key;
}

/** Grade an ayah from the reader: schedules it, and in a session marks it done so the session moves on. */
export function gradeAyah(key: string, g: Grade) {
  useLibrary.getState().grade(key, g);
  const s = useReviewSession.getState();
  if (s.queue.includes(key)) useReviewSession.setState({ done: { ...s.done, [key]: g }, tick: s.tick + 1 });
}
