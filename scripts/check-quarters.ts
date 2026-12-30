/** The parts of the hizbs (public/data/quarters.json) stand where the texts mark them, in order; and the sajdahs are all marked. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hafsAyahs, quarters, warshAyahs } from "./quarters.ts";

const data = (name: string) => JSON.parse(readFileSync(new URL(`../public/data/${name}`, import.meta.url), "utf8"));
const kept = data("quarters.json") as ReturnType<typeof quarters>;
assert.deepEqual(kept, quarters(), "built from the texts as they are now (scripts/build-quarters.ts)");
assert.deepEqual(Object.values(kept.hafs), Array.from({ length: 240 }, (_, i) => i * 2), "240 quarters in Hafs, one after the other");
assert.deepEqual(Object.values(kept.warsh), Array.from({ length: 480 }, (_, i) => i), "480 eighths in Warsh, one after the other");
for (const [riwaya, ayahs] of [["hafs", hafsAyahs()], ["warsh", warshAyahs()]] as const) {
  const at = kept[riwaya];
  let last = -1;
  for (const a of ayahs) {
    const e = at[a.key];
    if (a.marked) assert.ok(e != null, `${riwaya} ${a.key}: marked`);
    if (e == null || e < 0) continue;
    assert.ok(e > last, `${riwaya} ${a.key}: after the one before`);
    assert.equal(Math.floor(e / 8) + 1, a.hizb, `${riwaya} ${a.key}: in its hizb`);
    last = e;
  }
}
const signed = Array.from({ length: 114 }, (_, i) => (data(`quran/${String(i + 1).padStart(3, "0")}.json`).verses as { n: number; u: string; s?: number }[]).filter((v) => v.u.includes("۩") || v.s).map((v) => ({ ...v, key: `${i + 1}:${v.n}` }))).flat();
assert.equal(signed.length, 15);
for (const v of signed) assert.ok(v.u.endsWith("۩"), `${v.key}: the sign of the sajdah ends the ayah`);
const warsh = (data("warsh-10b.json").surahs as [string][][]).flat().filter(([text]) => text.includes("۩"));
assert.ok(warsh.length === 11 && warsh.every(([text]) => text.endsWith("۩")), "11 sajdahs in Warsh");
console.log(`✓ signs: 240 quarters in Hafs, ${Object.values(kept.warsh).filter((e) => e >= 0).length} eighths in Warsh (${Object.values(kept.warsh).filter((e) => e < 0).length} without their number), 15 and 11 sajdahs`);
