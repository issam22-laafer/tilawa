#!/usr/bin/env -S node --experimental-strip-types
/** Self-check for the memorization review schedule (src/features/library/review.ts). */
import assert from "node:assert/strict";
import { DAY, daysUntil, dueAt, gradeBase, nextInterval, reviewState, type ReviewEntry } from "../src/features/library/review.ts";

const now = new Date(2026, 5, 15, 21, 0).getTime(); // 9 pm
const graded = (daysAgo: number, interval: number, last: ReviewEntry["last"] = "good"): ReviewEntry => {
  const at = now - daysAgo * DAY;
  return { state: last === "good" ? "ok" : "review", at, interval, last, due: dueAt(interval, at) };
};

// First grade.
assert.equal(nextInterval(undefined, "missed", now), 1);
assert.equal(nextInterval(undefined, "hard", now), 2);
assert.equal(nextInterval(undefined, "good", now), 3);
// On time: one step up the ladder.
assert.equal(nextInterval(graded(3, 3), "good", now), 7);
assert.equal(nextInterval(graded(7, 7), "good", now), 14);
assert.equal(nextInterval(graded(14, 14, "hard"), "good", now), 30);
assert.equal(nextInterval(graded(240, 240), "good", now), 365);
assert.equal(nextInterval(graded(365, 365), "good", now), 365);
// Early: never shrinks, never jumps.
assert.equal(nextInterval(graded(1, 14), "good", now), 14);
// Late and still remembered: climbs from the time it actually held.
assert.equal(nextInterval(graded(40, 7), "good", now), 60);
// Hard: half, at least a day. Missed: tomorrow.
assert.equal(nextInterval(graded(30, 30), "hard", now), 15);
assert.equal(nextInterval(graded(1, 1, "hard"), "hard", now), 1);
assert.equal(nextInterval(graded(60, 60), "missed", now), 1);
// Legacy entries (no interval) start over.
assert.equal(nextInterval({ state: "ok", at: 0 }, "good", now), 3);

// Due by calendar day: graded at 9 pm for "tomorrow" → due from midnight.
const tomorrow = dueAt(1, now);
assert.equal(new Date(tomorrow).getHours(), 0);
assert.equal(daysUntil(tomorrow, now), 1);
assert.equal(daysUntil(now - DAY, now), 0);
assert.equal(reviewState({ state: "review", at: now, due: tomorrow, interval: 1, last: "missed" }, now), "learning");
assert.equal(reviewState({ state: "review", at: now, due: tomorrow, interval: 1, last: "missed" }, tomorrow + 60_000), "due");
assert.equal(reviewState({ state: "ok", at: now, due: dueAt(30, now), interval: 30, last: "good" }, now), "mastered");
assert.equal(reviewState({ state: "review", at: now, due: dueAt(30, now), interval: 30, last: "hard" }, now), "learning");
assert.equal(reviewState({ state: "review", at: 0 }, now), "due"); // legacy "needs review"
assert.equal(reviewState({ state: "ok", at: 0 }, now), "learning"); // legacy "mastered" without a schedule
// Grading again the same day builds on the entry before today's grade.
const before = graded(7, 7);
const today: ReviewEntry = { state: "ok", at: now - 3600_000, interval: 14, last: "good", due: dueAt(14, now), prev: before };
assert.equal(gradeBase(today, now), before);
assert.equal(nextInterval(gradeBase(today, now), "hard", now), 4);
assert.equal(gradeBase(before, now), before);
console.log("review schedule ok");
