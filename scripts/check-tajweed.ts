/** The tajweed colours (tajweedText.ts): words whose rule is easily missed, then every ayah: each madd sign, noon and tanween has its rule. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { colour, rulesOf } from "../src/features/quran/reader/tajweedText.ts";
import { splitWords } from "../src/lib/quran-words.ts";

const surah = (n: number) => JSON.parse(readFileSync(new URL(`../public/data/quran/${String(n).padStart(3, "0")}.json`, import.meta.url), "utf8")).verses as { n: number; u: string; w?: string[] }[];
/** The words as the King Fahd Complex writes them, for the pages of the mushaf. */
const hafs = (n: number) => JSON.parse(readFileSync(new URL(`../public/data/quran-hafs/${String(n).padStart(3, "0")}.json`, import.meta.url), "utf8")) as string[][];
const all = Array.from({ length: 114 }, (_, i) => surah(i + 1).map((v, k) => ({ key: `${i + 1}:${v.n}`, words: v.w ?? splitWords(v.u), q: hafs(i + 1)[k] }))).flat();
const at = new Map(all.map((v) => [v.key, v]));
/** The rules of a word, each once, in order. */
const kinds = (key: string, word: number) => {
  const part = colour(at.get(key)!.words).split(/(?=<span data-w=)/)[word - 1];
  return [...part.matchAll(/tj tj-([a-z_]+)/g)].map((m) => m[1]).filter((r, i, l) => r !== l[i - 1]).join(" ");
};

for (const [key, word, want, why] of [
  ["2:4", 3, "madda_permissible", "bima unzila: the hamza is in the next word"],
  ["2:6", 4, "madda_obligatory", "sawa'un: in the same word"],
  ["2:21", 1, "madda_permissible", "ya ayyuha: ya is a word of its own"],
  ["2:31", 12, "madda_permissible madda_obligatory", "ha'ula'i: both"],
  ["69:19", 7, "madda_obligatory", "ha'umu: one word"],
  ["1:7", 9, "ham_wasl laam_shamsiyah madda_necessary madda_permissible", "ad-dallin"],
  ["6:143", 10, "madda_necessary laam_shamsiyah", "a-adh-dhakarayn"],
  ["10:59", 14, "madda_necessary", "allahu, asked"],
  ["10:91", 1, "madda_necessary madda_normal", "al-ana, asked"],
  ["36:1", 1, "madda_necessary", "ya sin: only the sin is long"],
  ["19:1", 1, "madda_necessary", "kaf ha ya ayn sad"],
  ["106:1", 2, "madda_permissible", "quraysh: the soft ya, at a stop"],
  ["5:27", 4, "ham_wasl qalaqah", "ibnay adam: no madd in Hafs"],
  ["2:20", 24, "ikhafa", "shay'in: the tanween, not the ya"],
  ["3:155", 6, "ham_wasl", "iltaqa: this lam is read"],
  ["2:83", 17, "laam_shamsiyah ghunnah", "lin-nas"],
  ["6:39", 4, "ghunnah", "summun wa: the doubled meem keeps its ghunnah"],
  ["2:18", 1, "ghunnah", "summum bukm: the same"],
  ["36:75", 6, "ikhafa idgham_ghunnah", "jundun muhdarun"],
  ["21:88", 7, "ikhafa", "nunji: the small noon"],
  ["11:42", 14, "ham_wasl idgham_ghunnah", "irkab ma'ana"],
  ["5:61", 5, "idgham_letters", "qad dakhalu"],
  ["75:27", 2, "", "man, a short stop, raq: read clearly"],
  ["68:1", 1, "madda_necessary", "nun: read clearly in Hafs"],
  ["2:3", 5, "ham_wasl laam_shamsiyah madda_normal", "as-salah: the waw is read as an alef"],
  ["2:61", 8, "idgham_ghunnah ikhafa", "ta'amin wahidin: this waw is read, and the tanween goes into it"],
  ["1:1", 2, "ham_wasl", "the Name"],
  ["20:92", 7, "slnt", "dallu, at a stop"],
] as const) assert.equal(kinds(key, word), want, `${key} word ${word}, ${why}: «${at.get(key)!.words[word - 1]}»`);

const count: Record<string, number> = {};
for (const { key, words, q } of all) {
  const rules = rulesOf(words);
  const signs = [...words.join("").replace(/\s/g, "")];
  assert.equal(rules.length, signs.length, key);
  signs.forEach((c, i) => {
    // The sign of the long madd: always one of the three, but at the end of an ayah, where one stops.
    if (c === "\u0653" && !/^(madda_(necessary|obligatory|permissible)|idgham_|ghunnah)/.test(rules[i] ?? "")) assert.ok(/^[\u0627\u06DF]*$/.test(signs.slice(i + 1).join("")), `${key}: a madd without its rule`);
    // The small meem is always an iqlab, unless the ayah ends there ("summum": the doubled meem keeps its ghunnah).
    if (/[\u06E2\u06ED]/.test(c) && i < signs.length - 2) assert.ok(rules[i] === "iqlab" || (rules[i] === "ghunnah" && signs[i - 1] === "\u0651") || (rules[i] === "ghunnah" && signs[i - 2] === "\u0651"), `${key}: a small meem`);
    if (rules[i] && rules[i] !== rules[i - 1]) count[rules[i]!] = (count[rules[i]!] ?? 0) + 1;
  });
  const plain = (html: string) => html.replace(/<[^>]*>/g, "");
  assert.equal(plain(colour(words)), words.join(" "), `${key}: the text is not touched`);
  // The same, letter by letter, as the King Fahd Complex writes the words.
  assert.equal(plain(colour(words, q)), q.join(" "), `${key}: the text is not touched`);
  // It has no line for a dagger alef, whose natural madd gives way to the rule of the letter it is on.
  const each = (html: string) => html.split(/(?=<span data-w=)/).map((w) => [...w.matchAll(/tj tj-([a-z_]+)/g)].map((m) => m[1]).filter((r) => r !== "madda_normal").filter((r, i, l) => r !== l[i - 1]).join(" "));
  const [theirs, ours] = [each(colour(words, q)), each(colour(words))];
  // A long madd on the letter that a noon goes into ("ḥayatun ya uli"): the madd is shown, the noon shows the other.
  theirs.forEach((r, i) => assert.ok(r === ours[i] || r === ours[i].replace(/(ikhafa|idgham_ghunnah|iqlab) (?=madda_)/, ""), `${key}, word ${i + 1}: ${ours[i]}, but ${r} in the Complex's writing`));
}
console.log(`✓ tajweed: ${all.length} ayahs, ${Object.values(count).reduce((a, b) => a + b)} coloured places`);
