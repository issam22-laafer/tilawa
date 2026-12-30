import { useToday } from "@/lib/useToday";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import * as Tabs from "@radix-ui/react-tabs";
import { BookOpenText, Copy, Pause, Play, Share2 } from "lucide-react";
import heroKeys from "@/data/hero-ayah-keys.json";
import { Button } from "@/components/ui/Button";
import { SearchField } from "@/components/ui/SearchField";
import { SortMenu } from "@/components/ui/Filters";
import { TAB, TAB_LIST } from "@/components/ui/tabStyle";
import { toast } from "@/components/ui/Toast";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";
import { useLibrary } from "@/features/library/store";
import { usePlayer } from "@/features/player/store";
import { playSurah, toggle } from "@/features/player/engine";
import { JuzRows, RowsSkeleton, SurahRows } from "@/features/quran/IndexRows";
import { SavedList, SavedEmpty, sortSaved } from "@/features/quran/SavedRows";
import { useJuzParts, useReadingAyah } from "@/features/quran/reading";
import { useChapters } from "@/lib/api/quran";
import { ayahNumber, useNumber } from "@/lib/format";
import { useIsMobile } from "@/lib/useIsMobile";

/** Same ayah for everyone on a given calendar day; a coprime stride spreads days across the whole Quran. */
function ayahOfTheDay(d = new Date()): string {
  const day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
  return heroKeys[(day * 7919) % heroKeys.length];
}

/**
 * The hero (the original preview): centred; a small accent label, the ayah in Amiri Quran 44px (32px on phones)
 * with an accent ﴿n﴾ marker, the surah name in muted then ghost-button actions, and the underline search.
 */
export function HeroAyah() {
  const { t } = useTranslation();
  const { lang } = useNumber();
  const navigate = useNavigate();
  useToday();
  const key = ayahOfTheDay();
  const [s, a] = key.split(":").map(Number);
  const verse = useReadingAyah(key);
  const { data: chapters } = useChapters();
  const ch = chapters?.[s - 1];
  const playing = usePlayer((p) => p.status === "playing" && p.surah === s && p.ayah === a);
  const loaded = usePlayer((p) => p.surah === s && p.ayah === a && p.status !== "idle");
  const [q, setQ] = useState("");
  const ref = `﴿${verse.data?.plain ?? ""}﴾ [${ch?.name_arabic ?? s}: ${verse.data?.ayah ?? a}${verse.data?.warshAyah ? "، برواية ورش" : ""}]`;

  const copy = async () => {
    await navigator.clipboard.writeText(`${ref}\n${location.origin}/surah/${s}/${a}`);
    toast(t("common.copied"));
  };
  const share = async () => {
    const url = `${location.origin}/surah/${s}/${a}`;
    if (navigator.share) await navigator.share({ title: t("site.name"), text: ref, url }).catch(() => {});
    else {
      await navigator.clipboard.writeText(`${ref}\n${url}`);
      toast(t("common.copied"));
    }
  };

  return (
    <section className="text-center" aria-labelledby="hero-label" data-section="quran">
      <p id="hero-label" className="text-[14px] font-medium text-honey">
        {t("hero.label")}
      </p>
      <div className="mx-auto mt-2 max-w-[860px] md:mt-6" lang="ar" dir="rtl">
        {verse.isPending && (
          <div className="flex flex-col items-center gap-5 py-3" aria-hidden="true">
            <span className="skeleton block h-9 w-[90%]" />
            <span className="skeleton block h-9 w-[60%]" />
          </div>
        )}
        {verse.isError && <LoadErrorOrOffline onRetry={() => verse.refetch()} />}
        {verse.data && (
          <p className="quran-text text-[26px] leading-[2.1] text-text md:text-[44px]" style={{ fontFamily: verse.data.family }}>
            {verse.data.text} <span className="whitespace-nowrap text-accent">﴿{ayahNumber(verse.data.ayah)}﴾</span>
          </p>
        )}
      </div>
      <Link to={`/surah/${s}/${a}`} state={{ here: true }} className="link !my-0 inline-flex min-h-11 items-center !py-0 text-[15px] md:hidden">
        {ch ? (lang === "ar" ? `سورة ${ch.name_arabic}` : ch.name_simple) : " "}
      </Link>
      {/* Phones: the surah link sits above, and the four actions share one line, in any language. */}
      <div className="mt-1 grid grid-cols-4 gap-2 md:hidden">
        {(
          [
            [playing ? Pause : Play, playing ? t("hero.pause") : t("hero.listen"), () => (loaded ? toggle() : void playSurah(s, a))],
            [BookOpenText, t("hero.tafsir"), () => navigate(`/surah/${s}/${a}?tafsir=1`, { state: { here: true } })],
            [Copy, t("common.copy"), copy],
            [Share2, t("hero.share"), share],
          ] as const
        ).map(([Icon, label, run]) => (
          <button key={label} type="button" disabled={!verse.data} onClick={() => void run()} className="press flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-[var(--r-md)] bg-surface-2 px-1 text-[13px] text-text disabled:opacity-50">
            <Icon size={18} strokeWidth={1.75} className="text-accent" aria-hidden="true" />
            <span className="max-w-full truncate">{label}</span>
          </button>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-1 gap-y-2 max-md:hidden">
        <Link to={`/surah/${s}/${a}`} state={{ here: true }} className="link me-3 text-[15px]">
          {ch ? (lang === "ar" ? `سورة ${ch.name_arabic}` : ch.name_simple) : " "}
        </Link>
        <Button variant="ghost" size="sm" icon={playing ? <Pause /> : <Play />} disabled={!verse.data} onClick={() => (loaded ? toggle() : void playSurah(s, a))}>
          {playing ? t("hero.pause") : t("hero.listen")}
        </Button>
        <Button variant="ghost" size="sm" icon={<BookOpenText />} onClick={() => navigate(`/surah/${s}/${a}?tafsir=1`, { state: { here: true } })}>
          {t("hero.tafsir")}
        </Button>
        <Button variant="ghost" size="sm" icon={<Copy />} disabled={!verse.data} onClick={copy}>
          {t("common.copy")}
        </Button>
        <Button variant="ghost" size="sm" icon={<Share2 />} onClick={share}>
          {t("hero.share")}
        </Button>
      </div>
      {/* Phones have search in the app bar on every screen. */}
      <form
        className="mx-auto mt-10 max-w-[520px] max-md:hidden"
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim()) navigate(`/search?q=${encodeURIComponent(q.trim())}`);
        }}
      >
        <SearchField variant="underline" size="lg" value={q} onValueChange={setQ} label={t("home.searchPlaceholder")} onRecite={() => {}} />
      </form>
    </section>
  );
}

const ORDERS = ["mushaf", "revelation"] as const;

/** The preview's tabs (Amiri 24): surahs · juz · saved, the sort menu on the end side, then "all 114 surahs ←". */
export function SurahTabs() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const [params, setParams] = useSearchParams();
  const tab = (["surahs", "juzs", "saved"] as const).find((x) => x === params.get("tab")) ?? "surahs";
  const [order, setOrder] = useState<(typeof ORDERS)[number]>("mushaf");
  const chapters = useChapters();
  const juzs = useJuzParts();
  // Phones have the Quran tab one tap away: a short taste here, then "all surahs".
  const rows = useIsMobile() ? 5 : 12;
  const progress = useLibrary((s) => s.progress);
  const bookmarks = useLibrary((s) => s.bookmarks);
  const saved = new Set(bookmarks.map((b) => Number(b.key.split(":")[0])));
  const list = [...(chapters.data ?? [])].sort((x, y) => (order === "mushaf" ? x.id - y.id : x.revelation_order - y.revelation_order)).slice(0, rows);
  const Arrow = () => <span aria-hidden="true">{lang === "ar" ? " ←" : " →"}</span>;

  return (
    <section aria-label={t("nav.quran")} data-section="quran">
      <Tabs.Root value={tab} onValueChange={(v) => setParams(v === "surahs" ? {} : { tab: v }, { replace: true, preventScrollReset: true })}>
        <div className="flex items-end justify-between gap-4 border-b border-border">
          <Tabs.List className={`${TAB_LIST} border-b-0`} aria-label={t("nav.quran")}>
            <Tabs.Trigger value="surahs" className={TAB}>
              {t("index.surahs")}
            </Tabs.Trigger>
            <Tabs.Trigger value="juzs" className={TAB}>
              {t("index.juzs")}
            </Tabs.Trigger>
            <Tabs.Trigger value="saved" className={TAB}>
              {t("index.saved")}
            </Tabs.Trigger>
          </Tabs.List>
          {tab === "surahs" && (
            <div className="mb-1.5 shrink-0 max-md:hidden">
              <SortMenu label={t("quran.sort")} value={order} onChange={setOrder} options={ORDERS.map((o) => ({ value: o, label: t(`index.order_${o}`) }))} />
            </div>
          )}
        </div>
      </Tabs.Root>
      <div className="mt-2 [&_.tile-list]:border-t-0">
        {tab === "surahs" && (chapters.data ? <SurahRows chapters={list} progress={progress} saved={saved} order={order} /> : <RowsSkeleton count={9} />)}
        {tab === "juzs" && (juzs.data && chapters.data ? <JuzRows juzs={juzs.data.slice(0, rows)} chapters={chapters.data} progress={progress} /> : <RowsSkeleton count={9} />)}
        {tab === "saved" && (bookmarks.length ? <SavedList items={sortSaved(bookmarks, "newest").slice(0, rows)} /> : <SavedEmpty />)}
      </div>
      <p className="mt-6 text-[15px]">
        <Link to={tab === "surahs" ? "/quran" : `/quran?tab=${tab}`} className="link">
          {tab === "surahs" ? t("home.allSurahsN", { n: n(114) }) : tab === "juzs" ? t("home.allJuzN", { n: n(30) }) : t("home.allSaved")}
          <Arrow />
        </Link>
      </p>
    </section>
  );
}
