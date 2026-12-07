import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { EXTRAS, SECTIONS } from "@/components/layout/nav";
import { SectionHeader } from "@/components/ui/Page";
import { Quote } from "lucide-react";
import { useHadithOfTheDay } from "@/features/hadith/daily";
import { bookName } from "@/features/hadith/meta";
import { useLibrary } from "@/features/library/store";
import { useChapters } from "@/lib/api/quran";
import { useNumber } from "@/lib/format";

const TILE_KEYS = ["memo", "listen", "tasbih", "qibla", "khatma", "library"];
const TILES = TILE_KEYS.map((k) => [...SECTIONS, ...EXTRAS].find((x) => x.key === k)!);

/** Home's quick tiles: soft squares in each destination's tint, icon on top, name below. */
export function QuickTiles() {
  const { t } = useTranslation();
  return (
    <nav className="mt-3 md:mt-4" aria-label={t("home.quick")}>
      <ul className="grid grid-cols-3 gap-3 md:grid-cols-5 md:gap-4">
        {TILES.map((x) => (
          <li key={x.key} data-section={"section" in x ? x.section : x.key} className={x.key === "khatma" ? "md:hidden" : undefined}>
            <Link
              to={x.to}
              className="tint-tile press flex h-full min-h-[96px] flex-col justify-between gap-3 p-3.5 sm:min-h-[112px] sm:p-4"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-[14px] bg-accent text-bg">
                <x.icon size={20} strokeWidth={1.75} aria-hidden="true" />
              </span>
              <span className="line-clamp-2 text-[14px] font-semibold leading-tight sm:text-[15px]">{t("short" in x ? x.short : x.label)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Hadith of the day as a lapis tile (the full card lives on /hadith). */
export function DailyHadith() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const { h, book, isError } = useHadithOfTheDay();
  if (isError) return null;
  return (
    <section aria-labelledby="daily-hadith-h" data-section="hadith">
      <SectionHeader id="daily-hadith-h" title={t("hadith.ofTheDay")} more={{ to: "/hadith", label: t("nav.hadith") }} />
      {h && book ? (
        <Link to={`/hadith/${h.book}/${h.number}`} className="hero-surface press mt-4 flex flex-col rounded-[28px] p-5 sm:p-6">
          <Quote size={28} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
          <p className="mt-3 line-clamp-5 font-naskh text-[18px] leading-[1.95]" lang="ar" dir="rtl">
            {h.text}
          </p>
          <p className="mt-4 text-[13px] font-medium">
            {bookName(book, lang)} · {t("hadith.numberN", { n: n(h.number) })}
          </p>
        </Link>
      ) : (
        <div className="mt-4 space-y-3 card p-5" aria-hidden="true">
          <div className="skeleton h-5 w-full" />
          <div className="skeleton h-5 w-2/3" />
        </div>
      )}
    </section>
  );
}

const POPULAR = [18, 36, 67, 55, 56, 2, 1, 112];

/** Recently read surahs (or often-read ones before any reading), then a link to the full index. */
export function SurahRow() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const history = useLibrary((s) => s.history);
  const { data: chapters } = useChapters();
  const recent = history.length > 0;
  const items = recent ? history.slice(0, 8).map((h) => ({ id: h.surah, to: `/surah/${h.surah}/${h.ayah}`, ayah: h.ayah })) : POPULAR.map((id) => ({ id, to: `/surah/${id}`, ayah: 0 }));
  return (
    <section aria-labelledby="surahs-h">
      <SectionHeader id="surahs-h" title={recent ? t("home.recent") : t("home.popular")} more={{ to: "/quran", label: t("home.allSurahs") }} />
      <ul className="tile-list mt-4 grid grid-cols-2">
        {items.map((it) => {
          const ch = chapters?.[it.id - 1];
          return (
            <li key={it.id}>
              <Link to={it.to} className="group list-row list-row-link !gap-3 !px-3">
                <span className="list-num">{n(it.id)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-display text-[19px] font-bold leading-snug group-hover:text-accent">{ch ? (lang === "ar" ? ch.name_arabic : ch.name_simple) : n(it.id)}</span>
                  <span className="block truncate text-[12px] text-muted">
                    {it.ayah ? t("quran.ayahN", { n: n(it.ayah) }) : ch ? t("index.ayahs", { count: ch.verses_count, n: n(ch.verses_count) }) : " "}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
