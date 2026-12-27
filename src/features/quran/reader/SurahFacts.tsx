import { useTranslation } from "react-i18next";
import { useJuzParts } from "@/features/quran/reading";
import type { Chapter } from "@/lib/api/quran";
import { useNumber } from "@/lib/format";

/** The surah in numbers, under its text. The same list is in the page crawlers read (scripts/seo-pages.mjs). */
export function SurahFacts({ chapter, title }: { chapter: Chapter; title: string }) {
  const { t } = useTranslation();
  const { n } = useNumber();
  const juzs = useJuzParts();
  const range = (a: number, b: number) => (a === b ? n(a) : `${n(a)}–${n(b)}`);
  const inside = (juzs.data ?? []).flatMap((parts, i) => (parts.some((p) => p.surah === chapter.id) ? [i + 1] : []));
  const facts: [string, string][] = [
    [t("reader.factType"), t(`index.${chapter.revelation_place}`)],
    [t("reader.factAyahs"), n(chapter.verses_count)],
    [t("reader.factOrder"), n(chapter.id)],
    [t("reader.factRevealed"), n(chapter.revelation_order)],
    [t("reader.factPages"), range(...chapter.pages)],
  ];
  if (inside.length) facts.push([t("reader.factJuz"), range(inside[0], inside[inside.length - 1])]);
  return (
    <section className="mt-14" aria-labelledby="surah-facts">
      <h2 id="surah-facts" className="font-display text-[22px] font-bold text-text">
        {t("reader.facts", { name: title })}
      </h2>
      <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-border py-4 sm:grid-cols-3">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-[13px] text-text-2">{label}</dt>
            <dd className="mt-0.5 text-[16px] font-medium tabular-nums text-text">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
