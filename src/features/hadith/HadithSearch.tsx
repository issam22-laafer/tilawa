import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { getJson } from "@/lib/api/http";
import { normalizeArabic } from "@/lib/arabic-normalize";
import { useNumber } from "@/lib/format";
import { plainText, useHadithBooks } from "./api";
import { bookName } from "./meta";

interface Entry {
  book: string;
  number: number;
  /** Normalized, for matching. */
  norm: string;
  /** As written, for the snippet. */
  text: string;
}

const FORTIES = ["nawawi", "qudsi", "dehlawi"];

/**
 * Hadith search that works offline: the three forty-hadith books in full and the curated pool
 * of 365 hadiths from every book (the hadith-of-the-day pool), both small files on our own origin.
 */
function useHadithIndex(enabled: boolean) {
  return useQuery({
    queryKey: ["hadith-search-index"],
    enabled,
    staleTime: Infinity,
    gcTime: Infinity,
    queryFn: async ({ signal }) => {
      const [pool, ...forties] = await Promise.all([
        getJson<{ book: string; number: number; text: string }[]>("/data/hadith/daily-pool.json", signal),
        ...FORTIES.map((b) => getJson<{ n: number; text: string }[]>(`/data/hadith/40/${b}.json`, signal)),
      ]);
      const seen = new Set<string>();
      const out: Entry[] = [];
      const add = (book: string, number: number, raw: string) => {
        if (seen.has(`${book}:${number}`)) return;
        seen.add(`${book}:${number}`);
        const text = plainText(raw);
        out.push({ book, number, norm: normalizeArabic(text), text });
      };
      for (const h of pool) add(h.book, h.number, h.text);
      forties.forEach((list, i) => list.forEach((h) => add(FORTIES[i], h.n, h.text)));
      return out;
    },
  });
}

/** A window of the text around the first match, cut on word boundaries. */
function snippet(text: string, norm: string, q: string) {
  const at = norm.indexOf(q);
  const words = text.split(/\s+/);
  // Map the match position on the normalized text to a word index (both split on whitespace the same way).
  const wi = at < 0 ? 0 : norm.slice(0, at).split(/\s+/).length - 1;
  const from = Math.max(0, wi - 8);
  return `${from > 0 ? "… " : ""}${words.slice(from, from + 26).join(" ")}${from + 26 < words.length ? " …" : ""}`;
}

export function HadithSearchResults({ q }: { q: string }) {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const nq = normalizeArabic(q);
  const arabic = /[؀-ۿ]/.test(q) && nq.length >= 2;
  const index = useHadithIndex(arabic);
  const books = useHadithBooks().data;
  const hits = useMemo(() => {
    if (!arabic || !index.data) return [];
    const terms = nq.split(" ").filter(Boolean);
    return index.data.filter((e) => terms.every((w) => e.norm.includes(w))).slice(0, 30);
  }, [arabic, index.data, nq]);

  if (!arabic) return null;
  const title = (key: string) => {
    const b = books?.find((x) => x.key === key);
    return b ? bookName(b, lang) : key;
  };
  return (
    <section className="mt-8" aria-labelledby="search-hadith-h" data-section="hadith">
      <h2 id="search-hadith-h" className="text-[13px] font-medium text-text-3">
        {t("search.hadith")} {hits.length > 0 && <span>({n(hits.length)})</span>}
      </h2>
      {index.isPending && <p className="mt-2 text-[14px] text-text-2">{t("search.hadithLoading")}</p>}
      {index.data && hits.length === 0 && <p className="mt-2 text-[14px] text-text-2">{t("search.hadithNone")}</p>}
      {hits.length > 0 && (
        <ul className="mt-2 border-y border-border">
          {hits.map((h) => (
            <li key={`${h.book}:${h.number}`} className="border-b border-border last:border-b-0">
              <Link to={`/hadith/${h.book}/${h.number}`} className="press block px-4 py-3 hover:bg-surface-2">
                <span className="block text-[13px] font-medium text-accent">
                  {title(h.book)} {n(h.number)}
                </span>
                <span className="mt-1 line-clamp-3 block font-naskh text-[16px] leading-[1.9] text-text" lang="ar" dir="rtl">
                  {snippet(h.text, h.norm, nq.split(" ")[0])}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-[12px] text-text-3">{t("search.hadithScope")}</p>
    </section>
  );
}
