import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { EXTRAS, SECTIONS } from "@/components/layout/nav";
import { SectionHeader } from "@/components/ui/Page";
import { useHadithOfTheDay } from "@/features/hadith/daily";
import { bookName } from "@/features/hadith/meta";
import { useLibrary } from "@/features/library/store";
import { useChapters } from "@/lib/api/quran";
import { useNumber } from "@/lib/format";

const TILE_KEYS = ["listen", "hadith", "tasbih", "qibla", "library"];
const TILES = TILE_KEYS.map((k) => [...SECTIONS, ...EXTRAS].find((x) => x.key === k)!);

/** Home's quick tiles: the destinations that are not in the phone tab bar. */
export function QuickTiles() {
  const { t } = useTranslation();
  return (
    <nav className="mt-6" aria-label={t("home.quick")}>
      <ul className="grid grid-cols-5 gap-2">
        {TILES.map((x) => (
          <li key={x.key}>
            <Link to={x.to} className="press flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-[12px] px-1 text-center hover:bg-ink/[.04]">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-accent/10 text-accent">
                <x.icon size={22} strokeWidth={1.75} aria-hidden="true" />
              </span>
              <span className="line-clamp-2 w-full text-[12px] font-medium leading-tight sm:text-[13px]">{t("short" in x ? x.short : x.label)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Hadith of the day, compact (the full card lives on /hadith). */
export function DailyHadith() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const { h, book, isError } = useHadithOfTheDay();
  if (isError) return null;
  return (
    <section className="mt-12" aria-labelledby="daily-hadith-h">
      <SectionHeader id="daily-hadith-h" title={t("hadith.ofTheDay")} more={{ to: "/hadith", label: t("nav.hadith") }} />
      {h && book ? (
        <Link to={`/hadith/${h.book}/${h.number}`} className="press mt-3 block rounded-[12px] border border-rule bg-surface p-4 hover:bg-ink/[.03]">
          <p className="line-clamp-4 font-naskh text-[18px] leading-[1.9]" lang="ar" dir="rtl">
            {h.text}
          </p>
          <p className="mt-2 text-[13px] text-muted">
            {bookName(book, lang)} · {t("hadith.numberN", { n: n(h.number) })}
          </p>
        </Link>
      ) : (
        <div className="mt-3 space-y-3 rounded-[12px] border border-rule p-4" aria-hidden="true">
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
    <section className="mt-12" aria-labelledby="surahs-h">
      <SectionHeader id="surahs-h" title={recent ? t("home.recent") : t("home.popular")} more={{ to: "/quran", label: t("home.allSurahs") }} />
      <ul className="-mx-[var(--page-pad)] mt-3 flex gap-3 overflow-x-auto px-[var(--page-pad)] pb-1 [scrollbar-width:none]">
        {items.map((it) => {
          const ch = chapters?.[it.id - 1];
          return (
            <li key={it.id} className="shrink-0">
              <Link to={it.to} className="press flex min-w-[124px] flex-col rounded-[12px] border border-rule bg-surface px-4 py-3 hover:bg-ink/[.03]">
                <span className="font-display text-[20px] font-bold leading-snug">{ch ? (lang === "ar" ? ch.name_arabic : ch.name_simple) : n(it.id)}</span>
                <span className="text-[13px] text-muted">
                  {it.ayah ? t("quran.ayahN", { n: n(it.ayah) }) : ch ? t("index.ayahs", { count: ch.verses_count, n: n(ch.verses_count) }) : " "}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
