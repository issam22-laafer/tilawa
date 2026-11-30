import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Pause, Play, Settings2 } from "lucide-react";
import NotFound from "./NotFound";
import { IconButton, ICON } from "@/components/ui/IconButton";
import { TextToggle } from "@/components/ui/Controls";
import { toast } from "@/components/ui/Toast";
import { Fwd } from "@/components/ui/Fwd";
import { QURAN_FONT_FAMILY, useSettings } from "@/features/settings/store";
import { useLibrary } from "@/features/library/store";
import { usePlayer } from "@/features/player/store";
import { playSurah, toggle } from "@/features/player/engine";
import { useChapters, useChapterTranslations, useChapterVerses, useTranslationResources, useVerse, useWordMeanings } from "@/lib/api/quran";
import { useNumber } from "@/lib/format";
import { AyahBlock } from "@/features/quran/reader/AyahBlock";
import { MushafView } from "@/features/quran/reader/MushafView";
import { WordPopover, type WordTarget } from "@/features/quran/reader/WordPopover";
import { NoteDialog } from "@/features/quran/reader/NoteDialog";
import { ReaderSettings } from "@/features/quran/reader/ReaderSettings";
import { useReaderUi } from "@/features/quran/reader/readerUi";
import { SurahDownload } from "@/features/quran/reader/SurahDownload";
import { useDownloads } from "@/lib/offline";

const TafsirDrawer = lazy(() => import("@/features/quran/reader/TafsirDrawer"));
const ImageDialog = lazy(() => import("@/features/image/ImageDialog"));

export default function SurahRoute() {
  const { id, ayah } = useParams();
  const surah = Number(id);
  if (!/^\d+$/.test(id ?? "") || surah < 1 || surah > 114) return <NotFound />;
  return <Reader key={surah} surah={surah} target={ayah && /^\d+$/.test(ayah) ? Number(ayah) : null} />;
}

const RTL_LANGS = new Set(["arabic", "urdu", "persian", "pashto", "kurdish", "divehi", "hebrew", "sindhi", "uyghur"]);

function Reader({ surah, target }: { surah: number; target: number | null }) {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const chapters = useChapters();
  const chapter = chapters.data?.[surah - 1];
  const versesQuery = useChapterVerses(surah);
  // Word meanings are an online extra: fetched only once word-by-word is on or a word is tapped.
  const [wantMeanings, setWantMeanings] = useState(false);
  const wordByWordOn = useSettings((x) => x.wordByWord);
  const meanings = useWordMeanings(surah, wantMeanings || wordByWordOn);
  const mergedVerses = useMemo(() => {
    const base = versesQuery.data;
    const m = meanings.data;
    if (!base || !m) return base;
    return base.map((v) => ({
      ...v,
      words: v.words.map((w) => {
        const x = m[`${v.verse_key}:${w.position}`];
        return x ? { ...w, translation: { text: x.translation }, transliteration: { text: x.transliteration } } : w;
      }),
    }));
  }, [versesQuery.data, meanings.data]);
  const verses = { ...versesQuery, data: mergedVerses };
  const s = useSettings();
  const trIds = s.showTranslation ? s.translations : [];
  const trQueries = useChapterTranslations(surah, trIds);
  const trResources = useTranslationResources();
  const basmala = useVerse(chapter?.bismillah_pre ? "1:1" : null);
  const setLastRead = useLibrary((x) => x.setLastRead);
  const toggleBookmark = useLibrary((x) => x.toggleBookmark);
  const ui = useReaderUi();
  const playerSurah = usePlayer((x) => x.surah);
  const playerAyah = usePlayer((x) => x.ayah);
  const playerStatus = usePlayer((x) => x.status);
  const [flashKey, setFlashKey] = useState<string | null>(null);
  const [word, setWord] = useState<WordTarget | null>(null);
  const [autoScrolling, setAutoScrolling] = useState(false);
  const progressRef = useRef<HTMLDivElement>(null);
  // Progressive rendering: first screenful now (or up to a deep-linked ayah), the rest in idle chunks.
  const total = verses.data?.length ?? 0;
  const [limit, setLimit] = useState(() => Math.max(30, (target ?? 0) + 10));
  useEffect(() => {
    if (!total || limit >= total) return;
    const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 60));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const id = ric(() => setLimit((l) => l + 40));
    return () => cancel(id);
  }, [limit, total]);
  const shown = useMemo(() => verses.data?.slice(0, limit), [verses.data, limit]);

  const fontFamily = QURAN_FONT_FAMILY[s.quranFont];
  const name = chapter ? (lang === "ar" ? chapter.name_arabic : chapter.name_simple) : "";
  const isThisPlaying = playerSurah === surah && playerStatus !== "idle";
  const dir = document.documentElement.dir;

  const dlItems = useDownloads((x) => x.items);
  const translations = useMemo(
    () =>
      trIds.map((tid, i) => {
        if (typeof tid === "string") {
          // Downloaded alquran.cloud edition ("aq:ur.jalandhry" → language prefix).
          const edition = tid.replace(/^aq:/, "");
          return { name: dlItems[`text:${edition}`]?.title ?? edition, rtl: /^(ar|ur|fa|ps|ku|dv|sd|ug)\./.test(edition), texts: trQueries[i]?.data };
        }
        const res = trResources.data?.find((r) => r.id === tid);
        return { name: res?.name ?? "", rtl: RTL_LANGS.has(res?.language_name ?? ""), texts: trQueries[i]?.data };
      }),
    [trIds, trResources.data, trQueries, dlItems],
  );
  const translationOffline = trQueries.some((q) => q.isError) && !navigator.onLine;

  // Reset UI overlays when switching surah; honour ?tafsir=1 from deep links.
  useEffect(() => {
    ui.set({ tafsirKey: params.get("tafsir") && target ? `${surah}:${target}` : null, visibleKey: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surah]);

  // Deep link: scroll to and briefly highlight the ayah once the text has rendered.
  useEffect(() => {
    if (!verses.data || !target || target > verses.data.length) return;
    const key = `${surah}:${target}`;
    requestAnimationFrame(() => {
      document.querySelector(`[data-key="${key}"]`)?.scrollIntoView({ block: "start" });
      setFlashKey(key);
    });
    const id = setTimeout(() => setFlashKey(null), 3000);
    return () => clearTimeout(id);
  }, [verses.data, target, surah, s.readerMode]);

  // Track the ayah at the top of the viewport: indicator, last-read, progress line.
  useEffect(() => {
    if (!verses.data) return;
    let raf = 0;
    let saveTimer: ReturnType<typeof setTimeout>;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const h = document.documentElement;
        const p = h.scrollHeight > h.clientHeight ? h.scrollTop / (h.scrollHeight - h.clientHeight) : 0;
        if (progressRef.current) progressRef.current.style.transform = `scaleX(${p})`;
        let key: string | undefined;
        for (const x of [0.5, 0.3, 0.7]) {
          const el = document.elementFromPoint(innerWidth * x, 160)?.closest<HTMLElement>("[data-key]");
          if (el?.dataset.key) {
            key = el.dataset.key;
            break;
          }
        }
        // Top of the page (or a short surah): fall back to the first ayah still in view.
        if (!key)
          for (const el of document.querySelectorAll<HTMLElement>("article[data-key], [data-page] [data-key]")) {
            if (el.getBoundingClientRect().bottom > 140) {
              key = el.dataset.key;
              break;
            }
          }
        if (!key || key === useReaderUi.getState().visibleKey) return;
        useReaderUi.getState().set({ visibleKey: key });
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => {
          const a = Number(key!.split(":")[1]);
          const v = verses.data![a - 1];
          if (v) setLastRead({ surah, ayah: a, juz: v.juz_number, page: v.page_number });
        }, 1200);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      clearTimeout(saveTimer);
      cancelAnimationFrame(raf);
    };
  }, [verses.data, surah, setLastRead, s.readerMode]);

  // Follow the recitation.
  useEffect(() => {
    if (!s.autoFollow || playerSurah !== surah || !playerAyah || playerStatus !== "playing") return;
    const el = document.querySelector<HTMLElement>(`[data-key="${surah}:${playerAyah}"]`);
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.top < 90 || r.top > innerHeight * 0.6) {
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
    }
  }, [playerAyah, playerSurah, playerStatus, surah, s.autoFollow]);

  // Auto-scroll for reading without audio.
  useEffect(() => {
    if (!autoScrolling || !s.autoScrollSpeed) return;
    let last = performance.now();
    let raf = requestAnimationFrame(function step(now) {
      window.scrollBy(0, (s.autoScrollSpeed * (now - last)) / 1000);
      last = now;
      raf = requestAnimationFrame(step);
    });
    const stop = () => setAutoScrolling(false);
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchstart", stop, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchstart", stop);
    };
  }, [autoScrolling, s.autoScrollSpeed]);

  const scrollToAyah = useCallback(
    (a: number) => {
      if (!verses.data || a < 1 || a > verses.data.length) return;
      if (a > limit) setLimit(verses.data.length);
      requestAnimationFrame(() => document.querySelector(`[data-key="${surah}:${a}"]`)?.scrollIntoView({ block: "start" }));
    },
    [verses.data, surah, limit],
  );

  // Keyboard: ←/→ surah, J/K ayah, Space play, B bookmark, T tafsir.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.metaKey || e.ctrlKey || e.altKey || ["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return;
      if (document.querySelector("[role=dialog]")) return;
      const vk = useReaderUi.getState().visibleKey ?? `${surah}:1`;
      const va = Number(vk.split(":")[1]);
      const forward = dir === "rtl" ? "ArrowLeft" : "ArrowRight";
      const back = dir === "rtl" ? "ArrowRight" : "ArrowLeft";
      if (e.key === forward && surah < 114) navigate(`/surah/${surah + 1}`);
      else if (e.key === back && surah > 1) navigate(`/surah/${surah - 1}`);
      else if (e.key === "j") scrollToAyah(va + 1);
      else if (e.key === "k") scrollToAyah(va - 1);
      else if (e.key === " " && !(e.target as HTMLElement)?.closest("button,a")) {
        e.preventDefault();
        if (usePlayer.getState().surah === surah && usePlayer.getState().status !== "idle") toggle();
        else void playSurah(surah, va);
      } else if (e.key === "b") {
        toggleBookmark(vk);
        toast(t("reader.bookmarked"));
      } else if (e.key === "t") ui.set({ tafsirKey: vk });
      else return;
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [surah, navigate, scrollToAyah, toggleBookmark, dir, t, ui]);

  // Word taps (event delegation; one popover for the whole page).
  const onTextClick = (e: React.MouseEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-w], [data-key]");
    if (!el || !verses.data || s.hideText) return;
    const host = el.closest<HTMLElement>("[data-key]");
    const key = host?.dataset.key;
    if (!key) return;
    const v = verses.data[Number(key.split(":")[1]) - 1];
    if (!v) return;
    const wp = el.dataset.w ? Number(el.dataset.w) : null;
    if (s.readerMode === "ayah" && !wp) return;
    if (wp) setWantMeanings(true);
    setWord({ verse: v, wordPos: wp, rect: el.getBoundingClientRect() });
  };

  if (chapters.isError || verses.isError)
    return (
      <div className="pt-[104px] text-center">
        <p className="text-error">{t("common.loadError")}</p>
        <button
          type="button"
          className="link mt-3"
          onClick={() => {
            void chapters.refetch();
            void verses.refetch();
          }}
        >
          {t("common.retry")}
        </button>
      </div>
    );

  const visibleVerse = ui.visibleKey && verses.data ? verses.data[Number(ui.visibleKey.split(":")[1]) - 1] : verses.data?.[0];
  const prev = surah > 1 ? chapters.data?.[surah - 2] : null;
  const next = surah < 114 ? chapters.data?.[surah] : null;
  const chName = (c: { name_arabic: string; name_simple: string }) => (lang === "ar" ? c.name_arabic : c.name_simple);

  return (
    <>
      {chapter && <title>{`${lang === "ar" ? "سورة " : "Surah "}${name} | ${t("site.name")}`}</title>}
      {chapter && (
        <meta
          name="description"
          content={t("reader.metaDescription", { name, count: chapter.verses_count, n: n(chapter.verses_count) })}
        />
      )}
      <div
        ref={progressRef}
        className="fixed inset-x-0 top-0 z-40 h-[2px] origin-[var(--origin)] bg-accent"
        style={{ transform: "scaleX(0)", ["--origin" as string]: dir === "rtl" ? "right" : "left" }}
        aria-hidden="true"
      />

      {/* Header */}
      <header className="pt-10 text-center sm:pt-14">
        <nav className="flex items-baseline justify-between text-[14px]" aria-label={t("reader.surahNav")}>
          {prev ? (
            <Link to={`/surah/${surah - 1}`} className="link inline-block py-2 text-muted" rel="prev">
              {dir === "rtl" ? "→ " : "← "}
              {chName(prev)}
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link to={`/surah/${surah + 1}`} className="link inline-block py-2 text-muted" rel="next">
              {chName(next)}
              <Fwd />
            </Link>
          ) : (
            <span />
          )}
        </nav>
        <h1 className="mt-8 font-display text-[40px] font-bold leading-tight">
          {chapter ? (lang === "ar" ? `سورة ${chapter.name_arabic}` : `Surah ${chapter.name_simple}`) : <span className="skeleton inline-block h-[50px] w-40 align-middle" />}
        </h1>
        {!chapter && <p className="mt-2 h-6" aria-hidden="true" />}
        {chapter && (
          <p className="mt-2 text-[14px] text-muted">
            {lang === "ar" ? chapter.name_simple : chapter.name_arabic} · {t(`index.${chapter.revelation_place}`)} ·{" "}
            {t("index.ayahs", { count: chapter.verses_count, n: n(chapter.verses_count) })}
          </p>
        )}
      </header>

      {/* Sticky reading bar */}
      <div className="sticky top-0 z-30 -mx-5 mt-8 border-b border-rule bg-bg px-5 sm:-mx-8 sm:px-8">
        <div className="flex h-14 items-center justify-between gap-4">
          <TextToggle
            label={t("reader.mode")}
            value={s.readerMode}
            onChange={(v) => s.set({ readerMode: v })}
            options={[
              { value: "ayah", label: t("reader.ayahMode") },
              { value: "mushaf", label: t("reader.mushafMode") },
            ]}
            className="text-[14px]"
          />
          <div className="flex items-center gap-1">
            {visibleVerse && (
              <span className="hidden text-[13px] text-muted sm:inline" aria-live="off">
                {t("reader.juzPage", { juz: n(visibleVerse.juz_number), page: n(visibleVerse.page_number) })}
              </span>
            )}
            {s.autoScrollSpeed > 0 && (
              <button type="button" className="link mx-2 text-[13px]" onClick={() => setAutoScrolling((x) => !x)}>
                {autoScrolling ? t("reader.stopScroll") : t("reader.startScroll")}
              </button>
            )}
            <IconButton
              label={isThisPlaying && playerStatus === "playing" ? t("player.pause") : t("reader.playSurah")}
              onClick={() => (isThisPlaying ? toggle() : void playSurah(surah, Number(ui.visibleKey?.split(":")[1] ?? 1)))}
            >
              {isThisPlaying && playerStatus === "playing" ? <Pause {...ICON} /> : <Play {...ICON} />}
            </IconButton>
            {chapter && <SurahDownload surah={surah} surahName={name} />}
            <IconButton label={t("reader.settings")} onClick={() => ui.set({ settingsOpen: true })} className="-me-2">
              <Settings2 {...ICON} />
            </IconButton>
          </div>
        </div>
      </div>

      {/* Basmala: separate header for every surah except 1 (where it is ayah 1) and 9 (none). */}
      {chapter?.bismillah_pre && (
        <p className="quran-text pt-10 text-center text-ink" style={{ fontFamily, fontSize: s.quranSize }} lang="ar" dir="rtl">
          {basmala.data?.text_uthmani ?? " "}
        </p>
      )}

      {translationOffline && (
        <p className="mt-6 text-[14px] text-muted" role="status">
          {t("offline.translationMissing")}{" "}
          <Link to="/settings/offline" className="link">
            {t("offline.downloadForOffline")}
          </Link>
        </p>
      )}

      {/* Text */}
      <div onClick={onTextClick}>
        {verses.isPending && (
          <div aria-hidden="true">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="space-y-4 border-b border-rule py-8">
                <div className="skeleton ms-auto h-8 w-[85%]" />
                <div className="skeleton ms-auto h-8 w-[55%]" />
              </div>
            ))}
          </div>
        )}
        {verses.data && chapter && s.readerMode === "ayah" && (
          <div className="mx-auto max-w-[860px]">
            {shown!.map((v, i) => (
              <AyahBlock
                key={v.verse_key}
                verse={v}
                surah={surah}
                surahName={name}
                fontFamily={fontFamily}
                fontSize={s.quranSize}
                wordByWord={s.wordByWord}
                hideText={s.hideText}
                flash={flashKey === v.verse_key}
                translations={translations.map((tr) => ({ name: tr.name, rtl: tr.rtl, text: tr.texts?.[i] }))}
              />
            ))}
          </div>
        )}
        {verses.data && chapter && s.readerMode === "mushaf" && (
          <MushafView
            verses={shown!}
            surah={surah}
            fontFamily={fontFamily}
            fontSize={s.quranSize}
            flashKey={flashKey}
            hideText={s.hideText}
          />
        )}
      </div>

      {/* End-of-surah navigation */}
      {verses.data && (
        <nav className="mt-16 flex items-baseline justify-between border-t border-rule pt-8 text-[15px]" aria-label={t("reader.surahNav")}>
          {prev ? (
            <Link to={`/surah/${surah - 1}`} className="link inline-block py-2" rel="prev">
              {dir === "rtl" ? "→ " : "← "}
              {chName(prev)}
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link to={`/surah/${surah + 1}`} className="link inline-block py-2" rel="next">
              {chName(next)}
              <Fwd />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}

      {chapter && (
        <>
          <WordPopover
            // Re-read the ayah so meanings that arrive after the tap show up in the open popover.
            target={word && verses.data ? { ...word, verse: verses.data[word.verse.verse_number - 1] ?? word.verse } : word}
            onClose={() => setWord(null)}
            surah={surah}
            surahName={name}
            withActions={s.readerMode === "mushaf"}
          />
          <NoteDialog surahName={name} />
          <ReaderSettings />
          <Suspense fallback={null}>
            {ui.tafsirKey && verses.data && <TafsirDrawer chapter={chapter} verses={verses.data} />}
            {ui.imageKey && verses.data && <ImageDialog chapter={chapter} verses={verses.data} />}
          </Suspense>
        </>
      )}
    </>
  );
}
