import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Bookmark, Copy, ImageIcon, Pause, Play, Quote } from "lucide-react";
import heroKeys from "@/data/hero-ayah-keys.json";
import { EXTRAS, SECTIONS } from "@/components/layout/nav";
import { SectionHeader } from "@/components/ui/Page";
import { QUICK_GRID, TileCard } from "@/components/ui/Card";
import { IconButton } from "@/components/ui/IconButton";
import { Badge, CardLabel, Skeleton } from "@/components/ui/Display";
import { toast } from "@/components/ui/Toast";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";
import { useHadithOfTheDay } from "@/features/hadith/daily";
import { bookName } from "@/features/hadith/meta";
import { splitIsnad } from "@/features/hadith/parse";
import { useLibrary } from "@/features/library/store";
import { usePlayer } from "@/features/player/store";
import { playSurah, toggle } from "@/features/player/engine";
import { useReaderUi } from "@/features/quran/reader/readerUi";
import { useSettings } from "@/features/settings/store";
import { getJson } from "@/lib/api/http";
import { cleanTranslation, QURAN_COM, useChapters, useVerse } from "@/lib/api/quran";
import { ayahNumber, useNumber } from "@/lib/format";
import { useDayPhase } from "./Today";

const TILE_KEYS = ["memo", "tasbih", "qibla", "khatma", "listen", "library"];
const TILES = TILE_KEYS.map((k) => [...SECTIONS, ...EXTRAS].find((x) => x.key === k)!);

/** Quick access: six tiles, a 40px tinted icon square over a 14px label (3×2 on phones, one row on desktop). */
export function QuickAccess({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <nav className={className} aria-label={t("home.quick")}>
      <ul className={QUICK_GRID}>
        {TILES.map((x) => (
          <TileCard key={x.key} compact to={x.to} icon={x.icon} section={"section" in x ? x.section : x.key} title={t("short" in x ? x.short : x.label)} />
        ))}
      </ul>
    </nav>
  );
}

/** Same ayah for everyone on a given calendar day; a coprime stride spreads days across the whole Quran. */
function ayahOfTheDay(d = new Date()): string {
  const day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
  return heroKeys[(day * 7919) % heroKeys.length];
}

/** Ayah of the day: the full ayah, its translation, the reference as a link, and Play, Save, Share as image, Copy. */
export function AyahOfTheDay({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const navigate = useNavigate();
  const [key] = useState(ayahOfTheDay);
  const [s, a] = key.split(":").map(Number);
  const verse = useVerse(key);
  const { data: chapters } = useChapters();
  const ch = chapters?.[s - 1];
  const surahName = ch ? (lang === "ar" ? ch.name_arabic : ch.name_simple) : "";
  const selected = useSettings((st) => st.translations);
  const trId = typeof selected[0] === "number" ? selected[0] : lang === "fr" ? 31 : lang === "en" ? 20 : null;
  const tr = useQuery({
    queryKey: ["verse-translation", key, trId],
    enabled: !!trId,
    queryFn: () => getJson<{ translations: { text: string }[] }>(`${QURAN_COM}/translations/${trId}/by_ayah/${key}`).then((d) => cleanTranslation(d.translations[0]?.text ?? "")),
    staleTime: Infinity,
  });
  const saved = useLibrary((st) => st.bookmarks.some((b) => b.key === key));
  const toggleBookmark = useLibrary((st) => st.toggleBookmark);
  const playing = usePlayer((p) => p.status === "playing" && p.surah === s && p.ayah === a);
  const loaded = usePlayer((p) => p.surah === s && p.ayah === a && p.status !== "idle");

  const copy = async () => {
    if (!verse.data) return;
    await navigator.clipboard.writeText(`﴿${verse.data.text_uthmani}﴾ [${ch?.name_arabic ?? s}: ${a}]\n${location.origin}/surah/${s}/${a}`);
    toast(t("common.copied"));
  };

  return (
    <section className={`card p-5 md:p-6 ${className}`} data-section="quran" aria-labelledby="aotd-h">
      <div className="flex items-center justify-between gap-2">
        <h2 id="aotd-h">
          <CardLabel>{t("hero.label")}</CardLabel>
        </h2>
        <div className="-me-2 flex">
          <IconButton label={playing ? t("hero.pause") : t("hero.listen")} aria-pressed={playing} onClick={() => (loaded ? toggle() : void playSurah(s, a))} disabled={!verse.data}>
            {playing ? <Pause size={20} strokeWidth={1.5} /> : <Play size={20} strokeWidth={1.5} />}
          </IconButton>
          <IconButton
            label={saved ? t("reader.unbookmark") : t("reader.bookmark")}
            aria-pressed={saved}
            onClick={() => {
              toggleBookmark(key);
              toast(saved ? t("reader.unbookmarked") : t("reader.bookmarked"), { action: { label: t("common.undo"), run: () => toggleBookmark(key) } });
            }}
          >
            <Bookmark size={20} strokeWidth={1.5} fill={saved ? "currentColor" : "none"} />
          </IconButton>
          <IconButton
            label={t("reader.image")}
            onClick={() => {
              useReaderUi.getState().set({ imageKey: key });
              navigate(`/surah/${s}/${a}`);
            }}
          >
            <ImageIcon size={20} strokeWidth={1.5} />
          </IconButton>
          <IconButton label={t("common.copy")} onClick={copy} disabled={!verse.data}>
            <Copy size={20} strokeWidth={1.5} />
          </IconButton>
        </div>
      </div>
      <div className="mt-3" lang="ar" dir="rtl">
        {verse.isPending && (
          <div className="space-y-4 py-2" aria-hidden="true">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-2/3" />
          </div>
        )}
        {verse.isError && <LoadErrorOrOffline onRetry={() => verse.refetch()} />}
        {verse.data && (
          <p className="quran-text text-[24px] leading-[2.1] text-text md:text-[28px]">
            {verse.data.text_uthmani} <span className="text-gold">﴿{ayahNumber(a)}﴾</span>
          </p>
        )}
      </div>
      {tr.data && (
        <p className="mt-3 max-w-[68ch] text-[16px] leading-[1.65] text-text-2" lang={lang} dir="auto">
          {tr.data}
        </p>
      )}
      <Link to={`/surah/${s}/${a}`} className="mt-3 inline-flex min-h-11 items-center text-[14px] font-medium text-accent hover:underline">
        <bdi>
          {surahName} · {n(s)}:{n(a)}
        </bdi>
      </Link>
    </section>
  );
}

/** Hadith of the day: the matn in Noto Naskh (6 lines, then "Read more"), the source and a link to the full hadith. */
export function HadithOfTheDay({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const { h, book, isError, retry } = useHadithOfTheDay();
  return (
    <section className={`card flex flex-col p-5 md:p-6 ${className}`} data-section="hadith" aria-labelledby="hotd-h">
      <h2 id="hotd-h">
        <CardLabel icon={Quote}>{t("hadith.ofTheDay")}</CardLabel>
      </h2>
      {isError ? (
        <div className="mt-3">
          <LoadErrorOrOffline onRetry={retry} offlineKey="home.availableOnline" />
        </div>
      ) : h && book ? (
        <>
          <p className="mt-3 line-clamp-6 font-naskh text-[20px] leading-[1.95] text-text" lang="ar" dir="rtl">
            {splitIsnad(h.text).matn}
          </p>
          {splitIsnad(h.text).isnad && (
            <p className="mt-2 line-clamp-1 font-naskh text-[15px] text-text-2" lang="ar" dir="rtl">
              {splitIsnad(h.text).isnad}
            </p>
          )}
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
            <span className="text-[14px] text-text-2">
              {bookName(book, lang)} · {t("hadith.numberN", { n: n(h.number) })}
            </span>
            <Link to={`/hadith/${h.book}/${h.number}`} className="inline-flex min-h-11 items-center text-[14px] font-medium text-accent hover:underline">
              {t("home.readMore")}
            </Link>
          </div>
        </>
      ) : (
        <div className="mt-3 space-y-3" aria-hidden="true">
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-2/3" />
        </div>
      )}
    </section>
  );
}

const POPULAR = [36, 55, 56, 1];

/** Recent surahs (from history), else Popular: Al-Kahf first on Fridays, Al-Mulk after Isha. */
export function SurahList() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const history = useLibrary((s) => s.history);
  const { data: chapters } = useChapters();
  const { now, isha } = useDayPhase();
  const recent = history.length > 0;
  const friday = new Date().getDay() === 5;
  const items: { id: number; to: string; ayah: number; badge?: string }[] = recent
    ? history.slice(0, 4).map((h) => ({ id: h.surah, to: `/surah/${h.surah}/${h.ayah}`, ayah: h.ayah }))
    : [
        ...(friday ? [{ id: 18, to: "/surah/18", ayah: 0, badge: t("home.friday") }] : []),
        ...(now >= isha ? [{ id: 67, to: "/surah/67", ayah: 0, badge: t("home.beforeSleep") }] : []),
        ...[...(friday ? [] : [18]), ...(now >= isha ? [] : [67]), ...POPULAR].map((id) => ({ id, to: `/surah/${id}`, ayah: 0 })),
      ];
  return (
    <section aria-labelledby="surahs-h" data-section="quran">
      <SectionHeader id="surahs-h" title={recent ? t("home.recent") : t("home.popular")} more={{ to: "/quran", label: t("home.allSurahs") }} />
      <ul className="tile-list mt-3 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {items.map((it) => {
          const ch = chapters?.[it.id - 1];
          return (
            <li key={it.id}>
              <Link to={it.to} className="group list-row list-row-link">
                <span className="list-num">{n(it.id)}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="list-title truncate">{ch ? (lang === "ar" ? ch.name_arabic : ch.name_simple) : n(it.id)}</span>
                    {it.badge && <Badge>{it.badge}</Badge>}
                  </span>
                  <span className="block truncate text-[14px] text-text-2">
                    {it.ayah ? t("quran.ayahN", { n: n(it.ayah) }) : ch ? t("index.ayahs", { count: ch.verses_count, n: n(ch.verses_count) }) : " "}
                  </span>
                </span>
                {lang !== "ar" && ch && (
                  <span className="shrink-0 font-surah text-[22px] leading-none text-text" lang="ar" dir="rtl">
                    {ch.name_arabic}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
