#!/usr/bin/env -S node --experimental-strip-types
/** Self-check for the backup / hand-off validator (src/lib/backupFormat.ts). */
import assert from "node:assert/strict";
import { parseBackup } from "../src/lib/backupFormat.ts";

const APPS = ["rahiquna", "rahiqna", "tilawa"];
const good = { app: "rahiquna", version: 1, exportedAt: "2026-12-18T00:00:00Z", data: { "rahiquna-library": { state: {} } } };
assert.deepEqual(parseBackup(good, APPS), good);
assert.ok(parseBackup({ ...good, app: "tilawa", exportedAt: undefined }, APPS), "first brand, no date");
assert.ok(parseBackup({ ...good, app: "rahiqna" }, APPS), "previous spelling");
for (const bad of [null, "x", [], { ...good, app: "other" }, { ...good, version: "1" }, { ...good, data: [] }, { ...good, data: null }, { ...good, exportedAt: 5 }])
  assert.throws(() => parseBackup(bad, APPS), `rejects ${JSON.stringify(bad)}`);
console.log("backup format ok");
