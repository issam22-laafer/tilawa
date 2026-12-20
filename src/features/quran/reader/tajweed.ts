import { useQuery } from "@tanstack/react-query";
import { getJson } from "@/lib/api/http";
import { MARK_ONLY } from "@/lib/quran-words";

/**
 * Tajweed colours: quran.com's Uthmani text with each rule marked (<tajweed class=rule>…</tajweed>). Fetched per surah
 * when the option is on; the service worker keeps it (api.quran.com is stale-while-revalidate), so a surah read once
 * stays coloured offline.
 */
export function useTajweed(surah: number, enabled: boolean) {
  const q = useQuery({
    queryKey: ["tajweed", surah],
    enabled,
    staleTime: Infinity,
    queryFn: ({ signal }) =>
      getJson<{ verses: { verse_key: string; text_uthmani_tajweed: string }[] }>(`https://api.quran.com/api/v4/quran/verses/uthmani_tajweed?chapter_number=${surah}`, signal).then(
        (d) => Object.fromEntries(d.verses.map((v) => [v.verse_key, toSafeHtml(v.text_uthmani_tajweed)])) as Record<string, string>,
      ),
  });
  // A disabled query keeps its cached data: turning the option off must take the colours away too.
  return enabled ? q.data : undefined;
}

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

type Run = { cls: string | null; text: string };

/**
 * The API's markup to HTML we render: only the rule tags survive (as spans with a known class), the ayah-number span
 * is dropped (the reader draws its own marker), and everything else is escaped text. Each word is wrapped in
 * <span data-w=position>, numbered like quran.com's word list (pause marks join a word, as in splitWords), so word
 * taps and the recitation highlight work on coloured text too.
 */
export function toSafeHtml(raw: string) {
  const text = raw.replace(/<span class=end>[^<]*<\/span>/g, "").trim();
  // Text runs with their rule (null = plain).
  const runs: Run[] = [];
  let cls: string | null = null;
  for (const part of text.split(/(<tajweed class=[a-z_]+>|<\/tajweed>)/)) {
    const open = part.match(/^<tajweed class=([a-z_]+)>$/);
    if (open) cls = open[1];
    else if (part === "</tajweed>") cls = null;
    else if (part) runs.push({ cls, text: part.replace(/<[^>]*>/g, "") });
  }
  // Space-separated tokens, each made of runs (a rule can't span a space: it is cut there).
  const tokens: Run[][] = [[]];
  for (const r of runs)
    r.text.split(/(\s+)/).forEach((piece, i) => {
      if (i % 2) tokens.push([]);
      else if (piece) tokens[tokens.length - 1].push({ cls: r.cls, text: piece });
    });
  const words: Run[][] = [];
  let lead: Run[] = [];
  for (const tok of tokens) {
    if (!tok.length) continue;
    if (MARK_ONLY.test(tok.map((r) => r.text).join(""))) {
      if (words.length) words[words.length - 1].push({ cls: null, text: " " }, ...tok);
      else lead.push(...tok, { cls: null, text: " " });
    } else {
      words.push([...lead, ...tok]);
      lead = [];
    }
  }
  const html = (w: Run[]) => w.map((r) => (r.cls ? `<span class="tj tj-${r.cls}">${escape(r.text)}</span>` : escape(r.text))).join("");
  return words.map((w, i) => `<span data-w="${i + 1}">${html(w)}</span>`).join(" ");
}

/** toSafeHtml's output as one inner-HTML string per word (index = position - 1), for views that render word by word. */
export const tajweedWords = (html: string) =>
  `${html} `
    .split(/<\/span> (?=<span data-w="|$)/)
    .slice(0, -1)
    .map((w) => w.replace(/^<span data-w="\d+">/, ""));

/** The legend, grouped the way printed tajweed mushafs colour them. */
export const TAJWEED_LEGEND = [
  { cls: "madda_necessary", key: "maddNecessary" },
  { cls: "madda_obligatory", key: "maddObligatory" },
  { cls: "madda_permissible", key: "maddPermissible" },
  { cls: "madda_normal", key: "maddNormal" },
  { cls: "ghunnah", key: "ghunnah" },
  { cls: "ikhafa", key: "ikhfa" },
  { cls: "iqlab", key: "iqlab" },
  { cls: "idgham_wo_ghunnah", key: "idgham" },
  { cls: "qalaqah", key: "qalqalah" },
  { cls: "ham_wasl", key: "silent" },
] as const;
