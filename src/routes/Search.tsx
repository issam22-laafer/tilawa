import { useEffect, useState } from "react";
import { Link, useLocation, useNavigationType, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Clock, X } from "lucide-react";
import { SearchField } from "@/components/ui/SearchField";
import { PageHeader } from "@/components/ui/Page";
import { Button } from "@/components/ui/Button";
import { TextSearchResults } from "@/features/quran/TextSearchResults";
import { HadithSearchResults } from "@/features/hadith/HadithSearch";
import { textQueryOf, useSearchItems } from "@/features/search/useSearchItems";
import { useDebounced } from "@/lib/useDebounced";
import { useNumber } from "@/lib/format";

const RECENT_KEY = "rahiquna-search-recent";
const readRecent = (): string[] => {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    return Array.isArray(kept) ? kept : [];
  } catch {
    return [];
  }
};
const SUGGESTIONS = ["الرحمة", "صبر", "2:255", "Al-Kahf", "البقرة 255", "الكهف"];

/** /search?q= — references, surah names and words in the Quran text; the query lives in ?q=. */
export default function Search() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const urlQ = params.get("q") ?? "";
  // Come from the hadith page (?in=hadith): its results are first, and it stays so while typing.
  const hadithFirst = params.get("in") === "hadith";
  // Written by this page as one types: not to be read back into the field, which may be further on by then.
  const typed = { state: { typed: true } };
  const query = (words: string) => ({ ...(hadithFirst ? { in: "hadith" } : {}), ...(words ? { q: words } : {}) }) as Record<string, string>;
  const { s: digitsOf } = useNumber();
  // Text shared from another app (manifest share_target) may come as the title only, or carry a link: keep the words.
  useEffect(() => {
    if (!params.has("title") && !params.has("url") && !/https?:\/\//.test(urlQ)) return;
    const words = (params.get("q") || params.get("title") || "").replace(/https?:\/\/\S+/g, "").replace(/\s+/g, " ").trim();
    setParams(query(words), { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [q, setQ] = useState(urlQ);
  const [recent, setRecent] = useState(readRecent);
  const dq = useDebounced(q, 250);
  const textQ = textQueryOf(dq);
  const items = useSearchItems(dq, "").filter((it) => it.group !== "text" && (it.group !== "pages" || it.id.startsWith("m-")));
  const top = items.filter((it) => it.group === "ayah" || (it.id.startsWith("m-") && !/^[\d٠-٩]+$/.test(dq.trim())));
  const rest = items.filter((it) => !top.includes(it)).slice(0, 6);

  // Typing → ?q= (replace); Back/links → the field.
  useEffect(() => {
    if (dq !== urlQ) setParams(query(dq), { replace: true, ...typed });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dq]);
  const { key, state } = useLocation();
  const came = useNavigationType();
  useEffect(() => {
    if (came === "POP" || !(state as { typed?: boolean } | null)?.typed) setQ(urlQ);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  // Remember finished searches (up to 8).
  useEffect(() => {
    if (!dq.trim() || dq.trim().length < 2) return;
    const timer = setTimeout(() => {
      const words = dq.trim().slice(0, 80);
      // The same search typed further takes the place of its beginning.
      const next = [words, ...readRecent().filter((x) => !words.startsWith(x))].slice(0, 8);
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      setRecent(next);
    }, 1500);
    return () => clearTimeout(timer);
  }, [dq]);
  const saveRecent = (list: string[]) => {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
    setRecent(list);
  };

  return (
    <section className="page mx-auto max-w-[var(--w-reading)]">
      <title>{`${t("search.title")}${dq ? ` · ${dq}` : ""} · ${t("site.name")}`}</title>
      <meta name="robots" content="noindex" />
      <PageHeader title={t("search.title")} />
      <form
        className="sticky-bar py-3"
        onSubmit={(e) => {
          e.preventDefault();
          // Enter pushes a history entry (typing only replaces it).
          if (q.trim()) setParams(query(q.trim()));
        }}
      >
        {/* Focus only for a fresh search, so returning with Back doesn't pop the keyboard. */}
        <SearchField value={q} onValueChange={setQ} label={t("search.title")} placeholder={t("home.searchPlaceholder")} onRecite={() => {}} autoFocus={!urlQ} />
      </form>

      {!dq && (
        <div className="mt-4">
          {recent.length > 0 && (
            <section aria-labelledby="recent-h">
              <div className="flex items-center justify-between">
                <h2 id="recent-h" className="text-[13px] font-medium text-text-3">
                  {t("search.recent")}
                </h2>
                <Button variant="ghost" size="sm" onClick={() => saveRecent([])}>
                  {t("search.clearAll")}
                </Button>
              </div>
              <ul className="border-y border-border">
                {recent.map((r) => (
                  <li key={r} className="flex items-center border-b border-border last:border-b-0">
                    <button type="button" onClick={() => setQ(r)} className="flex min-h-12 flex-1 items-center gap-3 px-4 text-start hover:bg-surface-2" dir="auto">
                      <Clock size={18} strokeWidth={1.5} className="shrink-0 text-text-3" aria-hidden="true" />
                      {r}
                    </button>
                    <button type="button" aria-label={t("common.remove")} onClick={() => saveRecent(recent.filter((x) => x !== r))} className="inline-flex h-11 w-11 items-center justify-center text-text-3 hover:text-text">
                      <X size={18} strokeWidth={1.5} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <h2 className="mt-6 mb-2 text-[13px] font-medium text-text-3">{t("search.suggestions")}</h2>
          <div className="flex flex-wrap gap-2">
            {[...SUGGESTIONS, t("search.suggestWord")].map((s) => (
              <button key={s} type="button" onClick={() => setQ(s)} className="press h-9 rounded-full border border-border bg-surface px-3.5 text-[14px] text-text hover:bg-surface-2 pointer-coarse:h-11" dir="auto">
                {digitsOf(s)}
              </button>
            ))}
          </div>
        </div>
      )}

      {dq && hadithFirst && <HadithSearchResults q={dq} />}

      {dq && (
        <div className="mt-4 space-y-4">
          {top.map((it) => (
            <Link key={it.id} to={it.to} className="press flex min-h-14 items-center border-y border-border px-1 font-medium text-accent hover:bg-surface/70">
              {it.title}
            </Link>
          ))}
          {rest.length > 0 && (
            <ul className="border-y border-border">
              {rest.map((it) => (
                <li key={it.id} className="border-b border-border last:border-b-0">
                  <Link to={it.to} className="press flex min-h-14 items-center justify-between gap-3 px-4 hover:bg-surface-2">
                    <span className={it.group === "surahs" ? "font-quran text-[20px] leading-[1.7] text-text" : "text-text"} lang={it.group === "surahs" ? "ar" : undefined}>
                      {it.title}
                    </span>
                    {it.meta && <span className="shrink-0 text-[13px] text-text-3">{digitsOf(String(it.meta))}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {items.length === 0 && !textQ && (
            <div className="py-8 text-center">
              <p className="text-text">{t("search.noResults", { q: dq })}</p>
              <ul className="mt-3 space-y-1 text-[14px] text-text-2">
                <li>{t("search.tip1")}</li>
                <li>{t("search.tip2")}</li>
              </ul>
            </div>
          )}
        </div>
      )}

      {textQ && (
        <section className="mt-8" aria-labelledby="search-text-h">
          <h2 id="search-text-h" className="text-[13px] font-medium text-text-3">
            {t("palette.text")}
          </h2>
          <TextSearchResults q={textQ} />
        </section>
      )}
      {dq && !hadithFirst && <HadithSearchResults q={dq} />}
    </section>
  );
}
