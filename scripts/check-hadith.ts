#!/usr/bin/env -S node --experimental-strip-types
/**
 * Self-check for the hadith text helpers (isnad / matn split, the Prophet's quoted words, grade tones),
 * on the bundled 40-hadith books plus edge cases. Exits 1 on any failure.
 *
 *   npm run check:hadith
 */
import { readFileSync } from "node:fs";
import { cleanText, gradeTone, hadithLead, splitIsnad, splitQuotes } from "../src/features/hadith/parse.ts";

let failed = 0;
const check = (ok: boolean, what: string) => {
  if (!ok) {
    failed++;
    console.log(`FAIL ${what}`);
  }
};

// 1. Nothing is ever lost: isnad + matn and the joined quote parts give the text back, for every hadith.
for (const book of ["nawawi", "qudsi", "dehlawi"]) {
  const list = JSON.parse(readFileSync(new URL(`../public/data/hadith/40/${book}.json`, import.meta.url), "utf8")) as { n: number; text: string }[];
  let split = 0;
  for (const h of list) {
    const { isnad, matn } = splitIsnad(h.text);
    check(isnad + matn === h.text, `${book} ${h.n}: isnad + matn must equal the text`);
    check(splitQuotes(matn).map((p) => p.text).join("") === matn, `${book} ${h.n}: quote parts must join back to the matn`);
    if (isnad) split++;
    // The line in the list is the end of the text, word for word, and long enough to say something.
    const text = cleanText(h.text);
    const lead = hadithLead(text);
    check(text.trim().endsWith(lead) && lead.length >= 12, `${book} ${h.n}: the list's line must be the text itself`);
  }
  console.log(`${book}: ${list.length} hadiths, ${split} with a detected isnad`);
}

// 2. Nawawi 1: chain up to "سمعت رسول الله", then the Prophet's words in quotes.
const n1 = JSON.parse(readFileSync(new URL("../public/data/hadith/40/nawawi.json", import.meta.url), "utf8"))[0].text as string;
const s1 = splitIsnad(n1);
check(s1.isnad.includes("عُمَرَ بْنِ الْخَطَّابِ") && s1.matn.startsWith("سَمِعْتُ رَسُولَ"), "nawawi 1: isnad ends before سمعت رسول الله");
check(splitQuotes(s1.matn).some((p) => p.quote && p.text.includes("إنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ")), "nawawi 1: the quoted words are found");

check(hadithLead(n1).startsWith("إنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ"), "nawawi 1: the list shows the Prophet's words");

// 3. Safe fallbacks.
check(splitIsnad("إنما الأعمال بالنيات").isnad === "", "no marker → all matn");
check(splitIsnad("قال رسول الله صلى الله عليه وسلم: الدين النصيحة").isnad === "", "marker at the start → all matn");
const longChain = `${"حدثنا فلان عن فلان ".repeat(20)}قال رسول الله: نعم`;
check(splitIsnad(longChain).isnad === "", "a 'chain' that is most of the text → unsure → all matn");
const cut = (text: string) => splitIsnad(text).matn.split(" ").slice(0, 2).join(" ");
const chain = "حدثنا عبدان، قال أخبرنا عبد الله، عن ابن عباس، قال ";
const rest = "الله صلى الله عليه وسلم أجود الناس وكان أجود ما يكون في رمضان";
check(cut(`${chain}كَانَ رَسُولُ ${rest}`) === "كَانَ رَسُولُ", "a marker inside كان → the whole word goes with the text");
check(cut(`${chain}لَعَنَ النَّبِيُّ صلى الله عليه وسلم آكل الربا وموكله وكاتبه`) === "لَعَنَ النَّبِيُّ", "a marker inside لعن");
check(splitIsnad(`${chain}كنا نتوضأ في زمان رسول ${rest}`).isnad === "", "a marker inside زمان begins nothing → all matn");
check(splitIsnad(`${chain}جاء رجل إلى النبي صلى الله عليه وسلم يسأله فقال رسول ${rest}`).isnad === "", "the story has begun already → all matn");
check(cut(`حدثنا قتيبة، عن عائشة، زوج النبي صلى الله عليه وسلم أن رسول ${rest}`) === "أن رسول", "the wife of the Prophet is part of the chain");
check(splitQuotes('قال: "الدين النصيحة" ثم قال: "لمن').every((p) => !p.quote), "unpaired straight quotes → no quote");
check(splitQuotes("قال «الدين النصيحة لله ولرسوله»").filter((p) => p.quote).length === 1, "guillemets are a quote");
check(splitQuotes('سمى "الحج" كذلك').every((p) => !p.quote), "a one-word quote is a term, not speech");

// 4. Grade tones.
const tones: [string, string][] = [
  ["Sahih", "sahih"],
  ["Sahih Isnaad", "sahih"],
  ["Isnaad Sahih", "sahih"],
  ["Hasan Sahih", "hasan"],
  ["Hasan", "hasan"],
  ["Da'if", "weak"],
  ["Daif Isnaad", "weak"],
  ["Shadh", "weak"],
  ["Very Daif", "fabricated"],
  ["Mawdu", "fabricated"],
  ["Munkar", "fabricated"],
  ["Something else", "neutral"],
];
for (const [g, want] of tones) check(gradeTone(g) === want, `gradeTone(${g}) = ${gradeTone(g)}, want ${want}`);

if (failed) {
  console.error(`\n${failed} check(s) failed.`);
  process.exit(1);
}
console.log("All hadith checks pass.");
