import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { useTranslation } from "react-i18next";
import { RowsSkeleton } from "@/features/quran/IndexRows";
import { useChapters, useQuranSearch } from "@/lib/api/quran";
import { normalizeArabic } from "@/lib/arabic-normalize";
import { useNumber } from "@/lib/format";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";

const VARIANTS: Record<string, string> = { "ٱ": "ا", "أ": "ا", "إ": "ا", "آ": "ا", "ة": "ه", "ى": "ي" };

/** Wrap the matched part of a harakat-free ayah in accent, matching on normalised letters (same length). */
function Highlight({ text, q }: { text: string; q: string }) {
  const fold = (s: string) => [...s].map((c) => VARIANTS[c] ?? c).join("");
  const needle = fold(normalizeArabic(q));
  const hay = fold(text);
  const i = needle ? hay.indexOf(needle) : -1;
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-[var(--r-sm)] bg-mark text-text">{text.slice(i, i + needle.length)}</mark>
      {text.slice(i + needle.length)}
    </>
  );
}

/** Every ayah containing the query (harakat-free match), for /search and the Quran index. */
export function TextSearchResults({ q }: { q: string }) {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const res = useQuranSearch(q);
  const [shown, setShown] = useState(20);
  const { data: chapters } = useChapters();
  if (q.trim().length < 2) return <p className="py-6 text-text-2">{t("quran.typeToSearch")}</p>;
  if (res.isPending) return <RowsSkeleton count={4} />;
  if (res.isError)
    return (
      <LoadErrorOrOffline onRetry={() => res.refetch()} />
    );
  return (
    <div>
      <p className="py-3 text-[14px] text-text-2" aria-live="polite">
        {t("quran.resultsCount", { count: res.data.count, n: n(res.data.count) })}
      </p>
      <ul className="space-y-3">
        {res.data.matches.slice(0, shown).map((m, i) => {
          const ch = chapters?.[m.surah - 1];
          return (
            <li key={`${m.surah}:${m.ayah}`}>
              <Link to={`/surah/${m.surah}/${m.ayah}`} className="card press block p-4 md:p-5 hover:border-border-strong" data-first-new={i === shown - 20 && i > 0 ? "" : undefined}>
                <p className="text-[14px] font-medium text-accent">
                  <bdi>
                    {ch ? (lang === "ar" ? ch.name_arabic : ch.name_simple) : m.surah} · {n(m.surah)}:{n(m.ayah)}
                  </bdi>
                </p>
                <p className="quran-text mt-1 text-[22px] leading-[2] text-text" lang="ar" dir="rtl">
                  <Highlight text={m.text} q={q} />
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
      {res.data.matches.length > shown && (
        <div className="mt-4 flex justify-center">
          <Button
            variant="secondary"
            onClick={() => {
              setShown((s) => s + 20);
              // Keep focus on the first new result.
              requestAnimationFrame(() => document.querySelector<HTMLElement>("[data-first-new]")?.focus());
            }}
          >
            {t("search.showMore")}
          </Button>
        </div>
      )}
    </div>
  );
}
