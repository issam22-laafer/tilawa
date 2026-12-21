/** Pure text helpers for hadith display (no imports, so scripts/check-hadith.ts can test them in Node). */

export type GradeTone = "sahih" | "hasan" | "weak" | "fabricated" | "neutral";

/**
 * Colour family of a grade, from its leading term: sahih → green, hasan → teal, da'if → amber,
 * mawdu' / munkar / very weak → red, anything else (unknown wording) → neutral.
 */
export function gradeTone(grade: string): GradeTone {
  const g = grade.toLowerCase().replace(/[^a-z' ]/g, " ");
  if (/^\s*(mawdu|munkar|very da'?if)/.test(g)) return "fabricated";
  if (/^\s*sahih|isnaad sahih|mauquf sahih|maqtu sahih/.test(g)) return "sahih";
  if (/^\s*hasan|isnaad hasan/.test(g)) return "hasan";
  if (/da'?if|shadh/.test(g)) return "weak";
  return "neutral";
}

// Tolerant of harakat between letters, so "قال رسول الله" matches "قَالَ رَسُولُ اللَّهِ".
const HARAKA = "[\\u064B-\\u0652\\u0670\\u0640]*";
const fuzzy = (s: string) =>
  [...s]
    .map((c) => (c === " " ? "\\s+" : c === "ا" ? `[اأإآٱ]${HARAKA}` : c === "ه" ? `[هة]${HARAKA}` : `${c}${HARAKA}`))
    .join("");
const MARKERS = new RegExp(["قال رسول الله", "عن النبي", "ان رسول الله", "ان النبي", "عن رسول الله", "سمعت رسول الله", "قال النبي"].map(fuzzy).join("|"));

/**
 * Split at the first marker of the Prophet's words so the chain can be shown muted. Nothing is removed:
 * isnad + matn === text. No marker (or one at the very start) → the whole text is the matn.
 */
export function splitIsnad(text: string): { isnad: string; matn: string } {
  const m = MARKERS.exec(text);
  // Unsure parse (no marker, one at the very start, or a "chain" that is most of the text) → all matn.
  if (!m || m.index < 12 || m.index > text.length * 0.8) return { isnad: "", matn: text };
  return { isnad: text.slice(0, m.index), matn: text.slice(m.index) };
}

/** A hadith's search-result description: its first quoted words when the text marks them, else its opening; cut at a word. */
export function hadithSnippet(text: string, max = 155): string {
  const quote = splitQuotes(text).find((p) => p.quote)?.text.replace(/^[«“"]\s*|\s*[»”"][.،؛:]?$/g, "");
  const s = (quote ?? text).replace(/\s+/g, " ").trim();
  return s.length <= max ? s : `${s.slice(0, s.lastIndexOf(" ", max))}…`;
}

/**
 * The Prophet's words: split the matn into plain runs and quoted runs («…», “…” or paired "…").
 * Nothing is removed (joining the parts gives the matn back). Unpaired quotes → no quote at all.
 */
export function splitQuotes(matn: string): { text: string; quote: boolean }[] {
  const straight = (matn.match(/"/g) ?? []).length;
  // Closing punctuation stays with its quote, so it never starts the next line.
  const re = straight % 2 === 0 ? /(?:«[^«»]+»|“[^“”]+”|"[^"]+")[.،؛:]?/g : /(?:«[^«»]+»|“[^“”]+”)[.،؛:]?/g;
  const out: { text: string; quote: boolean }[] = [];
  let last = 0;
  for (const m of matn.matchAll(re)) {
    // A "quote" of a word or two is usually a name or term, not speech.
    if (m[0].trim().split(/\s+/).length < 3) continue;
    if (m.index > last) out.push({ text: matn.slice(last, m.index), quote: false });
    out.push({ text: m[0], quote: true });
    last = m.index + m[0].length;
  }
  if (last < matn.length) out.push({ text: matn.slice(last), quote: false });
  return out;
}
