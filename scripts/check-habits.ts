#!/usr/bin/env -S node --experimental-strip-types
/** Self-check for the habit tracker's rules (src/features/habits/logic.ts). */
import assert from "node:assert/strict";
import { EVERY_DAY, PRESETS, best, habitsOn, monthCells, dueReminders, edited, habitsIcs, rate, remindKey, shiftDay, stats, streak, weekday, nafilaDone, praysDhuhr, rawatibFull, rawatibOn, rawatibStreak, stepNafila, withNafila, withRawatib, type Habit } from "../src/features/habits/logic.ts";

const daily: Habit = { id: "a", name: "x", days: EVERY_DAY, time: "20:00", created: "2026-01-01" };
const twice: Habit = { id: "b", name: "y", days: [1, 4], time: null, created: "2026-01-01" };

assert.equal(weekday("2026-12-28"), 1, "a Monday");
assert.equal(shiftDay("2026-03-01", -1), "2026-02-28");
assert.equal(shiftDay("2026-12-31", 1), "2027-01-01");

// Streaks: today only adds, never breaks; days that are not its own are skipped.
const log = { "2026-12-28": ["a", "b"], "2026-12-27": ["a"], "2026-12-26": ["a"], "2026-12-24": ["a", "b"], "2026-12-21": ["b"] };
assert.equal(streak(daily, log, "2026-12-28"), 3);
assert.equal(streak(daily, { ...log, "2026-12-28": [] }, "2026-12-28"), 2, "today is not over");
assert.equal(streak(daily, log, "2026-12-30"), 0, "yesterday was missed");
assert.equal(streak(twice, log, "2026-12-28"), 3, "Monday, Thursday, Monday");
assert.equal(streak(twice, log, "2026-12-30"), 3, "a Wednesday changes nothing");
assert.equal(streak({ ...daily, days: [] }, log, "2026-12-28"), 0, "no days: no endless loop");

// Other weekdays from today on: the past stays as it was lived.
const monday = "2026-12-28";
const onlyMondays = edited(daily, { ...daily, days: [1] }, monday);
assert.deepEqual(onlyMondays.earlier, [{ until: "2026-12-27", days: EVERY_DAY }]);
assert.equal(streak(onlyMondays, log, monday), 3, "28, 27, 26: the 25th was missed when it was daily");
assert.deepEqual(edited(onlyMondays, { ...daily, days: [1, 2] }, monday).earlier, onlyMondays.earlier, "twice in one day");
assert.equal(edited(daily, { ...daily, name: "z" }, monday).earlier, undefined, "another name changes no day");
assert.equal(edited({ ...daily, created: monday }, { ...daily, days: [1] }, monday).earlier, undefined, "added today");
assert.equal(edited(onlyMondays, { ...daily, days: [1], name: "z" }, "2027-01-04").earlier?.length, 1, "kept by a later change");

assert.equal(best(daily, { ...log, "2026-12-28": [], "2026-12-25": [] }, "2026-12-30"), 2, "the longest run stays");
assert.equal(best(twice, log, "2026-12-30"), 3);
assert.equal(best(daily, {}, "2026-12-30"), 0);
assert.deepEqual(habitsOn([twice, daily], {}, "2026-12-28").map((h) => h.id), ["a", "b"], "without a time comes last");
assert.deepEqual(habitsOn([{ ...daily, created: "2026-12-28" }], {}, "2026-12-27"), [], "not before it was added");
assert.equal(habitsOn([{ ...daily, created: "2026-12-28" }], log, "2026-12-27").length, 1, "unless ticked since");
const dec = monthCells("2026-12-15");
assert.ok(dec.length === 32 && dec[0] === null && dec[1] === "2026-12-01" && dec.at(-1) === "2026-12-31", "December 2026 begins on a Tuesday");

assert.equal(rate({ ...daily, created: "2026-12-25" }, log, "2026-12-28"), null, "first week");
assert.deepEqual(rate({ ...daily, created: "2026-12-21" }, log, "2026-12-28"), { percent: 50, days: 8 });
assert.equal(rate(twice, { "2026-12-28": ["b"] }, "2026-12-28")?.percent, 11, "1 of the 9 Mondays and Thursdays");

// Statistics: 28 (a Monday), 27 and 26 done by the daily one, 25 missed; today's rest is not missed yet.
const week = stats([{ ...daily, created: "2026-12-25" }, { ...twice, created: "2026-12-25" }], { ...log, "2026-12-28": ["a"], "2026-12-24": [] }, "2026-12-28", 7, 1);
assert.deepEqual(week.all, { done: 3, due: 4 });
assert.equal(week.full, 2, "the 26th and 27th");
assert.deepEqual([week.columns.length, week.columns[0].from, week.columns[6]], [7, "2026-12-22", { from: "2026-12-28", to: "2026-12-28", done: 1, due: 2 }]);
assert.deepEqual([week.byHabit.get("a"), week.byHabit.get("b"), week.byWeekday[5]], [{ done: 3, due: 4 }, { done: 0, due: 0 }, { done: 0, due: 1 }]);
const quarter = stats([daily, twice], log, "2026-12-28", 91, 7);
assert.ok(quarter.columns.length === 13 && quarter.columns[12].from === "2026-12-22" && quarter.columns[12].to === "2026-12-28" && quarter.columns[0].from === "2026-09-29");
assert.equal(quarter.columns.reduce((n, c) => n + c.due, 0), quarter.all.due, "weeks add up to the whole");

// Reminders: at the time, late after a sleep, not when done, not twice, not on other days.
const at = (h: number, m: number, d = 28) => new Date(2026, 11, d, h, m);
assert.deepEqual(dueReminders([daily], {}, [], at(19, 59)), []);
assert.deepEqual(dueReminders([daily], {}, [], at(20, 1)), [{ habit: daily, late: false }]);
assert.deepEqual(dueReminders([daily], {}, [], at(23, 0)), [{ habit: daily, late: true }]);
assert.deepEqual(dueReminders([daily], log, [], at(20, 0)), [], "already done");
assert.deepEqual(dueReminders([daily], {}, [remindKey(daily, "2026-12-28")], at(20, 0)), []);
assert.equal(dueReminders([{ ...twice, time: "08:00" }], {}, [], at(8, 0, 29)).length, 0, "a Tuesday");

// The calendar file: repeats on its days, starting on one of them.
const ics = habitsIcs([daily, twice, { ...twice, id: "c", time: "05:30" }], { name: (h) => `${h.name}, z`, calendar: "c", brand: "R", domain: "d", now: at(12, 0, 29) });
assert.equal(ics.match(/BEGIN:VEVENT/g)!.length, 2, "only those with a time");
assert.equal(ics.match(/BEGIN:VALARM/g)!.length, 2);
assert.ok(ics.includes("DTSTART:20261229T200000\r\n") && ics.includes("RRULE:FREQ=DAILY"));
assert.ok(ics.includes("DTSTART:20261231T053000\r\n") && ics.includes("BYDAY=MO,TH"), "from the next Thursday");
assert.ok(ics.includes("SUMMARY:x\\, z"), "commas escaped");

for (const p of PRESETS) assert.ok(p.days.length && (!p.time || /^\d\d:\d\d$/.test(p.time)), p.key);
console.log("habits ok");

// The sunnah prayers: twelve rak'ahs a day; on a Friday four after Jumu'ah, or those of Dhuhr. 2026-12-25 is a Friday.
assert.deepEqual(rawatibOn({}, "2026-12-28", false), { keys: ["fajr", "dhuhrBefore", "dhuhrAfter", "maghrib", "isha"], done: 0, due: 12 });
assert.deepEqual(rawatibOn({ "2026-12-25": { jumua: 4, duha: 2 } }, "2026-12-25", false), { keys: ["fajr", "jumua", "maghrib", "isha"], done: 4, due: 10 });
assert.equal(rawatibOn({}, "2026-12-25", true).due, 12, "a Friday without Jumu'ah");
assert.equal(praysDhuhr({ "2026-12-25": { jumua: 4 } }, "2026-12-25", true), false, "what was ticked that day tells");
const prayed = ["2026-12-24", "2026-12-25", "2026-12-26"].reduce((l, d) => withRawatib(l, d, true, false), {});
assert.ok(rawatibFull(prayed, "2026-12-25", true), "a past Friday stays full after the choice changes");
assert.equal(rawatibStreak(prayed, "2026-12-27", false), 3, "today is not over");
assert.equal(rawatibStreak(prayed, "2026-12-28", false), 0);
assert.deepEqual(withRawatib(withNafila(prayed, "2026-12-24", "witr", 3), "2026-12-24", false, false)["2026-12-24"], { witr: 3 }, "the others stay");
assert.deepEqual(withNafila({ "2026-12-28": { duha: 2 } }, "2026-12-28", "duha", 0), {}, "no empty days");
assert.ok(nafilaDone({ x: { witr: 1 } }, "x", "night", false) && !nafilaDone({}, "x", "duha", false));
assert.deepEqual([stepNafila("witr", 0, 1), stepNafila("witr", 1, 1), stepNafila("witr", 1, -1), stepNafila("witr", 11, 1), stepNafila("duha", 2, -1), stepNafila("night", 0, 1)], [1, 3, 0, 11, 0, 2]);
