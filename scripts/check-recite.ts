#!/usr/bin/env -S node --experimental-strip-types
/** Self-check of tasmee' by voice (src/features/recite): the engine numbers every word as the reader does, and what its events show. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { EngineEvent } from "@tilawa/core";
import { START, finder, inOrder, markClass, marksOf, step } from "../src/features/recite/logic.ts";
import { splitWords } from "../src/lib/quran-words.ts";

const read = (p: string) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), "utf8"));
const { dict, packedAyahs } = read("node_modules/@tilawa/core/assets/ref-v6-45.json") as { dict: [string][]; packedAyahs: [number, number, number[]][] };
// Letters only: the two texts don't write every mark the same way.
const letters = (w: string) => w.replace(/[^\u0621-\u063A\u0641-\u064A\u0671]/g, "");
let surah: { id?: number; verses: { u: string }[] } = { verses: [] };
let at = 0;
for (const [s, a, words] of packedAyahs) {
  if (s !== at) surah = read(`public/data/quran/${String((at = s)).padStart(3, "0")}.json`);
  assert.deepEqual(splitWords(surah.verses[a - 1].u).map(letters), words.map((i) => letters(dict[i][0])), `${s}:${a}: the same words`);
}
assert.equal(packedAyahs.length, 6236);

const range = { surah: 67, from: 2, to: 5 };
const position = (state: string, ayah: number, word: number, s = 67) => ({ type: "position", state, observed: [{ word: { surah: s, ayah, word } }] }) as unknown as EngineEvent;
const mistake = (id: string, state: string, ayah: number, word: number, more = {}) => ({ type: "checker", id, state, errorClass: "omitted_word", timeMs: 0, confidence: 1, location: { surah: 67, ayah, word }, ...more }) as unknown as EngineEvent;
const run = (...events: EngineEvent[]) => events.reduce((p, e) => step(p, e, range), START);

assert.equal(run(position("ambiguous", 2, 1)), START, "not sure of the place yet: nothing moves");
assert.equal(run(position("locked", 9, 1)), START, "outside what was asked");
assert.equal(run(position("locked", 2, 1, 2)), START, "another surah");
const p = run(position("locked", 2, 1), position("locked", 2, 4), position("locked", 3, 1));
assert.deepEqual([p.cursor, p.ayahs, p.place], [{ ayah: 3, word: 1 }, [2, 3], "following"]);
assert.equal(step(p, position("locked", 3, 1), range), p, "the same word again changes nothing");
assert.equal(step(p, position("lost", 3, 1), range).place, "lost");
assert.deepEqual(run(mistake("a", "suspected", 2, 3)).mistakes, [], "only suspected: not shown");
assert.equal(run(mistake("a", "suspected", 2, 3, { due: true })).mistakes.length, 1, "left out and passed by: shown");
assert.equal(run(mistake("a", "suspected", 2, 3, { due: true }), mistake("a", "confirmed", 2, 3)).mistakes.length, 1, "once");
assert.deepEqual(run(mistake("a", "suspected", 2, 3, { due: true }), mistake("a", "resolved", 2, 3)).mistakes, [], "the reader went back and said it");
assert.deepEqual(run(mistake("a", "confirmed", 8, 1)).mistakes, [], "past the end");
assert.deepEqual(inOrder(run(mistake("a", "confirmed", 3, 2), mistake("b", "confirmed", 2, 5), mistake("c", "confirmed", 3, 2)).mistakes).map((m) => m.id), ["b", "a"], "in order, one per word");
// A skipped passage is marked up to where the reader took up again, not to an ayah the place only slipped through.
const skip = run(position("locked", 2, 1), position("locked", 3, 1), position("locked", 5, 1), position("locked", 5, 2), { ...mistake("s", "confirmed", 3, 2), errorClass: "skipped_passage" } as unknown as EngineEvent).mistakes;
assert.deepEqual([2, 3, 4, 5].map((a) => marksOf(skip, a)), ["", "2+", "1+", ""]);
assert.deepEqual([1, 2, 9].map(markClass("2+")), ["", "recite-mistake", "recite-mistake"]);
assert.deepEqual([1, 3, 7].map(markClass("3,7?")), ["", "recite-mistake", "recite-doubt"]);
assert.deepEqual([3, 4].map(markClass("3?,3")), ["recite-mistake", ""], "the sure one wins");
assert.equal(markClass("")(1), "", "no marks");

// Heard differently but not for certain: "check this word", once it has stood for two seconds.
const later = (timeMs: number) => ({ ...position("locked", 3, 1), timeMs }) as EngineEvent;
const doubt = (state: string, more = {}) => mistake("d", state, 2, 3, { timeMs: 1000, ...more });
assert.deepEqual(run(doubt("suspected"), later(2000)).mistakes, [], "too early");
assert.deepEqual(run(doubt("suspected"), later(3000)).mistakes.map((m) => m.sure), [false]);
assert.deepEqual(run(doubt("suspected"), doubt("resolved"), later(9000)).mistakes, [], "corrected in time");
assert.deepEqual(run(doubt("suspected", { confidence: 0.8 }), later(9000), doubt("uncertain", { confidence: 0.8 })).mistakes, [], "too vague");
assert.deepEqual(run(doubt("suspected"), later(3000), doubt("confirmed")).mistakes.map((m) => m.sure), [true], "then certain");
assert.deepEqual(run(doubt("suspected", { due: true }), doubt("uncertain")).mistakes.map((m) => m.sure), [false], "no longer certain");
assert.deepEqual(run(doubt("suspected", { due: true, confidence: 0.8 }), doubt("uncertain", { confidence: 0.8 })).mistakes.map((m) => m.sure), [false], "shown once: still to check");
assert.deepEqual(run(mistake("w", "uncertain", 2, 3, { errorClass: "wrong_word", expected: "شaيءiن", observed: "شaيءi" })).mistakes, [], "stopping on a word");

// How a word was pronounced: a note, never a sure mistake, and only once settled.
const sound = (state: string, errorClass: string) => mistake("p", state, 2, 3, { errorClass });
assert.deepEqual(run(sound("suspected", "ghunna"), later(9000), sound("uncertain", "ghunna")).mistakes, []);
assert.deepEqual(run(sound("confirmed", "consonant_sad_sin")).mistakes, [{ id: "p", ayah: 2, word: 3, kind: "sound", sure: false, sound: "letter", letters: "ص س" }]);
assert.deepEqual(inOrder(run(sound("confirmed", "ghunna"), mistake("a", "confirmed", 2, 3)).mistakes).map((m) => m.id), ["a"], "a forgotten word comes first");
// It began at the 4th ayah, not at the 2nd as first thought.
assert.deepEqual(run(position("locked", 2, 1), { ...position("locked", 4, 2), withdrawn: [{ surah: 67, ayah: 2, word: 1 }] } as unknown as EngineEvent).ayahs, [4]);

// Finding the place: nothing from the basmala, and back to the ayah it began with.
const heard = (state: string, timeMs: number, ...at: [number, number, number][]) => ({ type: "position", state, timeMs, observed: at.map(([surah, ayah, word]) => ({ word: { surah, ayah, word } })) }) as unknown as EngineEvent;
const find = (words: number, ...events: EngineEvent[]) => events.reduce<unknown>((found, e, _i, _all, look = (events as { look?: ReturnType<typeof finder> }).look ??= finder(words)) => found ?? look(e), null);
assert.equal(find(1, heard("locked", 1000, [1, 1, 1]), heard("locked", 2000, [1, 1, 4])), null, "a basmala opens nothing");
assert.deepEqual(find(1, heard("locked", 1000, [1, 1, 1]), heard("ambiguous", 5000, [57, 1, 1], [61, 1, 1]), heard("locked", 9000, [61, 2, 1])), { surah: 61, ayah: 1, since: 5000 });
assert.deepEqual(find(1, heard("ambiguous", 1000, [1, 1, 4]), heard("ambiguous", 6000, [1, 2, 1], [6, 1, 1]), heard("locked", 9000, [1, 2, 4])), { surah: 1, ayah: 1, since: 1000 }, "al-Fatihah from its first ayah");
assert.equal(find(3, heard("locked", 1000, [2, 5, 1]), heard("locked", 2000, [2, 5, 2])), null, "not sure enough yet");

console.log(`tasmee' by voice ok: ${packedAyahs.length} ayahs, word for word`);
