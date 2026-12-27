import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { useTranslation } from "react-i18next";
import { RowsSkeleton } from "@/features/quran/IndexRows";
import { useAyahNumbers, useReadingAyah } from "@/features/quran/reading";
import { useChapters, useQuranSearch } from "@/lib/api/quran";
import { matchedLetters, matchedWords, splitWords } from "@/lib/quran-match";
import { useNumber } from "@/lib/format";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";

/** The ayah as the reader reads it (its harakat, font and riwayah), the words searched for marked. */
function AyahText({ at, plain, q }: { at: string; plain: string; q: string }) {
  const { data } = useReadingAyah(at);
  const words = splitWords(data?.text ?? plain);
  const hit = matchedWords(plain, words, q) ?? matchedLetters(words, q);
  return (
    <p className="quran-text mt-1 text-[22px] leading-[2] text-text" style={{ fontFamily: data?.family }} lang="ar" dir="rtl">
      {hit ? (
        <>
          {words.slice(0, hit[0]).join(" ")} <mark className="rounded-[var(--r-sm)] bg-mark text-text">{words.slice(hit[0], hit[1] + 1).join(" ")}</mark> {words.slice(hit[1] + 1).join(" ")}
        </>
      ) : (
        words.join(" ")
      )}
    </p>
  );
}

/** Every ayah containing the query (harakat-free match), for /search and the Quran index. */
export function TextSearchResults({ q }: { q: string }) {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const numbers = useAyahNumbers();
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
      <ul className="ruled">
        {res.data.matches.slice(0, shown).map((m, i) => {
          const ch = chapters?.[m.surah - 1];
          return (
            <li key={`${m.surah}:${m.ayah}`}>
              <Link to={`/surah/${m.surah}/${m.ayah}`} className="press block px-1 py-4 hover:bg-surface/70" data-first-new={i === shown - 20 && i > 0 ? "" : undefined}>
                <p className="text-[14px] font-medium text-accent">
                  <bdi>
                    {ch ? (lang === "ar" ? ch.name_arabic : ch.name_simple) : n(m.surah)}: {n(numbers.at(m.surah, m.ayah))}
                  </bdi>
                </p>
                <AyahText at={`${m.surah}:${m.ayah}`} plain={m.text} q={q} />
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
