#!/usr/bin/env -S node --experimental-strip-types
/**
 * Builds public/data/quarters.json: the ayahs with which the parts of each hizb begin, by their own number in Hafs and in
 * Warsh. It holds no text. The value is an eighth of a hizb, counted from 0 through all 60 (see quarters.ts).
 *
 *   node --experimental-strip-types scripts/build-quarters.ts
 */
import { writeFileSync } from "node:fs";
import { quarters } from "./quarters.ts";

writeFileSync(new URL("../public/data/quarters.json", import.meta.url), JSON.stringify(quarters()));
