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
const MARKERS = new RegExp(["قال رسول الله", "عن النبي", "ان رسول الله", "ان النبي", "عن رسول الله", "سمعت رسول الله", "قال النبي"].map(fuzzy).join("|"), "g");

const bare = (s: string) => s.replace(/[\u064B-\u0652\u0670\u0640]/g, "");
/** The words a marker may begin with, as whole words: "كان رسول الله" holds "ان رسول الله", and so does "زمان رسول الله", which begins nothing. */
const OPENING = /^(?:[وف]?(?:قال|عن|[اأإ]ن|كان|سمعت|لعن|لاعن)|أكان|أ?ل?سمعت|[لب]أن|أعن|فكأن)$/;
/** What is only in the hadith itself: quoted words, or a mention of the Prophet that isn't in the name of a narrator ("the wife of the Prophet"). */
const TOLD = /["«“]|(?<!(?:زوج|زوجة|اصحاب|صاحب|مولى|خادم|حب)\s+)(?:النبي|رسول الله|نبي الله)\s+صلى الله/;
const LETTERS_BEFORE = /[\u0621-\u065F\u0670\u0671]*$/;

/**
 * Split at the first marker of the Prophet's words so the chain can be shown muted. Nothing is removed:
 * isnad + matn === text, and no word is divided. No marker (or one at the very start) → the whole text is the matn.
 */
export function splitIsnad(text: string): { isnad: string; matn: string } {
  for (const m of text.matchAll(MARKERS)) {
    const at = m.index - LETTERS_BEFORE.exec(text.slice(0, m.index))![0].length;
    if (!OPENING.test(bare(/^\S+/.exec(text.slice(at))![0]))) continue;
    // Unsure parse (one at the very start, or a "chain" that is most of the text or tells of the hadith already) → all matn.
    if (at < 12 || at > text.length * 0.8 || TOLD.test(bare(text.slice(0, at)).replace(/[أإآٱ]/g, "ا"))) break;
    return { isnad: text.slice(0, at), matn: text.slice(at) };
  }
  return { isnad: "", matn: text };
}

/** The line breaks some editions carry as "<br>" are not part of the text. */
export const cleanText = (text: string) => text.replace(/\s*<br\s*\/?>\s*/gi, " ");

const any = (...words: string[]) => `(?:${words.map(fuzzy).join("|")})`;
/** The steps of an introduction, each only at the start of what is left: "from … (may Allah be pleased with him)", "I heard the Messenger of Allah ﷺ", "he said:". */
const STEPS = [
  new RegExp(`^${any("عن")}\\s[^:]{3,110}?${any("رضي الله عنهما", "رضي الله عنهم", "رضي الله عنها", "رضي الله عنه")}(?![\u0621-\u064A])`),
  new RegExp(`^(?:${any("قال", "سمعت", "عن", "ان")}\\s+)?${any("رسول الله", "النبي")}[^:]{0,12}?${any("صلى الله عليه")}\\s+و${HARAKA}\\s?${any("سلم")}`),
  new RegExp(`^(?:${any("ايضا")}[،\\s]*)?(?:${any("فيما يرويه عن ربه", "فيما يروي عن ربه", "فيما يحكي عن ربه")}[^:]{0,34}?)?${any("انه قال", "قالت", "قال", "يقول")}\\s*:`),
  new RegExp(`^${any("قال", "يقول")}\\s+${any("الله")}(?:\\s+${any("تعالى", "تبارك وتعالى", "عز وجل")})?\\s*:`),
];
/**
 * What a hadith is known by, for a line in a list: its words without "from … who said: the Messenger of Allah said:".
 * The text itself is never touched; when the introduction isn't one of these, the line starts with it.
 */
export function hadithLead(text: string): string {
  const { matn } = splitIsnad(text);
  let rest = matn;
  for (let i = 0; i < 6; i++) {
    const m = STEPS.map((re) => re.exec(rest)).find(Boolean);
    if (!m || rest.length - m[0].length < 12) break;
    rest = rest.slice(m[0].length).replace(/^[\s،:.ـ"“«]+/, "");
  }
  return rest.trim();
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
