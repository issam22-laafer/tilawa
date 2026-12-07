#!/usr/bin/env -S node --experimental-strip-types
/** Self-check for the memorization review schedule (src/features/library/review.ts). */
import assert from "node:assert/strict";
import { nextInterval } from "../src/features/library/review.ts";

assert.equal(nextInterval(undefined, "missed"), 1);
assert.equal(nextInterval(undefined, "hard"), 3);
assert.equal(nextInterval(undefined, "good"), 7);
// Doubling only after a previous "Got it".
assert.equal(nextInterval({ state: "ok", at: 0, interval: 7, last: "good" }, "good"), 14);
assert.equal(nextInterval({ state: "review", at: 0, interval: 3, last: "hard" }, "good"), 7);
assert.equal(nextInterval({ state: "ok", at: 0, interval: 300, last: "good" }, "good"), 365);
assert.equal(nextInterval({ state: "ok", at: 0, interval: 14, last: "good" }, "missed"), 1);
console.log("review schedule ok");
