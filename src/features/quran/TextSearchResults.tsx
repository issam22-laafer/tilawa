import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { RowsSkeleton } from "@/features/quran/IndexRows";
import { useChapters, useQuranSearch } from "@/lib/api/quran";
import { normalizeArabic } from "@/lib/arabic-normalize";
import { useNumber } from "@/lib/format";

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
      <mark className="bg-transparent text-accent">{text.slice(i, i + needle.length)}</mark>
      {text.slice(i + needle.length)}
    </>
  );
}

/** Every ayah containing the query (harakat-free match), for /search and the Quran index. */
export function TextSearchResults({ q }: { q: string }) {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const res = useQuranSearch(q);
  const { data: chapters } = useChapters();
  if (q.trim().length < 2) return <p className="py-6 text-muted">{t("quran.typeToSearch")}</p>;
  if (res.isPending) return <RowsSkeleton count={4} />;
  if (res.isError)
    return (
      <p className="py-6 text-error">
        {t("common.loadError")}{" "}
        <button type="button" className="link" onClick={() => res.refetch()}>
          {t("common.retry")}
        </button>
      </p>
    );
  return (
    <div>
      <p className="py-4 text-[13px] text-muted">{t("quran.resultsCount", { count: res.data.count, n: n(res.data.count) })}</p>
      <ul>
        {res.data.matches.slice(0, 200).map((m) => {
          const ch = chapters?.[m.surah - 1];
          return (
            <li key={`${m.surah}:${m.ayah}`}>
              <Link to={`/surah/${m.surah}/${m.ayah}`} className="group block border-b border-rule py-4">
                <p className="quran-text text-[22px] leading-[2]" lang="ar" dir="rtl">
                  <Highlight text={m.text} q={q} />
                </p>
                <p className="text-[13px] text-muted group-hover:text-accent">
                  {ch ? (lang === "ar" ? ch.name_arabic : ch.name_simple) : m.surah} · {n(m.ayah)}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
