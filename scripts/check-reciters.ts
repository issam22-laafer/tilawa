#!/usr/bin/env -S node --experimental-strip-types
/** Self-check for choosing a recording (src/features/player/choose.ts). */
import assert from "node:assert/strict";
import { adjacentSurah, compareMoshaf, hasSurah, isHafs, preferredMoshaf } from "../src/features/player/choose.ts";

const base = { name_ar: "", name_en: "", rewaya_ar: "حفص عن عاصم", rewaya_en: "Hafs A'n Assem", style: "murattal" as const };
const curated = { ...base, id: "qdc-7", engine: "segments" as const, qdcId: 7 };
const partial = { ...base, id: "mp3q-1-1", engine: "surah" as const, server: "https://x/", surahs: [1, 2, 3, 36, 67, 114] };

assert.ok(hasSurah(curated, 50), "curated reciters have every surah");
assert.ok(hasSurah(partial, 36) && !hasSurah(partial, 4), "a library recording has only its own list");

assert.equal(adjacentSurah(partial, 3, 1), 36, "next skips surahs the reciter did not record");
assert.equal(adjacentSurah(partial, 36, -1), 3, "previous skips them too");
assert.equal(adjacentSurah(partial, 114, 1), null, "nothing after the last");
assert.equal(adjacentSurah(partial, 1, -1), null, "nothing before the first");
assert.equal(adjacentSurah(curated, 113, 1), 114);
assert.equal(adjacentSurah(curated, 114, 1), null);

assert.ok(isHafs(base));
assert.ok(isHafs({ rewaya_ar: "", rewaya_en: "Hafs" }));
assert.ok(!isHafs({ rewaya_ar: "ورش عن نافع", rewaya_en: "Warsh A'n Nafi'" }));

const all = Array.from({ length: 114 }, (_, i) => i + 1);
const warshFull = { ...base, id: "w", rewaya_ar: "ورش عن نافع", rewaya_en: "Warsh", surahs: all };
const hafsPartial = { ...base, id: "hp", surahs: [1, 2] };
const hafsFull = { ...base, id: "hf", surahs: all };
const hafsMujawwadFull = { ...base, id: "hm", style: "mujawwad" as const, surahs: all };

assert.ok(compareMoshaf({ ...hafsPartial, surahs: all.slice(0, 60) }, warshFull) < 0, "Hafs before another riwayah, even partial");
assert.ok(compareMoshaf(warshFull, hafsPartial) < 0, "but not two surahs of it before a complete recording");
assert.ok(compareMoshaf(hafsFull, hafsPartial) < 0, "complete before partial");
assert.ok(compareMoshaf(hafsFull, hafsMujawwadFull) < 0, "murattal before mujawwad");
assert.equal(compareMoshaf(hafsFull, { ...hafsFull, id: "copy" }), 0);

const list = [warshFull, hafsPartial, hafsMujawwadFull, hafsFull];
assert.equal(preferredMoshaf(list), 3, "no history: the complete Hafs murattal");
assert.equal(preferredMoshaf(list, [null, "w"]), 0, "the recording already in use wins");
assert.equal(preferredMoshaf(list, ["nope", "hp", "w"]), 1, "first known id in priority order");
assert.equal(preferredMoshaf([]), 0);

console.log("reciter choice ok");
