export type Grade = "missed" | "hard" | "good";
export interface ReviewEntry {
  state: "ok" | "review";
  at: number;
  /** Next review (ms); absent on entries made before scheduling existed (treated as due). */
  due?: number;
  /** Days until the next review. */
  interval?: number;
  last?: Grade;
}

export const DAY = 86_400_000;
/** Missed → tomorrow, Hard → 3 days, Got it → 7 days, then doubling after each later "Got it". */
export function nextInterval(prev: ReviewEntry | undefined, g: Grade): number {
  if (g === "missed") return 1;
  if (g === "hard") return 3;
  return prev?.last === "good" && prev.interval ? Math.min(365, prev.interval * 2) : 7;
}
