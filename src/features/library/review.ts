export type Grade = "missed" | "hard" | "good";
export interface ReviewEntry {
  state: "ok" | "review";
  at: number;
  /** Next review (ms, local midnight); absent on entries made before scheduling existed (treated as due). */
  due?: number;
  /** Days until the next review. */
  interval?: number;
  last?: Grade;
  /** The entry before today's grade: grading again the same day replaces that grade instead of stacking on it. */
  prev?: ReviewEntry;
}

export const DAY = 86_400_000;
/** "Got it" climbs this ladder: the classic hifz review rhythm (next day, 3 days, a week, two weeks, a month…). */
const LADDER = [1, 3, 7, 14, 30, 60, 120, 240, 365];
/** An ayah counts as mastered once its review interval reaches a month. */
export const MASTERED_DAYS = 30;

/** Local midnight `days` days from `now`: reviews fall due by calendar day, not by the hour they were graded. */
export function dueAt(days: number, now = Date.now()) {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d.getTime();
}

/** Whole calendar days from today until `ms` (0 = today or earlier). */
export function daysUntil(ms: number, now = Date.now()) {
  return Math.max(0, Math.round((dueAt(0, ms) - dueAt(0, now)) / DAY));
}

/**
 * Days until the next review.
 * - Missed: tomorrow, whatever came before.
 * - Hard: half the current interval (at least a day), so a shaky ayah comes back sooner without starting over.
 * - Got it: one step up the ladder from the time it actually held: the scheduled interval, or longer when it was
 *   reviewed late and still remembered. Reviewing early never shortens the interval.
 * The first grade of an ayah: Missed → tomorrow, Hard → 2 days, Got it → 3 days.
 */
export function nextInterval(prev: ReviewEntry | undefined, g: Grade, now = Date.now()): number {
  if (g === "missed") return 1;
  const cur = prev?.interval ?? 0;
  if (!prev || !cur) return g === "good" ? 3 : 2;
  if (g === "hard") return Math.max(1, Math.round(cur / 2));
  // Days it actually held. Early, only that counts (so it can't climb); on time or late, at least the interval.
  const held = Math.round((now - prev.at) / DAY);
  const early = prev.due != null && now < prev.due;
  const base = early ? held : Math.max(cur, held);
  return Math.max(cur, LADDER.find((d) => d > base) ?? LADDER[LADDER.length - 1]);
}

/** What a grade builds on: today's earlier grade of the same ayah doesn't count. */
export function gradeBase(e: ReviewEntry | undefined, now = Date.now()) {
  return e && e.at >= dueAt(0, now) ? e.prev : e;
}

export type ReviewState = "due" | "learning" | "mastered";
export function reviewState(v: ReviewEntry, now = Date.now()): ReviewState {
  if (v.due == null ? v.state === "review" : v.due <= now) return "due";
  if (v.last !== "missed" && v.last !== "hard" && (v.interval ?? 0) >= MASTERED_DAYS) return "mastered";
  return "learning";
}
