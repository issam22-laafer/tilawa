import { startTransition, Suspense, useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, Navigate, useLocation as useRouterLocation, useNavigate, useNavigationType, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import * as Popover from "@radix-ui/react-popover";
import * as Dropdown from "@/components/ui/dropdown";
import { AlignJustify, BookOpenText, ChevronsDown, CornerDownLeft, EyeOff, Keyboard, Mic, MoreHorizontal, Navigation, Pause, Play, Rows3, Search, SlidersHorizontal } from "lucide-react";
import NotFound from "./NotFound";
import { IconButton, ICON } from "@/components/ui/IconButton";
import { Button, buttonClass } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";
import { PrevNext } from "@/components/ui/Page";
import { MENU, MENU_ITEM, POPOVER } from "@/components/ui/menuStyle";
import { useChrome } from "@/components/layout/nav";
import { LINE_HEIGHT, QURAN_FONT_FAMILY, useSettings } from "@/features/settings/store";
import { useLibrary } from "@/features/library/store";
import { usePlayer } from "@/features/player/store";
import { playSurah, readingReciter, toggle } from "@/features/player/engine";
import { followsAyah } from "@/features/player/follow";
import { useChapters, useChapterTranslations, useChapterVerses, useTranslationResources, useVerse, useWordMeanings } from "@/lib/api/quran";
import { useTajweed } from "@/features/quran/reader/tajweed";
import { useNumber } from "@/lib/format";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { lazyNow } from "@/lib/lazyNow";
import { useKeepAwake } from "@/lib/useKeepAwake";
import { useStable } from "@/lib/useStable";
import { useIsMobile } from "@/lib/useIsMobile";
import { AyahBlock } from "@/features/quran/reader/AyahBlock";
import { WarshView, copyWarsh } from "@/features/quran/reader/WarshView";
import { WARSH_FONT, isAt, useWarsh, warshAt, warshGroup, type WarshAyah } from "@/lib/warsh";
import { MushafView } from "@/features/quran/reader/MushafView";
import { WordPopover, type WordTarget } from "@/features/quran/reader/WordPopover";
import { ReviewBar } from "@/features/quran/reader/ReviewBar";
import { isReciting, open as recite, useRecite } from "@/features/recite/store";
import { SurahFacts } from "@/features/quran/reader/SurahFacts";
import { useReviewSession } from "@/features/library/reviewSession";
import { NoteDialog } from "@/features/quran/reader/NoteDialog";
import { ReaderSettings, TranslationsSheet } from "@/features/quran/reader/ReaderSettings";
import { MemoChip, MemoSheet } from "@/features/quran/reader/MemoSheet";
import { useReaderUi } from "@/features/quran/reader/readerUi";
import { AyahSheet, type AyahRef } from "@/features/quran/reader/AyahActions";
import { SurahDownload } from "@/features/quran/reader/SurahDownload";
import { BarButton } from "@/features/quran/reader/BarButton";
import { useShownRiwaya } from "@/features/quran/reader/place";
import { afterClose } from "@/components/ui/Sheet";
import { pageOfAyah } from "@/lib/mushaf";
import { AppBarActions } from "@/components/mobile/AppBarActions";
import { ModeSwitch } from "@/features/quran/reader/ModeSwitch";
import { JumpSheet, ShortcutsSheet } from "@/features/quran/reader/JumpSheet";
import { useDownloads } from "@/lib/offline";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";

const TafsirDrawer = lazyNow(() => import("@/features/quran/reader/TafsirDrawer"));
/** The ayah being recited, on the page: by its own number in Warsh, where two can share a Hafs one. */
function recitedEl(surah: number) {
  const { ayah, warshAyah } = usePlayer.getState();
  return (warshAyah && document.querySelector<HTMLElement>(`[data-warsh="${warshAyah}"]`)) || document.querySelector<HTMLElement>(`[data-key="${surah}:${ayah}"]`);
}
/** The ayah of Warsh whose sheet was opened, when it holds this Hafs ayah; else the one in which it begins. */
function warshPicked(surah: WarshAyah[], place: number) {
  const p = surah[(useReaderUi.getState().warshPick ?? 0) - 1];
  return p && isAt(p, place) ? p : warshAt(surah, place);
}
/** The place a key names (one of Warsh can be within an ayah of Hafs: 255.1), and the ayah of Hafs it is in. */
const placeOf = (key: string | null | undefined) => Number(key?.split(":")[1] ?? 1);
const ayahOf = (key: string | null | undefined) => Math.floor(placeOf(key));

/** Where the reader was, for each entry of the history and each address: the ayah at the top and how far down it stood. */
const seen = new Map<string, { key: string; top: number }>();
const ImageDialog = lazyNow(() => import("@/features/image/ImageDialog"));

export default function SurahRoute() {
  const { id, ayah } = useParams();
  const { data: chapters } = useChapters();
  const inWarsh = useSettings((x) => x.riwaya === "warsh");
  const surah = Number(id);
  if (!/^\d+$/.test(id ?? "") || surah < 1 || surah > 114) return <NotFound />;
  const named = ayah && /^\d+(\.1)?$/.test(ayah) ? Number(ayah) : null;
  // 255.1 is an ayah of Warsh only: a reader of Hafs who opens that link is at 255.
  const target = named != null && !inWarsh ? Math.floor(named) : named;
  // Out-of-range ayah → the surah itself, with a note.
  const count = chapters?.[surah - 1]?.verses_count;
  if (target != null && count && (target < 1 || Math.floor(target) > count)) return <InvalidAyah surah={surah} />;
  return <Opened key={surah} surah={surah} target={target} />;
}

/** The view chosen when the surah opens: the mushaf has its own address, by page. */
function Opened({ surah, target }: { surah: number; target: number | null }) {
  const [asBook] = useState(() => useSettings.getState().readerMode === "book");
  return asBook ? <ToBook surah={surah} ayah={target} /> : <Reader surah={surah} target={target} />;
}

function ToBook({ surah, ayah }: { surah: number; ayah: number | null }) {
  const riwaya = useShownRiwaya();
  const [params] = useSearchParams();
  const [page, setPage] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  // A specific tafsir in the link (?tafsir=91) becomes the selected source.
  const source = Number(params.get("tafsir"));
  useEffect(() => {
    if (source > 1) useSettings.getState().set({ tafsirId: source });
  }, [source]);
  useEffect(() => {
    let live = true;
    pageOfAyah(riwaya, surah, ayah ?? 1).then(
      (p) => live && setPage(p),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [riwaya, surah, ayah]);
  // The pages could not be fetched: the surah itself.
  if (failed) return <Reader surah={surah} target={ayah} />;
  // "?memo=1" and "?tafsir" go along.
  const query = params.has("tafsir") ? `?tafsir=${surah}:${ayah ?? 1}` : params.has("memo") ? "?memo=1" : "";
  return page ? <Navigate to={`/mushaf/${page}${query}`} replace state={{ aim: `${surah}:${ayah ?? 1}`, flash: ayah && ayah > 1 ? `${surah}:${ayah}` : undefined }} /> : null;
}

function InvalidAyah({ surah }: { surah: number }) {
  const { t } = useTranslation();
  useEffect(() => {
    toast(t("reader.noSuchAyah"));
  }, [t]);
  return <Navigate to={`/surah/${surah}`} replace />;
}

const NO_TRANSLATIONS: (number | string)[] = [];
const NO_TEXTS: { name: string; text: string | undefined; rtl: boolean }[] = [];
const RTL_LANGS = new Set(["arabic", "urdu", "persian", "pashto", "kurdish", "divehi", "hebrew", "sindhi", "uyghur"]);

function Reader({ surah, target }: { surah: number; target: number | null }) {
  const { t } = useTranslation();
  const { n, lang, sep } = useNumber();
  const navigate = useNavigate();
  const location = useRouterLocation();
  const [params] = useSearchParams();
  const chapters = useChapters();
  const chapter = chapters.data?.[surah - 1];
  const versesQuery = useChapterVerses(surah);
  const s = useSettings();
  // Going to the mushaf: this text stays as it is until that opens.
  const asBook = s.readerMode === "book";
  const lastMode = useRef<"ayah" | "mushaf">("ayah");
  if (s.readerMode !== "book") lastMode.current = s.readerMode;
  const mode = lastMode.current;
  // Word meanings are an online extra: fetched only once word-by-word is on or a word is tapped.
  const [wantMeanings, setWantMeanings] = useState(false);
  const meanings = useWordMeanings(surah, wantMeanings || s.wordByWord);
  const tajweed = useTajweed(surah, s.tajweed);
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
  const trIds = s.showTranslation ? s.translations : NO_TRANSLATIONS;
  const trQueries = useChapterTranslations(surah, trIds);
  const trResources = useTranslationResources();
  const basmala = useVerse(chapter?.bismillah_pre ? "1:1" : null);
  const setLastRead = useLibrary((x) => x.setLastRead);
  const toggleBookmark = useLibrary((x) => x.toggleBookmark);
  const ui = useReaderUi();
  const setChromeSub = useChrome((x) => x.setSub);
  const playerSurah = usePlayer((x) => x.surah);
  const playerAyah = usePlayer((x) => x.warshAyah ?? x.ayah);
  const playerStatus = usePlayer((x) => x.status);
  const [flashKey, setFlashKey] = useState<string | null>(null);
  const [word, setWord] = useState<WordTarget | null>(null);
  const inReview = useReviewSession((x) => x.queue.length > 0);
  // Tasmee' by voice takes the review bar's place while it is open.
  const reciteOpen = useRecite((x) => x.status !== "off" && x.status !== "intro");
  const reciting = useRecite(isReciting);
  // Tasmee' by voice shows the Hafs text it follows.
  const asWarsh = s.riwaya === "warsh" && !reciteOpen;
  const warshText = useWarsh(asWarsh);
  const warsh = asWarsh ? warshText.data?.surahs[surah - 1] : undefined;
  const [autoScrolling, setAutoScrolling] = useState(false);
  const [jumpOpen, setJumpOpen] = useState(false);
  const [keysOpen, setKeysOpen] = useState(false);
  const [playChoice, setPlayChoice] = useState<number | null>(null);
  const [rememberChoice, setRememberChoice] = useState(false);
  const [followPaused, setFollowPaused] = useState(false);
  const [offscreen, setOffscreen] = useState(false);
  const lastManualScroll = useRef(0);
  const progressRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const wide = useMediaQuery("(min-width: 1280px)");
  const desktop = useMediaQuery("(min-width: 768px)");
  const large = useMediaQuery("(min-width: 1024px)");
  // Phone shell: the reader's actions sit at the bottom, under the thumb (#reading-bar), instead of a toolbar on top.
  const mobile = useIsMobile();
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => setSlot(mobile ? document.getElementById("reading-bar") : null), [mobile]);
  const openBookRef = useRef<() => Promise<void>>(undefined);
  useEffect(() => {
    if (!asBook) return;
    ui.set({ settingsOpen: false, memoOpen: false });
    // Once an open sheet has given its place in the history back.
    return afterClose(() => void openBookRef.current?.());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asBook]);
  // A tap on the title in the phone app bar goes to another ayah or page.
  useEffect(() => {
    useChrome.setState({ onTitle: () => setJumpOpen(true) });
    return () => useChrome.setState({ onTitle: null });
  }, []);
  const splitOpen = wide && !!ui.tafsirKey;
  useEffect(() => {
    document.documentElement.classList.toggle("tafsir-split", splitOpen);
    return () => document.documentElement.classList.remove("tafsir-split");
  }, [splitOpen]);

  // Progressive rendering: first screenful now (or up to a deep-linked ayah), the rest in idle chunks.
  const total = verses.data?.length ?? 0;
  const [limit, setLimit] = useState(() => Math.max(30, (target ?? 0) + 10));
  const limitRef = useRef(limit);
  limitRef.current = limit;
  useKeepAwake(autoScrolling);
  const allShown = !total || limit >= total;
  const allShownRef = useRef(allShown);
  allShownRef.current = allShown;
  useEffect(() => {
    if (!total || limit >= total) return;
    const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 60));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    // A transition: a tap in the meantime is answered first.
    const id = ric(() => startTransition(() => setLimit((l) => l + 40)));
    return () => cancel(id);
  }, [limit, total]);
  const shown = useMemo(() => verses.data?.slice(0, limit), [verses.data, limit]);
  const shownWarsh = useMemo(() => warsh?.filter((v) => v.from <= limit), [warsh, limit]);

  // The panel where these are chosen answers at once; the hundreds of ayahs of a long surah follow.
  const fontFamily = useDeferredValue(QURAN_FONT_FAMILY[s.quranFont]);
  const hideText = useDeferredValue(s.hideText);
  const wordByWord = useDeferredValue(s.wordByWord);
  const name = chapter ? (lang === "ar" ? chapter.name_arabic : chapter.name_simple) : "";
  const isThisPlaying = playerSurah === surah && playerStatus !== "idle";
  const dir = document.documentElement.dir;

  const dlItems = useDownloads((x) => x.items);
  const trTexts = useStable(trQueries.map((q) => q.data));
  const translations = useMemo(
    () =>
      trIds.map((tid, i) => {
        if (typeof tid === "string") {
          // Downloaded alquran.cloud edition ("aq:ur.jalandhry" → language prefix).
          const edition = tid.replace(/^aq:/, "");
          return { name: dlItems[`text:${edition}`]?.title ?? edition, rtl: /^(ar|ur|fa|ps|ku|dv|sd|ug)\./.test(edition), texts: trTexts[i] };
        }
        const res = trResources.data?.find((r) => r.id === tid);
        return { name: res?.name ?? "", rtl: RTL_LANGS.has(res?.language_name ?? ""), texts: trTexts[i] };
      }),
    [trIds, trResources.data, trTexts, dlItems],
  );
  // The same object for an ayah until its translations change: scrolling and opening a panel redraw no ayah.
  const ayahTranslations = useMemo(
    () => (translations.length ? verses.data?.map((_, i) => translations.map((tr) => ({ name: tr.name, rtl: tr.rtl, text: tr.texts?.[i] }))) : undefined),
    [translations, verses.data],
  );
  // Of a downloaded one (came with a backup from another phone, or was removed) only the choice is left.
  const translationOffline = trQueries.some((q, i) => q.isError && (typeof trIds[i] === "string" || !navigator.onLine));

  /* ---------- Tafsir ⇄ URL (Back closes it) ---------- */
  /* ---------- Memorization: ?memo=1 (Home tile, More row) turns the mode on and opens its panel ---------- */
  useEffect(() => {
    if (params.get("memo") !== "1") return;
    useSettings.getState().set({ hideText: true });
    ui.set({ memoOpen: true });
    const p = new URLSearchParams(params);
    p.delete("memo");
    navigate({ search: p.toString() }, { replace: true, state: location.state });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const tafsirParam = params.get("tafsir");
  /** The ayah the tafsir was last asked for, until it closes (the URL only catches up after a render). */
  const tafsirNav = useRef<string | null>(null);
  useEffect(() => {
    if (!tafsirParam) tafsirNav.current = null;
  }, [tafsirParam]);
  useEffect(() => {
    ui.set({ tafsirKey: tafsirParam && target ? `${surah}:${target}` : null });
    // A specific tafsir id in the link (?tafsir=91) becomes the selected source.
    const id = Number(tafsirParam);
    if (tafsirParam && id > 1 && id !== useSettings.getState().tafsirId) useSettings.getState().set({ tafsirId: id });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tafsirParam, target, surah]);
  useEffect(() => {
    if (!ui.tafsirRequest) return;
    const key = ui.tafsirRequest;
    const [rs, ra] = key.split(":");
    ui.set({ tafsirRequest: null });
    // Open, or still opening (its chunk loading): switch its ayah in place, so presses never stack history entries
    // and one Back closes it.
    const open = tafsirNav.current ?? useReaderUi.getState().tafsirKey;
    if (open === key) return;
    tafsirNav.current = key;
    if (open) navigate(`/surah/${rs}/${ra}?tafsir=1`, { replace: true, state: { ...(location.state as object | null), keepScroll: true } });
    else navigate(`/surah/${rs}/${ra}?tafsir=1`, { state: { tafsirPushed: true, keepScroll: true } });
  }, [ui.tafsirRequest, navigate, ui]);

  // Reset per-surah UI.
  useEffect(() => {
    ui.set({ visibleKey: null, sheet: null });
    return () => {
      useReaderUi.getState().set({ sheet: null });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surah]);

  // Phone app bar subtitle: the juz and page of the ayah at the top of the screen.
  const topAyah = placeOf(ui.visibleKey);
  const top = verses.data?.[Math.floor(topAyah) - 1];
  const topWarsh = warsh && warshAt(warsh, topAyah);
  const topPlace = topWarsh ? { juz: topWarsh.juz, page: topWarsh.page } : top && { juz: top.juz_number, page: top.page_number };
  const topLabel = topPlace ? t("reader.juzPage", { juz: n(topPlace.juz), page: n(topPlace.page) }) : "";
  useEffect(() => setChromeSub(topLabel), [topLabel, setChromeSub]);
  useEffect(() => () => setChromeSub(""), [setChromeSub]);

  // Sticky toolbar height → scroll-margin for ayahs and anchors.
  useEffect(() => {
    const el = toolbarRef.current;
    const apply = () => document.documentElement.style.setProperty("--toolbar-h", `${el?.offsetHeight ?? 0}px`);
    apply();
    if (!el) return;
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => ro.disconnect();
  }, [slot]);

  const pinnedKey = useRef<string | null>(null);
  // Bring the reader to the right ayah: the one in the link (highlighted for 2 s) or, on the way back and when the text
  // changes under them (the other view, the other riwayah), the one that was on screen, just where it was.
  const came = useNavigationType();
  const keyNow = location.key;
  const pathNow = `path:/surah/${surah}`;
  /** The history entry whose place is found: until then nothing on screen is "where the reader was". */
  const landed = useRef<string | null>(null);
  const last = useRef<{ key: string; surah: number; tafsir: boolean } | null>(null);
  const flashed = useRef<string | null>(null);
  useLayoutEffect(() => {
    landed.current = null;
  }, [surah, mode, asWarsh, keyNow]);
  useEffect(() => {
    if (!verses.data || (target && target >= verses.data.length + 1) || (asWarsh && !warsh)) return;
    const before = last.current;
    const inTafsir = params.has("tafsir");
    last.current = { key: keyNow, surah, tafsir: inTafsir };
    // The tafsir closed: the page under it hasn't moved, and stays.
    if (came === "POP" && before && before.key !== keyNow && before.surah === surah && (before.tafsir || inTafsir)) {
      const here = seen.get(before.key);
      if (here) seen.set(keyNow, here);
      landed.current = keyNow;
      return;
    }
    const tabBack = !!(location.state as { restorePath?: boolean } | null)?.restorePath;
    const kept = seen.get(keyNow) ?? (tabBack ? seen.get(pathNow) : undefined);
    const key = kept?.key ?? (target ? `${surah}:${target}` : null);
    if (!key) {
      landed.current = keyNow;
      return;
    }
    const find = () => {
      const exact = document.querySelector<HTMLElement>(`[data-key="${key}"]`);
      if (exact) return exact;
      // Named in the other riwayah: the ayah it is in there.
      const place = warsh ? warshAt(warsh, placeOf(key)).at : ayahOf(key);
      return document.querySelector<HTMLElement>(`[data-key="${surah}:${place}"]`);
    };
    const bring = (el: HTMLElement) => (kept ? scrollBy(0, el.getBoundingClientRect().top - kept.top) : el.scrollIntoView({ block: "start" }));
    if (ayahOf(key) + 10 > limitRef.current) setLimit(ayahOf(key) + 10);
    let cancelled = false;
    let ro: ResizeObserver | undefined;
    let settle: ReturnType<typeof setTimeout> | undefined;
    // The reader takes over as soon as they touch, scroll with a wheel or press a key.
    const release = () => {
      ro?.disconnect();
      ro = undefined;
      pinnedKey.current = null;
    };
    const events = ["wheel", "touchstart", "keydown", "mousedown"] as const;
    // The pages of the mushaf view are set a moment after the surah is there: wait for the one with this ayah.
    let tries = 0;
    const land = () => {
      if (cancelled) return;
      const el = find();
      if (!el) return void (tries++ < 100 && setTimeout(land, 50));
      const r = el.getBoundingClientRect();
      // Everything fixed or sticky above the text: the phone app bar (--header-h) and the reading toolbar.
      const css = getComputedStyle(document.documentElement);
      const top = (Number.parseFloat(css.getPropertyValue("--header-h")) || 0) + (Number.parseFloat(css.getPropertyValue("--toolbar-h")) || 0);
      if (!kept && flashed.current !== keyNow) setFlashKey(el.dataset.key ?? key);
      flashed.current = keyNow;
      landed.current = keyNow;
      // Already fully visible (e.g. tafsir next/prev) → don't move the page.
      if (!kept && !(r.top < top + 8 || r.bottom > innerHeight - 80)) return;
      bring(el);
      // Until the reader takes over, this ayah is the one "at the top" (in the continuous view it can start
      // mid-line, after the end of the previous ayah).
      pinnedKey.current = el.dataset.key ?? key;
      // Keep it pinned while the page settles: the Quran font and the rest of the ayahs arrive after this
      // jump and grow the text above, which pushed the ayah thousands of pixels down (wrong ayah on open).
      ro = new ResizeObserver(() => {
        const at = find();
        if (at) bring(at);
      });
      ro.observe(document.body);
      events.forEach((e) => addEventListener(e, release, { passive: true, once: true }));
      settle = setTimeout(release, 2500);
    };
    requestAnimationFrame(() => requestAnimationFrame(land));
    const id = setTimeout(() => setFlashKey(null), 2200);
    return () => {
      cancelled = true;
      release();
      clearTimeout(settle);
      clearTimeout(id);
      events.forEach((e) => removeEventListener(e, release));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [verses.data, target, surah, mode, asWarsh, warsh, keyNow]);

  // Track the ayah at the top of the viewport (indicator, last-read, progress line) and reading-focus chrome.
  useEffect(() => {
    if (!verses.data) return;
    let raf = 0;
    let saveTimer: ReturnType<typeof setTimeout>;
    let endTimer: ReturnType<typeof setTimeout> | undefined;
    const save = (whole: boolean) => {
      const key = useReaderUi.getState().visibleKey ?? `${surah}:1`;
      const v = verses.data![ayahOf(key) - 1];
      if (v) setLastRead({ surah, ayah: placeOf(key), juz: v.juz_number, page: v.page_number }, { [surah]: whole ? (warsh?.at(-1)?.at ?? verses.data!.length) : placeOf(key) });
    };
    let moved = false;
    const onScroll = (e?: Event) => {
      moved ||= !!e;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const h = document.documentElement;
        const p = h.scrollHeight > h.clientHeight ? h.scrollTop / (h.scrollHeight - h.clientHeight) : 0;
        if (progressRef.current) progressRef.current.style.transform = `scaleX(${p})`;
        // Just below the sticky bars (site header on desktop + reading toolbar), where J/K and links put an ayah.
        const css = getComputedStyle(h);
        const probe = (Number.parseFloat(css.getPropertyValue("--header-h")) || 0) + (Number.parseFloat(css.getPropertyValue("--toolbar-h")) || 0) + 24;
        // The end of its last ayah has been on screen for a moment: the surah is read, though a line above is "at the top".
        const end = allShownRef.current && landed.current === keyNow && [...document.querySelectorAll(`[data-key="${surah}:${verses.data!.length}"], [data-warsh="${warsh?.length}"]`)].at(-1)?.getBoundingClientRect().bottom;
        if (end && end > probe && end < innerHeight - 40) endTimer ??= setTimeout(() => save(true), moved ? 2000 : 8000);
        else endTimer = void clearTimeout(endTimer);
        let key: string | undefined = pinnedKey.current ?? undefined;
        if (!key)
          for (const x of [0.5, 0.3, 0.7]) {
            const el = document.elementFromPoint(innerWidth * x, probe)?.closest<HTMLElement>("[data-key]");
            if (el?.dataset.key) {
              key = el.dataset.key;
              break;
            }
          }
        if (!key)
          for (const el of document.querySelectorAll<HTMLElement>("article[data-key], [data-page] [data-key]")) {
            if (el.getBoundingClientRect().bottom > probe) {
              key = el.dataset.key;
              break;
            }
          }
        if (key && landed.current === keyNow) {
          const top = document.querySelector(`[data-key="${key}"]`)?.getBoundingClientRect().top;
          if (top != null) for (const k of [keyNow, pathNow]) seen.set(k, { key, top });
        }
        if (!key || key === useReaderUi.getState().visibleKey) return;
        useReaderUi.getState().set({ visibleKey: key });
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => save(false), 1200);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      clearTimeout(saveTimer);
      clearTimeout(endTimer);
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [verses.data, surah, setLastRead, mode, warsh, keyNow]);

  /* ---------- Follow the recitation (pauses 5 s after a manual scroll) ---------- */
  useEffect(() => {
    const manual = () => {
      lastManualScroll.current = Date.now();
      if (usePlayer.getState().status === "playing") setFollowPaused(true);
    };
    const onKey = (e: KeyboardEvent) => ["PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End"].includes(e.key) && manual();
    window.addEventListener("wheel", manual, { passive: true });
    window.addEventListener("touchmove", manual, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", manual);
      window.removeEventListener("touchmove", manual);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const scrollToPlaying = useCallback(() => {
    const el = recitedEl(surah);
    if (!el) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("reduce-motion");
    // Keep the recited ayah about 30% down the screen, and never under the app bar + reading toolbar.
    const css = getComputedStyle(document.documentElement);
    const bars = (Number.parseFloat(css.getPropertyValue("--header-h")) || 0) + (Number.parseFloat(css.getPropertyValue("--toolbar-h")) || 0);
    const top = el.getBoundingClientRect().top + scrollY - Math.max(bars + 12, innerHeight * 0.3);
    window.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
  }, [surah]);

  useEffect(() => {
    if (!s.autoFollow || playerSurah !== surah || !playerAyah || playerStatus !== "playing") {
      setOffscreen(false);
      return;
    }
    const el = recitedEl(surah);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const out = r.bottom < 80 || r.top > innerHeight - 120;
    if (Date.now() - lastManualScroll.current < 5000) {
      setOffscreen(out);
      return;
    }
    setFollowPaused(false);
    setOffscreen(false);
    if (out || r.top > innerHeight * 0.65) scrollToPlaying();
  }, [playerAyah, playerSurah, playerStatus, surah, s.autoFollow, scrollToPlaying]);

  // Following through layout changes: an option switched on or off, the other view, the tafsir panel, the page
  // coming back… all move the recited ayah without the reciter moving on, so re-align it whenever the page resizes
  // (never while the reader scrolls by hand or a linked ayah is pinned).
  const followPausedRef = useRef(followPaused);
  followPausedRef.current = followPaused;
  useEffect(() => {
    if (!s.autoFollow || !isThisPlaying) return;
    let raf = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const pl = usePlayer.getState();
        if (pl.status !== "playing" || followPausedRef.current || pinnedKey.current || Date.now() - lastManualScroll.current < 5000) return;
        const r = recitedEl(surah)?.getBoundingClientRect();
        if (r && (r.bottom < 80 || r.top > innerHeight - 120)) scrollToPlaying();
      });
    });
    ro.observe(document.body);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [s.autoFollow, isThisPlaying, surah, scrollToPlaying]);

  // Scrolled by hand while following is paused: offer "Back to current ayah" as soon as the recited ayah leaves the
  // screen, not only once the reciter reaches the next ayah (a long ayah can take minutes).
  useEffect(() => {
    if (!followPaused || !isThisPlaying) return;
    let raf = 0;
    const check = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = recitedEl(surah);
        const r = el?.getBoundingClientRect();
        setOffscreen(!r || r.bottom < 80 || r.top > innerHeight - 120);
      });
    };
    check();
    addEventListener("scroll", check, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("scroll", check);
    };
  }, [followPaused, isThisPlaying, surah]);

  // Auto-scroll for reading without audio: a steady pace until the end of the surah.
  useEffect(() => {
    if (!autoScrolling || !s.autoScrollSpeed) return;
    // The speeds are set for the default text size (32px): larger text moves faster, so the pace in lines holds.
    const pxPerSec = (s.autoScrollSpeed * s.quranSize) / 32;
    let last = performance.now();
    // Sub-pixel progress carried over: the browser drops a scrollBy() under one pixel, so at the slow speeds
    // (a quarter of a pixel a frame) the page never moved at all.
    let carry = 0;
    let raf = requestAnimationFrame(function step(now) {
      // A hidden tab or a long frame must not leap down the page when it comes back.
      const dt = Math.min(now - last, 100);
      last = now;
      carry += (pxPerSec * dt) / 1000;
      const px = Math.floor(carry);
      if (px >= 1) {
        carry -= px;
        scrollBy(0, px);
        // The end of the surah (every ayah rendered, bottom reached): stop rather than run on unseen.
        const bottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
        if (bottom && allShownRef.current) return setAutoScrolling(false);
      }
      raf = requestAnimationFrame(step);
    });
    // The reader takes over: a wheel, a drag (not a tap, so tapping a word keeps it going) or a scrolling key.
    const stop = () => setAutoScrolling(false);
    const onKey = (e: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "PageUp", "PageDown", "Home", "End", " ", "Escape", "j", "k"].includes(e.key)) stop();
    };
    addEventListener("wheel", stop, { passive: true });
    addEventListener("touchmove", stop, { passive: true });
    addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("wheel", stop);
      removeEventListener("touchmove", stop);
      removeEventListener("keydown", onKey);
    };
  }, [autoScrolling, s.autoScrollSpeed, s.quranSize]);
  // The recitation following the ayah moves the page itself: two things scrolling at once fight.
  useEffect(() => {
    if (s.autoFollow && isThisPlaying && playerStatus === "playing") setAutoScrolling(false);
  }, [s.autoFollow, isThisPlaying, playerStatus]);

  const scrollToAyah = useCallback(
    (a: number) => {
      if (!verses.data || a < 1 || a > verses.data.length) return;
      if (a > limit) setLimit(verses.data.length);
      requestAnimationFrame(() => document.querySelector(`[data-key="${surah}:${a}"]`)?.scrollIntoView({ block: "start" }));
    },
    [verses.data, surah, limit],
  );

  /* ---------- Play: keep the scroll position; offer "from here / from the start" ---------- */
  const startPlay = useCallback(() => {
    if (isThisPlaying) return toggle();
    // A whole-surah recording can only start at the beginning: no question to ask.
    if (!followsAyah(readingReciter(surah))) return void playSurah(surah, 1);
    const va = placeOf(useReaderUi.getState().visibleKey);
    const pref = useSettings.getState().playStart;
    if (va <= (warsh?.[0].to ?? 1) || pref === "visible") return void playSurah(surah, va);
    if (pref === "start") return void playSurah(surah, 1);
    setRememberChoice(false);
    setPlayChoice(va);
  }, [isThisPlaying, surah, warsh]);
  const choosePlay = (from: "visible" | "start") => {
    if (rememberChoice) useSettings.getState().set({ playStart: from });
    const a = from === "visible" ? (playChoice ?? 1) : 1;
    setPlayChoice(null);
    void playSurah(surah, a);
  };

  const copyAyah = useCallback(
    async (key: string) => {
      const v = verses.data?.[ayahOf(key) - 1];
      if (!v) return;
      if (warsh) {
        const w = warshAt(warsh, placeOf(key));
        await copyWarsh(w, name, n(w.ayah), t("reader.riwayaOf_warsh"));
      } else await navigator.clipboard.writeText(`${v.text_uthmani} [${name}: ${n(v.verse_number)}]`);
      toast(t("reader.copiedAyah"));
    },
    [verses.data, warsh, name, n, t],
  );

  /* ---------- Keyboard (RTL-aware arrows) ---------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.metaKey || e.ctrlKey || e.altKey || ["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return;
      if (document.querySelector('[role=dialog][aria-modal="true"]')) return;
      const vk = useReaderUi.getState().visibleKey ?? `${surah}:1`;
      const va = placeOf(vk);
      const nextKey = dir === "rtl" ? "ArrowLeft" : "ArrowRight";
      const prevKey = dir === "rtl" ? "ArrowRight" : "ArrowLeft";
      // A held key repeats: only moving between ayahs should; bookmark, tafsir, copy… act once per press.
      if (e.repeat && ![nextKey, prevKey, "j", "k"].includes(e.key)) return;
      // While this surah is recited, B / T / C act on the ayah being recited; otherwise on the one at the top.
      const pl = usePlayer.getState();
      const cur = pl.surah === surah && pl.status !== "idle" && pl.ayah ? `${surah}:${(warsh && pl.warshAyah && warsh[pl.warshAyah - 1]?.at) || pl.ayah}` : vk;
      // An ayah of Warsh can hold several of Hafs: on to the one after it.
      const step = (by: 1 | -1) => (!warsh ? va + by : (warsh[warsh.indexOf(warshAt(warsh, va)) + by]?.at ?? 0));
      if (e.key === nextKey || e.key === "j") scrollToAyah(step(1));
      else if (e.key === prevKey || e.key === "k") scrollToAyah(step(-1));
      else if (e.key === " " && !(e.target as HTMLElement)?.closest("button,a")) {
        e.preventDefault();
        startPlay();
      } else if (e.key === "b") {
        const was = useLibrary.getState().bookmarks.some((b) => b.key === cur);
        toggleBookmark(cur);
        toast(was ? t("reader.unbookmarked") : t("reader.bookmarked"));
      } else if (e.key === "t") ui.set({ tafsirRequest: cur });
      else if (e.key === "c") void copyAyah(cur);
      else if (e.key === "g") setJumpOpen(true);
      // "/" (the search palette) is handled once for every page, in Layout.
      else if (e.key === "?") setKeysOpen(true);
      else return;
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [surah, scrollToAyah, toggleBookmark, dir, t, ui, startPlay, copyAyah, warsh, asWarsh]);

  /* ---------- Taps on the text (word meanings are opt-in) ---------- */
  const onTextClick = (e: React.MouseEvent) => {
    if (!verses.data || s.hideText || !s.wordTap || asWarsh) return;
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-w]");
    const key = el?.closest<HTMLElement>("[data-key]")?.dataset.key;
    if (!el || !key) return;
    // Selecting text (to copy) isn't a tap.
    if (window.getSelection()?.toString().trim()) return;
    const v = verses.data[Number(key.split(":")[1]) - 1];
    if (!v) return;
    setWantMeanings(true);
    setWord({ verse: v, wordPos: Number(el.dataset.w), el });
  };

  const wordsIn = useCallback((a: number) => verses.data?.[a - 1]?.words.filter((w) => w.char_type_name === "word").length ?? 0, [verses.data]);
  const resolveAyah = useCallback(
    (key: string): AyahRef | null => {
      const i = ayahOf(key) - 1;
      const v = verses.data?.[i];
      if (!v) return null;
      const last = verses.data!.length;
      const end = { ayah: last, words: wordsIn(last) };
      const translatable = mode === "ayah";
      const translationOf = (from: number, to = from) => translations[0]?.texts?.slice(from - 1, to).join(" ") || undefined;
      if (warsh) {
        const w = warshPicked(warsh, placeOf(key));
        return { surah, ayah: w.ayah, key: `${surah}:${w.at}`, text: w.text, surahName: name, end, translation: translationOf(w.from, w.to), translatable, warsh: w };
      }
      return { surah, ayah: v.verse_number, key, text: v.text_uthmani, surahName: name, end, translation: translationOf(v.verse_number), translatable };
    },
    [verses.data, surah, name, translations, wordsIn, warsh, mode],
  );

  if (chapters.isError || verses.isError || (asWarsh && warshText.isError))
    return (
      <div className="page">
        <LoadErrorOrOffline
          onRetry={() => {
            void chapters.refetch();
            void verses.refetch();
            if (asWarsh) void warshText.refetch();
          }}
        />
      </div>
    );

  const visibleVerse = ui.visibleKey && verses.data ? verses.data[ayahOf(ui.visibleKey) - 1] : verses.data?.[0];
  const prev = surah > 1 ? chapters.data?.[surah - 2] : null;
  const next = surah < 114 ? chapters.data?.[surah] : null;
  const chName = (c: { name_arabic: string; name_simple: string }) => (lang === "ar" ? c.name_arabic : c.name_simple);
  const tafsirOpen = !!ui.tafsirKey;
  const imageWarsh = warsh && ui.imageKey ? warshPicked(warsh, placeOf(ui.imageKey)) : undefined;
  const playing = isThisPlaying && playerStatus === "playing";
  const pushedTafsir = (location.state as { tafsirPushed?: boolean } | null)?.tafsirPushed;

  const openBook = async () => {
    const a = asWarsh ? placeOf(ui.visibleKey) : (visibleVerse?.verse_number ?? 1);
    try {
      const page = await pageOfAyah(asWarsh ? "warsh" : "hafs", surah, a);
      navigate(`/mushaf/${page}`, { replace: true, state: { aim: `${surah}:${a}`, flash: a > 1 ? `${surah}:${a}` : undefined } });
    } catch {
      s.set({ readerMode: mode });
      toast(t("common.loadError"));
    }
  };
  openBookRef.current = openBook;
  const openMemo = () => {
    if (!s.hideText) s.set({ hideText: true });
    ui.set({ memoOpen: true });
  };
  // Memorization: one tap from the reader on every screen size. Pressed (plum tint) while the mode is on.
  const memoButton = (
    <span data-section="adhkar" className="inline-flex">
      <IconButton
        label={t("memo.title")}
        aria-pressed={s.hideText}
        className={s.hideText ? "bg-accent-tint !text-on-tint" : ""}
        onClick={openMemo}
      >
        <EyeOff {...ICON} />
      </IconButton>
    </span>
  );

  // Recite from the ayah on screen; what is hidden stays the reader's choice.
  const reciteHere = () => verses.data && recite({ surah, from: visibleVerse?.verse_number ?? 1, to: verses.data.length }, wordsIn(verses.data.length));
  const reciteButton = (
    <span data-section="adhkar" className="inline-flex">
      <IconButton label={t("recite.title")} aria-pressed={reciting} className={reciting ? "bg-accent-tint !text-on-tint" : ""} onClick={reciteHere}>
        <Mic {...ICON} />
      </IconButton>
    </span>
  );

  const playButton = (
    <Popover.Root open={playChoice != null} onOpenChange={(o) => !o && setPlayChoice(null)}>
      <Popover.Anchor asChild>
        <span className={slot ? "flex min-w-0 flex-1" : "inline-flex"}>
          {slot ? (
            <BarButton icon={playing ? Pause : Play} label={playing ? t("player.pause") : t("reader.listen")} pressed={playing} onClick={startPlay} />
          ) : desktop ? (
            <Button variant="ghost" size="sm" icon={playing ? <Pause size={18} strokeWidth={1.6} /> : <Play size={18} strokeWidth={1.6} />} onClick={startPlay}>
              {playing ? t("player.pause") : t("reader.listen")}
            </Button>
          ) : (
            <IconButton label={playing ? t("player.pause") : t("reader.playSurah")} onClick={startPlay}>
              {playing ? <Pause {...ICON} /> : <Play {...ICON} />}
            </IconButton>
          )}
        </span>
      </Popover.Anchor>
      <Popover.Portal>
        <Popover.Content align="end" sideOffset={6} collisionPadding={12} className={`${POPOVER} w-64`}>
          <p className="mb-2 text-[13px] text-muted">{t("reader.playFromWhere")}</p>
          <div className="grid gap-2">
            <Button variant="primary" onClick={() => choosePlay("visible")}>
              {t("reader.fromVisible", { n: n((warsh && playChoice ? warshAt(warsh, playChoice).ayah : playChoice) ?? 1) })}
            </Button>
            <Button onClick={() => choosePlay("start")}>{t("reader.fromStart")}</Button>
          </div>
          <label className="mt-3 flex cursor-pointer items-center gap-2 text-[14px] text-muted">
            <input type="checkbox" className="h-4 w-4 accent-[var(--accent)]" checked={rememberChoice} onChange={(e) => setRememberChoice(e.target.checked)} />
            {t("reader.remember")}
          </label>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );

  const visibleWarsh = warsh && visibleVerse && warshAt(warsh, placeOf(ui.visibleKey));
  const place = visibleWarsh ?? (visibleVerse && { juz: visibleVerse.juz_number, page: visibleVerse.page_number });
  const jumpLabel = place ? t("reader.juzPage", { juz: n(place.juz), page: n(place.page) }) : t("jump.title");
  // The surah as this text counts it.
  const counted = chapter && (warsh ? { ...chapter, verses_count: warsh.length, pages: [warsh[0].page, warsh[warsh.length - 1].page] as [number, number] } : chapter);

  const moreMenu = (
    <Dropdown.Root>
      <Dropdown.Trigger asChild>
        {slot ? (
          <BarButton icon={MoreHorizontal} label={t("reader.more")} />
        ) : (
          <IconButton label={t("reader.more")}>
            <MoreHorizontal {...ICON} />
          </IconButton>
        )}
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content align="end" sideOffset={4} collisionPadding={12} className={MENU}>
          {[
            { label: t("jump.open"), icon: Navigation, run: () => setJumpOpen(true) },
            // Phones have no reading toolbar: the choice of view is here (and in the display sheet).
            ...(slot
              ? [
                  mode === "ayah"
                    ? { label: t("reader.mushafMode"), icon: AlignJustify, run: () => s.set({ readerMode: "mushaf" }) }
                    : { label: t("reader.ayahMode"), icon: Rows3, run: () => s.set({ readerMode: "ayah" }) },
                ]
              : []),
            ...(slot ? [] : [{ label: t("recite.title"), icon: Mic, run: reciteHere }]),
            ...(slot ? [] : [{ label: t("reader.display"), icon: SlidersHorizontal, run: () => ui.set({ settingsOpen: true }) }]),
            ...(s.autoScrollSpeed > 0 ? [{ label: autoScrolling ? t("reader.stopScroll") : t("reader.startScroll"), icon: ChevronsDown, run: () => setAutoScrolling((x) => !x) }] : []),
          ].map((x) => (
            <Dropdown.Item key={x.label} onSelect={x.run} className={MENU_ITEM}>
              <x.icon size={18} strokeWidth={1.6} aria-hidden="true" />
              {x.label}
            </Dropdown.Item>
          ))}
          {chapter && (
            <div className="border-t border-rule px-2 pt-1">
              <SurahDownload surah={surah} surahName={name} labeled />
            </div>
          )}
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );

  return (
    // ≥1280px the tafsir opens as a split view: the text column (and header) make room instead of being covered.
    <div className="split-shift">
      {/* "سورة البقرة · مكتوبة كاملة بالتشكيل · رحيقنا": the phone app bar shows only the part before the first "·". */}
      {chapter && <title>{`${t("reader.surah")} ${name} · ${t("reader.titleTail")} · ${t("site.name")}`}</title>}
      {chapter && <meta name="description" content={t("reader.metaDescription", { name, count: chapter.verses_count, n: n(chapter.verses_count) })} />}
      <div
        ref={progressRef}
        className="fixed inset-x-0 top-[var(--header-h,0px)] z-30 h-[2px] origin-[var(--origin)] bg-accent md:start-[var(--rail-w)]"
        style={{ transform: "scaleX(0)", ["--origin" as string]: dir === "rtl" ? "right" : "left" }}
        aria-hidden="true"
      />

      {/* Header */}
      {/* The visible memorization state with a one-tap exit (desktop also shows it in the toolbar). */}
      <div className="pt-4 text-center lg:hidden">
        <MemoChip />
      </div>
      {/* The surah header (the preview): a centred Amiri title and a muted meta line. */}
      <header className="pt-5 pb-2 text-center sm:pt-12">
        <h1 className="font-display text-[38px] font-bold leading-tight text-text sm:text-[46px]">
          {chapter ? `${t("reader.surah")} ${lang === "ar" ? chapter.name_arabic : chapter.name_simple}` : <span className="skeleton inline-block h-12 w-48 align-middle" />}
        </h1>
        {counted && (
          <p className="mt-2 text-[15px] text-text-2">
            {[
              lang === "ar" ? counted.name_simple : counted.name_arabic,
              t(`index.${counted.revelation_place}`),
              t("index.ayahs", { count: counted.verses_count, n: n(counted.verses_count) }),
              verses.data?.[0] ? t("home.juz", { n: n(warsh?.[0].juz ?? verses.data[0].juz_number) }) : null,
              // Who chose Warsh always sees which text this is.
              s.riwaya === "warsh" ? t(asWarsh ? "reader.riwayaOf_warsh" : "reader.riwayaOf_hafs") : null,
            ]
              .filter(Boolean)
              .join(sep)}
          </p>
        )}
      </header>

      {/* Phones: the mushaf is one tap away, where the way back from it is over there. */}
      <AppBarActions>
        <IconButton label={t("mushaf.openHere")} onClick={() => s.set({ readerMode: "book" })}>
          <BookOpenText {...ICON} size={22} />
        </IconButton>
        <IconButton label={t("nav.search")} onClick={() => navigate("/search")}>
          <Search {...ICON} size={22} />
        </IconButton>
      </AppBarActions>
      {slot &&
        createPortal(
          <div role="toolbar" aria-label={t("reader.bar")} className="flex h-16">
            <BarButton icon={SlidersHorizontal} label={t("reader.display")} onClick={() => ui.set({ settingsOpen: true })} />
            <BarButton icon={EyeOff} label={t("reader.barMemo")} pressed={s.hideText} onClick={openMemo} />
            {playButton}
            <BarButton icon={Mic} label={t("reader.barRecite")} pressed={reciting} onClick={reciteHere} />
            {moreMenu}
          </div>,
          slot,
        )}

      {/* Sticky reading toolbar (desktop and tablets; phones use the app bar) */}
      {!slot && (
      <div ref={toolbarRef} className="sticky-bar z-10 mt-6">
        <div className="@container flex h-14 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <ModeSwitch value={s.readerMode} onChange={(v) => s.set({ readerMode: v })} />
            <button type="button" onClick={() => setJumpOpen(true)} className={buttonClass("ghost", "sm", "text-[13px] !text-muted underline decoration-line underline-offset-4 hover:!text-ink max-xl:hidden")} aria-label={`${t("jump.title")} — ${jumpLabel}`}>
              <Navigation size={14} strokeWidth={1.6} aria-hidden="true" />
              {jumpLabel}
            </button>
          </div>
          <div className="-me-2 flex shrink-0 items-center gap-1">
            {s.autoScrollSpeed > 0 && desktop && (
              <Button variant="ghost" size="sm" onClick={() => setAutoScrolling((x) => !x)}>
                {autoScrolling ? t("reader.stopScroll") : t("reader.startScroll")}
              </Button>
            )}
            <MemoChip className="max-lg:hidden" />
            {memoButton}
            {desktop && reciteButton}
            {playButton}
            {desktop ? (
              <>
                {/* Beside the tafsir panel the column is narrower than the screen: icon-only actions. */}
                {chapter && <SurahDownload surah={surah} surahName={name} labeled={large && !splitOpen} />}
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<SlidersHorizontal size={18} strokeWidth={1.6} />}
                  onClick={() => ui.set({ settingsOpen: true })}
                  aria-label={t("reader.display")}
                  title={large ? undefined : t("reader.display")}
                >
                  <span className={large && !splitOpen ? "" : "sr-only"}>{t("reader.display")}</span>
                </Button>
              </>
            ) : (
              moreMenu
            )}
            {desktop && (
              <IconButton label={t("keys.title")} onClick={() => setKeysOpen(true)} className="hidden lg:inline-flex">
                <Keyboard {...ICON} />
              </IconButton>
            )}
          </div>
        </div>
      </div>
      )}

      {/* Basmala: separate header for every surah except 1 (where it is ayah 1; Warsh doesn't count it) and 9 (none). */}
      {(chapter?.bismillah_pre || (warsh && surah === 1)) && (
        <p className="quran-text pt-8 text-center text-text" style={{ fontFamily: asWarsh ? WARSH_FONT : fontFamily, fontSize: s.quranSize }} lang="ar" dir="rtl">
          {(asWarsh ? warshText.data?.basmala : basmala.data?.text_uthmani) ?? " "}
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
      <div
        onClick={onTextClick}
        style={{ ["--ayah-size" as string]: `${s.quranSize}px`, ["--ayah-line" as string]: LINE_HEIGHT[s.lineSpacing ?? "normal"] }}
        className={s.wordTap && !s.hideText && !asWarsh ? "word-tap" : undefined}>
        {(verses.isPending || (asWarsh && !warsh)) && (
          <div aria-hidden="true">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="min-h-[160px] space-y-4 border-b border-border py-5">
                <div className="skeleton ms-auto h-8 w-[85%]" />
                <div className="skeleton ms-auto h-8 w-[55%]" />
              </div>
            ))}
          </div>
        )}
        {shownWarsh && chapter && <WarshView hide={hideText} translations={translations} verses={shownWarsh} surah={surah} mode={mode} flashAyah={flashKey || (tafsirOpen && ui.tafsirKey) ? Number((flashKey ?? ui.tafsirKey)!.split(":")[1]) : null} />}
        {!asWarsh && verses.data && chapter && mode === "ayah" && (
          <div>
            {shown!.map((v, i) => (
              <AyahBlock
                key={v.verse_key}
                verse={v}
                surah={surah}
                surahName={name}
                fontFamily={fontFamily}
                wordByWord={wordByWord}
                hideText={hideText}
                tajweedHtml={tajweed?.[v.verse_key]}
                flash={flashKey === v.verse_key || (tafsirOpen && ui.tafsirKey === v.verse_key)}
                translations={ayahTranslations?.[i] ?? NO_TEXTS}
              />
            ))}
          </div>
        )}
        {!asWarsh && verses.data && chapter && mode === "mushaf" && (
          <MushafView verses={shown!} surah={surah} fontFamily={fontFamily} fontSize={s.quranSize} flashKey={flashKey ?? (tafsirOpen ? ui.tafsirKey : null)} hideText={hideText} tajweed={tajweed} />
        )}
      </div>

      {/* End of surah: a quiet line, the next surah as the primary action, then previous / next. */}
      {verses.data && chapter && (
        <div className="mt-12 text-center">
          <p className="flex items-center gap-4 text-[14px] text-text-3">
            <span className="h-px flex-1 bg-border" />
            {t("reader.endOf", { name })}
            <span className="h-px flex-1 bg-border" />
          </p>
          {next && (
            <Link to={`/surah/${surah + 1}`} className={buttonClass("primary", "lg", "mt-6")}>
              {t("reader.nextName", { name: chName(next) })}
            </Link>
          )}
        </div>
      )}
      {verses.data && chapter && counted && <SurahFacts chapter={counted} title={`${t("reader.surah")} ${lang === "ar" ? chapter.name_arabic : chapter.name_simple}`} />}
      {verses.data && (
        <PrevNext
          label={t("reader.surahNav")}
          prev={prev && { to: `/surah/${surah - 1}`, caption: t("reader.prevSurah"), title: chName(prev) }}
          next={next && { to: `/surah/${surah + 1}`, caption: t("reader.nextSurah"), title: chName(next) }}
        />
      )}

      {/* Room under the last lines, so the review bar never covers them. */}
      {(inReview || reciteOpen) && <div aria-hidden="true" className="h-24" />}

      {/* While following is paused, offer a way back to the recited ayah (above the review bar when there is one). */}
      {followPaused && offscreen && isThisPlaying && (
        <div className="pointer-events-none fixed inset-x-0 z-40 flex justify-center" style={{ bottom: `calc(var(--dock-h, 0px) + ${inReview || reciteOpen ? 88 : 16}px)` }}>
          <Button
            variant="secondary"
            size="sm"
            className="surface pointer-events-auto bg-bg"
            icon={<CornerDownLeft size={16} strokeWidth={1.6} />}
            onClick={() => {
              lastManualScroll.current = 0;
              setFollowPaused(false);
              setOffscreen(false);
              scrollToPlaying();
            }}
          >
            {t("reader.backToCurrent")}
          </Button>
        </div>
      )}

      {chapter && (
        <>
          {!reciteOpen && <ReviewBar />}
          <WordPopover
            // Re-read the ayah so meanings that arrive after the tap show up in the open popover.
            target={word && verses.data ? { ...word, verse: verses.data[word.verse.verse_number - 1] ?? word.verse } : word}
            onClose={() => setWord(null)}
            surahName={name}
          />
          <AyahSheet resolve={resolveAyah} />
          <NoteDialog surahName={name} numberOf={warsh && ((key) => warshPicked(warsh, placeOf(key)).ayah)} />
          <ReaderSettings />
          <TranslationsSheet />
          <MemoSheet surah={surah} count={warsh?.length ?? chapter.verses_count} visibleAyah={visibleWarsh?.ayah ?? visibleVerse?.verse_number ?? 1} warsh={warsh} lastWord={wordsIn} />
          <JumpSheet open={jumpOpen} onOpenChange={setJumpOpen} surah={surah} ayah={visibleWarsh?.ayah ?? visibleVerse?.verse_number ?? 1} at={place} warsh={asWarsh ? warshText.data?.surahs : undefined} />
          <ShortcutsSheet open={keysOpen} onOpenChange={setKeysOpen} />
          <Suspense fallback={null}>
            {ui.tafsirKey && verses.data && <TafsirDrawer chapter={chapter} verses={verses.data} warsh={warsh} pushed={!!pushedTafsir} split={wide} />}
            {ui.imageKey && verses.data && <ImageDialog chapter={chapter} verses={verses.data} warsh={imageWarsh} oneToOne={!!imageWarsh && imageWarsh.from === imageWarsh.to && warshGroup(warsh!, imageWarsh.from).list.length === 1} />}
          </Suspense>
        </>
      )}
    </div>
  );
}
