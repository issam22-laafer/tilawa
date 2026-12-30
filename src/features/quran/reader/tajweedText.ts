/**
 * The tajweed rules of Hafs, read from the letters and signs of the bundled text itself: the mushaf's writing already
 * says most of them (a noon without a sukun is one that changes, U+0653 is a long madd, U+06DF a silent letter).
 * quran.com's marks were used before, but miss some rules and misplace others; scripts/check-tajweed.ts holds the cases.
 * An ayah is coloured as it is read with a stop at its end. A letter has one colour, with its signs: browsers paint a
 * sign in the colour of the letter under it, whatever span it is in.
 */
export type Rule =
  | "madda_necessary" | "madda_obligatory" | "madda_permissible" | "madda_normal"
  | "ghunnah" | "idgham_ghunnah" | "idgham_shafawi" | "ikhafa" | "ikhafa_shafawi" | "iqlab"
  | "idgham_wo_ghunnah" | "idgham_letters" | "qalaqah" | "ham_wasl" | "slnt" | "laam_shamsiyah";

/** A line (U+0640) is the letter of the dagger alef or hamza that stands on it. */
const LETTER = /[\u0621-\u063A\u0640-\u064A\u0671\u06E5\u06E6]/;
const PAUSE = /[\u06D6-\u06DB\u06DE\u06E9]/;
const VOWEL = /[\u064B-\u0650]/;
const TANWEEN = /[\u064B-\u064D]/;
const HAMZA = /[\u0621\u0623-\u0626\u0654\u0655]/;
const SHADDA = "\u0651";
const SUKUN = "\u0652";
const MADD = "\u0653";
const DAGGER = "\u0670";
/** Written, not read. */
const SILENT = "\u06DF";

/** A letter and the signs on it. */
interface Unit {
  c: string;
  signs: string;
  word: number;
  rule: Rule | null;
}

/** The rule of each letter of an ayah, and of the signs on it (spaces left out), in order. */
export function rulesOf(words: string[]): (Rule | null)[] {
  const all: Unit[] = [];
  /** The letter each character belongs to; none for the pause signs. */
  const owner: (Unit | undefined)[] = [];
  words.forEach((w, word) => {
    for (const c of w) {
      if (/\s/.test(c)) continue;
      if (LETTER.test(c)) all.push({ c, signs: "", word, rule: null });
      else if (!PAUSE.test(c) && all.length) all[all.length - 1].signs += c;
      owner.push(PAUSE.test(c) ? undefined : all[all.length - 1]);
    }
  });
  const u = all.filter((x) => x.c !== "\u0640" || x.signs);
  const last = u.length - 1;
  const has = (x: Unit | undefined, sign: string | RegExp) => !!x && (typeof sign === "string" ? x.signs.includes(sign) : sign.test(x.signs));
  const bare = (x: Unit) => !has(x, VOWEL) && !has(x, SHADDA) && !has(x, SUKUN);
  /** What a letter does itself comes before what is done to it by the letter before. */
  const own = (x: Unit, rule: Rule) => void (x.rule = rule);
  const also = (x: Unit, rule: Rule) => void (x.rule ??= rule);

  u.forEach((x, i) => {
    const prev = u[i - 1] as Unit | undefined;
    const next = u[i + 1] as Unit | undefined;
    const inWord = next?.word === x.word;
    // Read at the start of an ayah, not after another word.
    if (x.c === "\u0671") return void (i && own(x, "ham_wasl"));
    if (has(x, SILENT)) return own(x, "slnt");
    // The lam of "al" before a sun letter; that of the Name is left as it is.
    if (x.c === "\u0644" && bare(x) && inWord && has(next, SHADDA)) return /\u0644\u0644[\u064E\u0651]{2}\u0647[^\u0652]/.test(words[x.word]) ? undefined : own(x, "laam_shamsiyah");

    // The next letter that is read. The silent alef after a tanween ("hudan") goes with it.
    let j = i + 1;
    const tanween = has(x, TANWEEN);
    const seat = tanween && inWord && /[\u0627\u0649]/.test(next!.c) && !next!.signs ? next : undefined;
    if (seat) j++;
    while (has(u[j], SILENT)) j++;
    const to = u[j] as Unit | undefined;
    const apart = to?.word !== x.word;

    const doubled = /[\u0646\u0645]/.test(x.c) && has(x, SHADDA);
    if (doubled) also(x, "ghunnah");
    // A noon that changes: bare, small (U+06E8, "nunji") or a tanween.
    if (to && (tanween || has(x, "\u06E8") || (x.c === "\u0646" && bare(x) && !has(x, MADD)))) {
      const rule: Rule | null =
        to.c === "\u0628" ? "iqlab"
        : apart && /[\u0644\u0631]/.test(to.c) ? "idgham_wo_ghunnah"
        : apart && /[\u064A\u0649\u0646\u0645\u0648]/.test(to.c) ? "idgham_ghunnah"
        : /[\u062A\u062B\u062C\u062F-\u0632\u0633-\u0638\u0641\u0642\u0643]/.test(to.c) ? "ikhafa"
        : null;
      if (rule) {
        if (!doubled) own(x, rule);
        if (seat) own(seat, rule);
        also(to, rule);
      }
    }
    if (x.c === "\u0645" && bare(x) && !has(x, MADD) && to && apart && /[\u0645\u0628]/.test(to.c)) {
      const rule = to.c === "\u0645" ? "idgham_shafawi" : "ikhafa_shafawi";
      own(x, rule);
      also(to, rule);
    }
    // A letter without a sign, then a doubled one: it goes into it ("qad tabayyana", "irkab ma'ana").
    if (/[\u0628\u062A-\u063A\u0641-\u0644\u0647]/.test(x.c) && !x.signs && has(to, SHADDA)) own(x, to!.c === "\u0645" ? "idgham_ghunnah" : "idgham_letters");
    if (/[\u0642\u0637\u0628\u062C\u062F]/.test(x.c) && (has(x, SUKUN) || (i === last && !has(x, "\u064B") && !has(x, MADD)))) own(x, "qalaqah");

    // The madds: a letter of its own, or the dagger alef on a line, on another letter or on the one before.
    const small = /[\u06E5\u06E6]/.test(x.c) || (x.c === "\u0640" && has(x, "\u06E7"));
    const dagger = has(x, DAGGER) && !HAMZA.test(x.signs);
    const long = !HAMZA.test(x.signs) && !has(x, VOWEL) && !has(x, SHADDA) && (small || dagger || /[\u0627\u0648\u064A\u0649]/.test(x.c));
    if (has(x, MADD) && to) {
      // "ya" and "ha" are words of their own, though written with the next: "ya ayyuha", "ha'ula'i".
      const particle = dagger && /^[\u0648\u0641\u0623]?\u064E?[\u064A\u0647]\u064E\u0640?\u0670\u0653/.test(words[x.word].replace(/^[\u06DE\s]+/, "")) && u.findIndex((z) => z.word === x.word && has(z, MADD)) === i;
      also(x, !HAMZA.test(to.c) && !HAMZA.test(to.signs) ? "madda_necessary" : !apart && !particle ? "madda_obligatory" : "madda_permissible");
    } else if (has(x, MADD) && !long) also(x, "madda_necessary"); // the last of the letters that open a surah
    // The last letter is read without its vowel: the madd before it is longer. A soft waw or ya ("quraysh") too.
    else if (i === last - 1 && !has(next, SILENT) && !has(next, "\u064B") && (dagger || (long && has(prev, /[\u064E-\u0650]/))) && !/[\u0627\u0649]/.test(next!.c)) also(x, "madda_permissible");
    else if (dagger || (small && !has(x, VOWEL) && i !== last)) also(x, "madda_normal");
  });
  return owner.map((x) => x?.rule ?? null);
}

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** The words of an ayah as HTML, each rule in a span of its class: <span data-w=position>…</span>, one space apart. */
export function colour(words: string[]): string {
  const rules = rulesOf(words);
  let at = 0;
  return words
    .map((word, w) => {
      const runs: { rule: string | null; text: string }[] = [];
      for (const c of word) {
        const rule = /\s/.test(c) ? null : rules[at++];
        const last = runs[runs.length - 1];
        if (last && last.rule === rule) last.text += c;
        else runs.push({ rule, text: c });
      }
      return `<span data-w="${w + 1}">${runs.map((r) => (r.rule ? `<span class="tj tj-${r.rule}">${escape(r.text)}</span>` : escape(r.text))).join("")}</span>`;
    })
    .join(" ");
}
