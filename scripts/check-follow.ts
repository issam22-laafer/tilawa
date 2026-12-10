#!/usr/bin/env -S node --experimental-strip-types
/** Self-check for ayah following (src/features/player/follow.ts). */
import assert from "node:assert/strict";
import { ayahIndexAt, followsAyah } from "../src/features/player/follow.ts";

// Ayah 1: 500–4000, a pause, ayah 2: 4300–9000, ayah 3: 9000–12000.
const t = [
  { timestamp_from: 500, timestamp_to: 4000 },
  { timestamp_from: 4300, timestamp_to: 9000 },
  { timestamp_from: 9000, timestamp_to: 12000 },
];
assert.equal(ayahIndexAt(t, 0), 0, "before the first ayah: the first");
assert.equal(ayahIndexAt(t, 2000), 0);
assert.equal(ayahIndexAt(t, 4100), 0, "in the pause after ayah 1: still ayah 1, not the last ayah");
assert.equal(ayahIndexAt(t, 4300), 1);
assert.equal(ayahIndexAt(t, 9000), 2, "a boundary belongs to the ayah that starts there");
assert.equal(ayahIndexAt(t, 99999), 2, "after the end: the last ayah");
assert.equal(ayahIndexAt([], 100), 0);
assert.ok(followsAyah({ engine: "segments" }) && followsAyah({ engine: "ayah" }) && !followsAyah({ engine: "surah" }));
console.log("ayah following ok");
