/**
 * Puts the tajweed colours of quran.com's marked text (<tajweed class=rule>…</tajweed>) on the reader's own text. Theirs
 * is written for another font (a hamza form where the mushaf has a small alef, a sukun over a silent letter…), so only
 * the place of each rule is taken from it: every letter shown is the bundled mushaf's.
 */
const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const isMark = (c: string) => /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/.test(c);
/** The same sign, written differently: one group each. */
const GROUP = new Map(["\u0670\u0672", "\u06DF\u06E0\u0652", "\u0649\u066E\u064A\u0626", "\u064B\u064E", "\u064C\u064F", "\u064D\u0650", "\u0627\u0623\u0625"].flatMap((s, g) => [...s].map((c) => [c, g] as const)));
interface Sign {
  char: string;
  group: number;
  mark: boolean;
}
const sign = (char: string): Sign => ({ char, group: GROUP.get(char) ?? -1, mark: isMark(char) });
const cost = (a: Sign, b: Sign) => (a.char === b.char ? 0 : a.group >= 0 && a.group === b.group ? 1 : a.mark && b.mark ? 5 : 14);
/** Leaving a sign out. */
const skip = (a: Sign) => (a.mark ? 3 : 8);
/** The two texts never drift further apart than this. */
const BAND = 14;

/** The letters of the marked text, each with its rule. */
function marked(raw: string) {
  const letters: string[] = [];
  const rules: (string | null)[] = [];
  let rule: string | null = null;
  for (const part of raw.replace(/<span class=end>[^<]*<\/span>/g, "").split(/(<[^>]*>)/)) {
    const open = part.match(/^<tajweed class=([a-z_]+)>$/);
    if (open) rule = open[1];
    else if (part === "</tajweed>") rule = null;
    else if (!part.startsWith("<"))
      for (const c of part) {
        if (/[\s\u200C]/.test(c)) continue;
        letters.push(c);
        rules.push(rule);
      }
  }
  return { letters, rules };
}

/** The rule of each letter of `text`, by the best match of the two spellings. */
function rulesFor(text: string[], { letters, rules }: { letters: string[]; rules: (string | null)[] }): (string | null)[] {
  const own = text.map(sign);
  const other = letters.map(sign);
  const [n, m] = [own.length, other.length];
  const row = m + 1;
  const band = BAND + Math.abs(n - m);
  const best = new Uint16Array((n + 1) * row).fill(60000);
  best[0] = 0;
  for (let i = 0; i <= n; i++)
    for (let j = Math.max(0, i - band); j <= Math.min(m, i + band); j++) {
      let b = best[i * row + j];
      if (i && j) b = Math.min(b, best[(i - 1) * row + j - 1] + cost(own[i - 1], other[j - 1]));
      if (i) b = Math.min(b, best[(i - 1) * row + j] + skip(own[i - 1]));
      if (j) b = Math.min(b, best[i * row + j - 1] + skip(other[j - 1]));
      best[i * row + j] = b;
    }
  const out = new Array<string | null>(n).fill(null);
  const alone: number[] = [];
  for (let i = n, j = m; i > 0; ) {
    const b = best[i * row + j];
    if (j > 0 && b === best[(i - 1) * row + j - 1] + cost(own[i - 1], other[j - 1])) out[--i] = rules[--j];
    else if (j > 0 && b === best[i * row + j - 1] + skip(other[j - 1])) j--;
    else alone.push(--i);
  }
  // A sign the other text has not: as the letter it is on.
  for (const i of alone.reverse()) if (i && isMark(text[i]) && !/[۞۩]/.test(text[i])) out[i] = out[i - 1];
  // A tanween and its silent alef are one sound: quran.com writes the tanween after the alef, ours before it.
  for (let i = 0; i < n - 1; i++) if (/[\u064B-\u064D]/.test(text[i]) && !out[i] && /[\u0627\u0649]/.test(text[i + 1])) out[i] = out[i + 1];
  return out;
}

/** The words of an ayah as HTML, each rule in a span of its class: <span data-w=position>…</span>, one space apart. */
export function colour(words: string[], raw: string): string {
  const rules = rulesFor([...words.join("").replace(/\s/g, "")], marked(raw));
  let at = 0;
  return words
    .map((word, w) => {
      const runs: { rule: string | null; text: string }[] = [];
      for (const c of word) {
        const rule = c === " " ? null : rules[at++];
        const last = runs[runs.length - 1];
        if (last && last.rule === rule) last.text += c;
        else runs.push({ rule, text: c });
      }
      return `<span data-w="${w + 1}">${runs.map((r) => (r.rule ? `<span class="tj tj-${r.rule}">${escape(r.text)}</span>` : escape(r.text))).join("")}</span>`;
    })
    .join(" ");
}
