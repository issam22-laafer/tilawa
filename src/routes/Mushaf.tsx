import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQueries } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import NotFound from "./NotFound";
import { Button } from "@/components/ui/Button";
import { IconButton, ICON } from "@/components/ui/IconButton";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";
import { ArrowLeft, ArrowRight, BookOpen, Keyboard, ChevronLeft, ChevronRight, CornerDownLeft, EyeOff, Flag, Mic, MoreHorizontal, Navigation, Pause, Play, RectangleVertical, Rows3, Search, SlidersHorizontal } from "lucide-react";
import { toast } from "@/components/ui/Toast";
import { useChrome, useGoBack } from "@/components/layout/nav";
import { AppBarActions } from "@/components/mobile/AppBarActions";
import { useLibrary } from "@/features/library/store";
import { useReadingFlag } from "@/features/library/useReadingFlag";
import { isReciting, open as recite, useRecite } from "@/features/recite/store";
import { currentKey, useReviewSession } from "@/features/library/reviewSession";
import * as Dropdown from "@/components/ui/dropdown";
import { MENU, MENU_ITEM } from "@/components/ui/menuStyle";
import { GradeButtons } from "@/features/quran/reader/GradeButtons";
import { MemoChip, MemoSheet } from "@/features/quran/reader/MemoSheet";
import { ALL, memoKeyOf, useMemoReveal } from "@/features/quran/reader/memo";
import { useShownRiwaya } from "@/features/quran/reader/place";
import { ReviewBar } from "@/features/quran/reader/ReviewBar";
import { SurahDownload } from "@/features/quran/reader/SurahDownload";
import { WordPopover } from "@/features/quran/reader/WordPopover";
import { held } from "@/lib/hold";
import { PAGE_WIDE, PageView, revealNext, stillHidden, widthFor } from "@/features/mushaf/PageView";
import { playSurah, readingReciter, toggle } from "@/features/player/engine";
import { followsAyah } from "@/features/player/follow";
import { usePlayer } from "@/features/player/store";
import { AyahSheet, type AyahRef } from "@/features/quran/reader/AyahActions";
import { BarButton } from "@/features/quran/reader/BarButton";
import { JumpSheet, ShortcutsSheet, type JumpTo } from "@/features/quran/reader/JumpSheet";
import { ModeSwitch } from "@/features/quran/reader/ModeSwitch";
import { NoteDialog } from "@/features/quran/reader/NoteDialog";
import { useReaderUi } from "@/features/quran/reader/readerUi";
import { ReaderSettings } from "@/features/quran/reader/ReaderSettings";
import { useSettings, type ReaderMode } from "@/features/settings/store";
import { useChapters, useChapterVerses } from "@/lib/api/quran";
import { useNumber } from "@/lib/format";
import { useFontReady } from "@/features/mushaf/useFontReady";
import { bookPage, firstAyah, isPlaced, pageOfAyah, pageOfJuz, PAGES, type BookPage, type PageAyah } from "@/lib/mushaf";
import { HAFS_FONT } from "@/lib/hafs";
import { lazyNow } from "@/lib/lazyNow";
import { useIsMobile } from "@/lib/useIsMobile";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { useKeepAwake } from "@/lib/useKeepAwake";
import { useWarsh, WARSH_FONT, warshAt, warshGroup } from "@/lib/warsh";

const TafsirDrawer = lazyNow(() => import("@/features/quran/reader/TafsirDrawer"));
const ImageDialog = lazyNow(() => import("@/features/image/ImageDialog"));

/** The arrows at the sides of the book, over it where the pages reach them. */
const TURN = "!absolute top-1/2 -translate-y-1/2 border border-border bg-surface shadow-[var(--shadow-1)]";
const TURN_ROOM = 60;
const HINT = "rahiquna-mushaf-hint";
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("reduce-motion");

/** /mushaf/:page — the whole mushaf as a book. Without a page: the ayah in ?at=2:255, or the last place read. */
export default function MushafRoute() {
  const { page } = useParams();
  if (!page) return <LastPage />;
  const p = Number(page);
  if (!/^\d+$/.test(page) || p < 1 || p > PAGES) return <NotFound />;
  return <Book page={p} />;
}

function LastPage() {
  const riwaya = useShownRiwaya();
  const [params] = useSearchParams();
  const asked = /^\d+:\d+(\.1)?$/.exec(params.get("at") ?? "")?.[0];
  const [to, setTo] = useState<number | null>(null);
  useEffect(() => {
    const { readingMark, lastRead } = useLibrary.getState();
    const [surah, ayah] = (asked ?? "").split(":").map(Number);
    const at = asked ? { surah, ayah } : (readingMark ?? lastRead);
    if (!at) return setTo(1);
    let live = true;
    pageOfAyah(riwaya, at.surah, at.ayah).then(
      (p) => live && setTo(p),
      () => live && setTo(1),
    );
    return () => {
      live = false;
    };
  }, [riwaya, asked]);
  const state = asked ? { aim: asked, flash: asked.endsWith(":1") ? undefined : asked } : undefined;
  return to ? <Navigate to={`/mushaf/${to}${params.get("memo") === "1" ? "?memo=1" : ""}`} replace state={state} /> : null;
}

function Book({ page: asked }: { page: number }) {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const mobile = useIsMobile();
  const { data: chapters } = useChapters();
  const riwaya = useShownRiwaya();
  const text = riwaya === "warsh" ? WARSH_FONT : HAFS_FONT;
  const font = useFontReady(text);
  const ui = useReaderUi();
  const full = useChrome((s) => s.full);
  const setFull = useCallback((v: boolean) => useChrome.setState({ full: v }), []);
  const [jumpOpen, setJumpOpen] = useState(false);
  const [keysOpen, setKeysOpen] = useState(false);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => setSlot(mobile ? document.getElementById("reading-bar") : null), [mobile]);
  useEffect(() => {
    useChrome.setState({ onTitle: () => setJumpOpen(true) });
    return () => useChrome.setState({ onTitle: null, full: false, sub: "" });
  }, []);
  // Phones: the page always has the whole screen and the bars come over it. They show for a moment when the mushaf
  // opens, so the way back is seen, then leave; a tap brings them, another (or turning the page) sends them away.
  const leaving = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    if (!mobile) return setFull(false);
    leaving.current = setTimeout(() => setFull(true), 2500);
    return () => clearTimeout(leaving.current);
  }, [mobile, setFull]);
  const showBars = (show: boolean) => {
    clearTimeout(leaving.current);
    setFull(!show);
  };
  useKeepAwake(true);

  /* ---------- The book: a row of pages (or of facing pairs) that snaps to one ---------- */
  const [page, setPage] = useState(asked);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const scroller = useRef<HTMLDivElement>(null);
  // Two pages side by side where both stay readable; a phone on its side shows one, large, that scrolls.
  const canSpread = box.w >= 720 && box.w > box.h && box.h >= 480;
  const twoPages = useSettings((s) => s.bookPages === 2);
  const spread = canSpread && (mobile || twoPages);
  const slots = spread ? PAGES / 2 : PAGES;
  const slotOf = useCallback((p: number) => (spread ? Math.ceil(p / 2) - 1 : p - 1), [spread]);
  const at = slotOf(page);
  const pageRef = useRef(page);
  pageRef.current = page;
  const ready = !!box.w && font && !!chapters;

  // Measured before the first paint, and again when the phone turns.
  useLayoutEffect(() => {
    const el = scroller.current!;
    const apply = () => setBox((b) => (b.w === el.clientWidth && b.h === el.clientHeight ? b : { w: el.clientWidth, h: el.clientHeight }));
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const scrollToSlot = useCallback((i: number, smooth: boolean) => {
    const el = scroller.current!;
    // Right to left, whatever the interface: the next page is on the left.
    el.scrollTo({ left: -(i * el.scrollWidth) / el.childElementCount, behavior: smooth ? "smooth" : "instant" });
  }, []);
  useLayoutEffect(() => {
    if (box.w) scrollToSlot(slotOf(pageRef.current), false);
  }, [box.w, slots, slotOf, scrollToSlot]);

  const turnTo = useCallback(
    (p: number) => {
      if (p < 1 || p > PAGES) return;
      const from = slotOf(pageRef.current);
      const to = slotOf(p);
      if (from !== to) scrollToSlot(to, Math.abs(from - to) === 1 && !still());
      setPage(p);
    },
    [slotOf, scrollToSlot],
  );
  const onScroll = () => {
    const el = scroller.current!;
    if (!box.w || el.clientWidth !== box.w) return; // being resized: put back in place by the effect above
    const i = Math.min(slots - 1, Math.max(0, Math.round((-el.scrollLeft * el.childElementCount) / el.scrollWidth)));
    if (i !== slotOf(pageRef.current)) {
      setPage(spread ? i * 2 + 1 : i + 1);
      byHand.current = Date.now();
      if (mobile) showBars(false);
    }
  };
  /** When the reader last turned a page, by a swipe or a key. */
  const byHand = useRef(0);
  const step = useCallback(
    (by: 1 | -1) => {
      byHand.current = Date.now();
      turnTo(spread ? (slotOf(pageRef.current) + by) * 2 + 1 : pageRef.current + by);
    },
    [spread, slotOf, turnTo],
  );

  // The address follows the page (Back leaves the book, a reload stays on it), but not under an open sheet, which
  // holds a history entry of its own.
  const urlPage = useRef(asked);
  useEffect(() => {
    if (urlPage.current !== asked) {
      urlPage.current = asked;
      if (asked !== pageRef.current) turnTo(asked);
    }
  }, [asked, turnTo]);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const sync = () => {
      if (urlPage.current === page) return;
      if ((history.state as { sheet?: number } | null)?.sheet != null || new URLSearchParams(window.location.search).has("tafsir")) timer = setTimeout(sync, 600);
      else {
        urlPage.current = page;
        navigate(`/mushaf/${page}`, { replace: true, state: { keepScroll: true } });
      }
    };
    timer = setTimeout(sync, 350);
    return () => clearTimeout(timer);
  }, [page, navigate]);

  /* ---------- Pages around the open one ---------- */
  const near = useMemo(() => {
    const list: number[] = [];
    for (let i = Math.max(0, at - 2); i <= Math.min(slots - 1, at + 2); i++) list.push(...(spread ? [i * 2 + 1, i * 2 + 2] : [i + 1]));
    return list;
  }, [at, slots, spread]);
  const queries = useQueries({
    queries: near.map((p) => bookPage(p, riwaya)),
  });
  const pages = new Map(near.map((p, i) => [p, queries[i]]));
  const shown = (spread ? [at * 2 + 1, at * 2 + 2] : [page]).map((p) => pages.get(p)?.data).filter((x): x is BookPage => !!x);
  const open = shown.find((x) => x.page === page) ?? shown[0];
  // The place meant by the reader: the ayah they came for while its page is open, else the first that begins there.
  // A surah often starts in the middle of a page: opening it is not opening the one before.
  const [aim, setAim] = useState(() => (location.state as { aim?: string } | null)?.aim ?? null);
  const placeOn = (p: BookPage) => {
    const [s, a] = (aim ?? "").split(":").map(Number);
    return (aim && shown.flatMap((x) => x.ayahs).find((x) => x.surah === s && isPlaced(x, a) && x.begins)) || firstAyah(p);
  };
  const here = open && placeOn(open);
  const names = useMemo(() => {
    const arabic = (s: number) => chapters?.[s - 1]?.name_arabic ?? "";
    return { arabic, shown: (s: number) => (lang === "ar" ? `سورة ${arabic(s)}` : (chapters?.[s - 1]?.name_simple ?? "")) };
  }, [chapters, lang]);
  const nameOf = (s: number) => (lang === "ar" ? names.arabic(s) : (chapters?.[s - 1]?.name_simple ?? ""));

  // Another riwayah has other pages: stay at the same ayah.
  const anchor = useRef<{ surah: number; at: number } | null>(null);
  const inRiwaya = useRef(riwaya);
  const moving = useRef(false);
  useEffect(() => {
    if (inRiwaya.current === riwaya) return;
    inRiwaya.current = riwaya;
    const a = anchor.current;
    if (!a) return;
    moving.current = true;
    void pageOfAyah(riwaya, a.surah, a.at)
      .then(turnTo, () => {})
      .finally(() => (moving.current = false));
  }, [riwaya, turnTo]);
  useEffect(() => {
    if (open && !moving.current) anchor.current = placeOn(open);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // The last place read, once a page has been open for a moment.
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      const a = placeOn(open);
      const reached: Record<number, number> = {};
      for (const p of shown) for (const x of p.ayahs) if (x.ends) reached[x.surah] = x.to;
      reached[a.surah] ??= a.from;
      useLibrary.getState().setLastRead({ surah: a.surah, ayah: a.at, juz: open.juz, page: open.page, book: true }, reached);
    }, 1500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, aim]);

  /* ---------- An ayah to point out: after a jump, or from the surah's own page ---------- */
  const [flash, setFlash] = useState<string | null>(null);
  const point = useCallback((key: string) => (setFlash(key), setAim(key)), []);
  const asksFlash = (location.state as { flash?: string } | null)?.flash;
  useEffect(() => {
    if (!asksFlash) return;
    if (asked !== pageRef.current) turnTo(asked);
    point(asksFlash);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asksFlash, point, location.key]);
  useEffect(() => {
    if (!flash || !open) return;
    const timer = setTimeout(() => setFlash(null), 2600);
    return () => clearTimeout(timer);
  }, [flash, open]);
  // `flash` is a Hafs key; the page marks its own ayah.
  const onScreen = (key: string) => {
    const [s, a] = key.split(":").map(Number);
    const all = shown.flatMap((p) => p.ayahs);
    return all.find((x) => x.surah === s && isPlaced(x, a)) ?? all.find((x) => x.surah === s && x.to >= a);
  };
  const flashId = useMemo(() => {
    return (flash && onScreen(flash)?.id) ?? null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flash, open]);
  const jump = async (to: JumpTo) => {
    byHand.current = Date.now();
    if ("page" in to) return turnTo(to.page);
    if ("juz" in to) {
      const j = await pageOfJuz(riwaya, to.juz);
      turnTo(j.page);
      return point(j.key);
    }
    turnTo(await pageOfAyah(riwaya, to.surah, to.ayah));
    point(`${to.surah}:${to.ayah}`);
  };

  /* ---------- Listening: the book turns its pages with the recitation ---------- */
  const status = usePlayer((s) => s.status);
  const heard = usePlayer((s) => (s.surah && s.ayah && s.status !== "idle" ? `${s.surah}:${s.ayah}:${s.word ?? ""}:${s.warshAyah ?? ""}` : ""));
  // Tasmee' by voice turns them too, with the word being said.
  const reciting = useRecite(isReciting);
  const said = useRecite((s) => (isReciting(s) && s.range && s.cursor ? `${s.range.surah}:${s.cursor.ayah}:${s.cursor.word}:` : ""));
  const place = reciting ? said : heard;
  const loaded = usePlayer((s) => s.surah != null && s.status !== "idle");
  const autoFollow = useSettings((s) => s.autoFollow);
  const [recited, setRecited] = useState<number | null>(null);
  useEffect(() => {
    if (!place) return setRecited(null);
    const [s, a, w, wa] = place.split(":").map(Number);
    let live = true;
    void pageOfAyah(riwaya, s, a, { word: wa ? null : w, warshAyah: wa }).then(
      (p) => live && setRecited(p),
      () => {},
    );
    return () => {
      live = false;
    };
  }, [place, riwaya]);
  const onRecited = recited != null && slotOf(recited) === at;
  // Following stops when the reader turns away from the page being recited, and goes on when back on it.
  const [following, setFollowing] = useState(false);
  useEffect(() => {
    if (onRecited) setFollowing(true);
    else if (Date.now() - byHand.current < 1500) setFollowing(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onRecited, at]);
  useEffect(() => {
    if (recited == null) return;
    if (following && autoFollow && (status === "playing" || reciting) && Date.now() - byHand.current >= 1500 && slotOf(recited) !== slotOf(pageRef.current)) turnTo(recited);
  }, [recited, following, autoFollow, status, reciting, slotOf, turnTo]);
  // A page too tall for the screen (a phone on its side) scrolls: along with the word, and to an ayah that was asked for.
  const bring = useCallback((find: string, always = false) => {
    const page = scroller.current?.querySelector<HTMLElement>("article:not([inert])");
    if (!page || page.scrollHeight <= page.clientHeight + 4) return;
    const el = page.querySelector(find);
    if (!el) return;
    const { top, bottom } = el.getClientRects()[0] ?? el.getBoundingClientRect();
    if (!always && top > 8 && bottom < innerHeight * 0.75) return;
    page.scrollBy({ top: top - innerHeight * 0.25, behavior: still() ? "auto" : "smooth" });
  }, []);
  const scrolledAt = useRef(0);
  useEffect(() => {
    if (!place || !onRecited || !autoFollow || Date.now() - scrolledAt.current < 5000) return;
    const word = place.split(":")[2];
    const timer = setTimeout(() => bring(word ? `[data-now] [data-w="${word}"]` : "[data-now]"), 60);
    return () => clearTimeout(timer);
  }, [place, onRecited, autoFollow, bring]);
  useEffect(() => {
    if (!flashId) return;
    const timer = setTimeout(() => bring(`[data-ayah="${flashId}"]`), 80);
    return () => clearTimeout(timer);
  }, [flashId, bring]);

  const playing = status === "playing";
  const listen = useCallback(() => {
    if (loaded && (onRecited || recited == null)) return toggle();
    if (!here) return;
    const a = here;
    setFollowing(true);
    // The page is read along with the recitation: the bars and the player leave it.
    if (mobile) setFull(true);
    const whole = !followsAyah(readingReciter(a.surah));
    void playSurah(a.surah, whole ? 1 : a.from, { warshAyah: riwaya === "warsh" && !whole ? a.ayah : null });
  }, [loaded, onRecited, recited, here, riwaya, mobile, setFull]);
  const active = playing && (onRecited || recited == null);

  /* ---------- Memorization, reviews and tasmee' by voice, on the page itself ---------- */
  const hide = useSettings((s) => s.hideText);
  const selfCheck = useSettings((s) => s.memoSelfCheck);
  const inReview = useReviewSession((s) => s.queue.length > 0);
  const reciteOpen = useRecite((s) => s.status !== "off" && s.status !== "intro");
  // Their bar takes the foot of the page.
  const barOpen = inReview || reciteOpen;
  /** The one under review, when it is on screen, and whether it has yet to be shown. */
  const askedKey = useReviewSession(currentKey);
  const underReview = (askedKey && onScreen(askedKey)) || null;
  const askedPage = underReview && shown.find((p) => p.ayahs.includes(underReview));
  const askedShown = useMemoReveal((s) => (underReview ? (s.shown[memoKeyOf(underReview, riwaya === "warsh")] ?? 0) : 0));
  const showAsked =
    hide && underReview && askedPage && askedPage.warsh === (riwaya === "warsh")
      ? () => {
          useMemoReveal.getState().reveal(memoKeyOf(underReview, askedPage.warsh), ALL);
          onShown(underReview, true);
        }
      : undefined;
  /** The ayah that was just shown to its end: how was it? */
  const [toGrade, setToGrade] = useState<PageAyah | null>(null);
  useEffect(() => setToGrade(null), [page, hide, riwaya]);
  const openMemo = () => {
    useSettings.getState().set({ hideText: true });
    ui.set({ memoOpen: true, memoFrom: null });
  };
  // ?memo=1 (Home, the menus of the lists) turns it on and opens its panel.
  useEffect(() => {
    if (params.get("memo") !== "1") return;
    openMemo();
    navigate(`/mushaf/${pageRef.current}`, { replace: true, state: location.state });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);
  const onShown = (a: PageAyah, whole: boolean) => {
    if (mobile) showBars(false);
    setToGrade(whole && (selfCheck || inReview) ? a : null);
  };
  const onReveal = () => {
    const data = pages.get(pageRef.current)?.data;
    if (!data) return;
    const a = revealNext(data);
    if (a) return onShown(a, a.ends);
    useMemoReveal.getState().reset();
    setToGrade(null);
  };
  const gradeRow = hide && toGrade && <GradeButtons verseKey={`${toGrade.surah}:${toGrade.from}`} to={toGrade.to} label={n(toGrade.ayah)} onDone={() => setToGrade(null)} />;

  /* ---------- The meaning of a word, with that option on ---------- */
  const wordTap = useSettings((s) => s.wordTap) && riwaya === "hafs" && !hide && !reciteOpen;
  const [word, setWord] = useState<{ surah: number; ayah: number; pos: number; el: HTMLElement } | null>(null);
  const wordVerse = useChapterVerses(word?.surah ?? null).data?.[(word?.ayah ?? 1) - 1];

  /* ---------- The reader's flag: this page ---------- */
  const { flag: mark, put } = useReadingFlag();
  const marked = !!mark && shown.some((p) => p.ayahs.some((a) => a.begins && a.surah === mark.surah && isPlaced(a, mark.ayah)));
  const markPage = () => {
    if (!here) return;
    const a = here;
    put(marked ? null : { surah: a.surah, ayah: a.at }, `${nameOf(a.surah)} · ${t("mushaf.pageN", { n: n(page) })}`);
  };

  /* ---------- One ayah: actions, tafsir (in the address: Back closes it), note, image ---------- */
  const resolve = useCallback(
    (key: string): AyahRef | null => {
      const pick = useReaderUi.getState().warshPick;
      const all = [...pages.values()].flatMap((q) => q.data?.ayahs ?? []);
      const a = all.find((x) => x.key === key && (riwaya === "hafs" || pick == null || x.ayah === pick));
      if (!a) return null;
      const count = chapters?.[a.surah - 1]?.verses_count ?? a.to;
      return {
        surah: a.surah,
        ayah: a.ayah,
        key: a.key,
        text: a.text,
        surahName: nameOf(a.surah),
        end: { ayah: count, words: 0 },
        translatable: false,
        warsh: riwaya === "warsh" ? { ayah: a.ayah, text: a.text, page, juz: 0, from: a.from, to: a.to, at: a.at } : undefined,
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pages, riwaya, chapters, lang],
  );
  const tafsirKey = /^\d+:\d+$/.test(params.get("tafsir") ?? "") ? params.get("tafsir") : null;
  useEffect(() => {
    ui.set({ tafsirKey });
    if (tafsirKey) setFlash(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tafsirKey]);
  useEffect(() => {
    if (!ui.tafsirRequest) return;
    const key = ui.tafsirRequest;
    ui.set({ tafsirRequest: null });
    navigate(`/mushaf/${pageRef.current}?tafsir=${key}`, { state: { tafsirPushed: true, keepScroll: true } });
  }, [ui.tafsirRequest, navigate, ui]);
  useEffect(() => {
    ui.set({ sheet: null });
    return () => useReaderUi.getState().set({ sheet: null, tafsirKey: null, noteKey: null, imageKey: null, memoOpen: false, memoFrom: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const wide = useMediaQuery("(min-width: 1280px)");
  const splitOpen = wide && !mobile && !!tafsirKey;
  // On a page taller than the window, the ayah whose tafsir is open comes into view.
  useEffect(() => {
    const id = tafsirKey && onScreen(tafsirKey)?.id;
    if (!id) return;
    const timer = setTimeout(() => bring(`[data-ayah="${id}"]`), 80);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tafsirKey, open, bring]);
  const one = tafsirKey ?? ui.imageKey ?? ui.noteKey;
  const oneSurah = one ? Number(one.split(":")[0]) : null;
  const oneVerses = useChapterVerses(ui.noteKey === one ? null : oneSurah);
  const warshAll = useWarsh(riwaya === "warsh");
  const hereWarsh = here && riwaya === "warsh" ? warshAll.data?.surahs[here.surah - 1] : undefined;
  const oneWarsh = oneSurah && riwaya === "warsh" ? warshAll.data?.surahs[oneSurah - 1] : undefined;
  const oneChapter = oneSurah ? chapters?.[oneSurah - 1] : undefined;
  const pickWarsh = (key: string) => {
    const a = Number(key.split(":")[1]);
    const p = oneWarsh?.[(ui.warshPick ?? 0) - 1];
    return oneWarsh && (p && p.from <= a && p.to >= a ? p : warshAt(oneWarsh, a));
  };
  const imageWarsh = ui.imageKey ? pickWarsh(ui.imageKey) : undefined;
  const pageIn = (a: number) => (oneWarsh ? warshAt(oneWarsh, a).page : (oneVerses.data?.[Math.floor(a) - 1]?.page_number ?? page));

  /* ---------- Keyboard: the left arrow is the next page, as the book opens ---------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || ["INPUT", "TEXTAREA", "SELECT"].includes(el?.tagName) || document.querySelector('[role=dialog][aria-modal="true"]')) return;
      if (e.key === "ArrowLeft" || e.key === "PageDown") step(1);
      else if (e.key === "ArrowRight" || e.key === "PageUp") step(-1);
      else if (e.key === "ArrowDown" || e.key === "ArrowUp") scroller.current?.querySelector("article:not([inert])")?.scrollBy({ top: e.key === "ArrowDown" ? 120 : -120, behavior: still() ? "auto" : "smooth" });
      else if (e.key === "g") setJumpOpen(true);
      else if (e.key === "?") setKeysOpen(true);
      else if (e.key === " " && !el?.closest("button,a")) listen();
      else return;
      e.preventDefault();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [step, listen]);

  /* ---------- The mouse wheel: down the page when it is taller than the window, then to the next one ---------- */
  const wheel = useRef({ sum: 0, last: 0, turned: 0, spent: false });
  useEffect(() => {
    const el = scroller.current;
    if (mobile || !el) return;
    const onWheel = (e: WheelEvent) => {
      // Sideways (a touchpad) is the row's own scrolling; with Ctrl it is a zoom.
      if (e.ctrlKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
      const w = wheel.current;
      const now = Date.now();
      const by = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
      // One gesture does one thing, scroll or turn: a touchpad goes on sending for a while. A wheel that keeps
      // turning, whose steps don't fade away, goes on through the pages.
      if (now - w.last > 160 || (w.turned && now - w.turned > 700 && Math.abs(by) >= 90)) Object.assign(w, { sum: 0, turned: 0, spent: false });
      w.last = now;
      const tall = el.querySelector("article:not([inert])");
      const left = !tall ? 0 : by > 0 ? tall.scrollHeight - tall.clientHeight - tall.scrollTop : tall.scrollTop;
      if (left > 2 && !w.turned) return void (w.spent = true);
      e.preventDefault();
      if (w.spent) return;
      w.sum += by;
      if (Math.abs(w.sum) < 40) return;
      step(w.sum > 0 ? 1 : -1);
      Object.assign(w, { turned: now, spent: true });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [mobile, step]);

  // Said once: nothing on the page shows that an ayah can be held.
  useEffect(() => {
    if (!open || localStorage.getItem(HINT)) return;
    const timer = setTimeout(() => {
      localStorage.setItem(HINT, "1");
      toast(t(mobile ? "mushaf.hintTouch" : "mushaf.hintMouse"), { duration: 7000 });
    }, 1200);
    return () => clearTimeout(timer);
  }, [open, mobile, t]);

  // The other view of this place takes the page's place: Back leaves them both.
  const bySurah = (mode?: ReaderMode) => {
    if (mode === "book") return;
    if (mode || useSettings.getState().readerMode === "book") useSettings.getState().set({ readerMode: mode ?? "ayah" });
    if (here) navigate(`/surah/${here.surah}/${here.at}`, { replace: true });
  };
  const reciteHere = () => here && recite({ surah: here.surah, from: here.from, to: chapters?.[here.surah - 1]?.verses_count ?? here.to }, 0);
  const goBack = useGoBack();
  const rtl = document.documentElement.dir === "rtl";
  const placeLabel = open ? t("reader.juzPage", { juz: n(open.juz), page: n(page) }) : "";
  const barLabel = placeLabel && t("reader.juzPageOf", { place: placeLabel, riwaya: t(riwaya === "warsh" ? "reader.short_warsh" : "reader.short_hafs") });
  useEffect(() => useChrome.setState({ sub: barLabel }), [barLabel]);
  // Computers: as wide as the height allows; alone in a low window, wider and scrolled rather than too small.
  // The arrows keep the sides: they never stand on the text.
  const fits = widthFor(box.h);
  const room = box.w - 2 * TURN_ROOM;
  const pageWidth = mobile ? box.w / (spread ? 2 : 1) : spread ? Math.min(room / 2, fits) : Math.min(room, fits >= 600 ? fits : PAGE_WIDE);

  const away = recited != null && !onRecited && (playing || reciting);
  const backToRecited = (cls?: string) => (
    <Button variant="tonal" className={cls} icon={<CornerDownLeft />} onClick={() => ((byHand.current = 0), setFollowing(true), turnTo(recited!))}>
      {t("reader.backToCurrent")}
    </Button>
  );
  // In place of the buttons at the foot of a phone's page.
  const awayRow = (
    <div className="flex w-full items-center justify-center gap-2">
      <IconButton label={t("player.pause")} onClick={toggle}>
        <Pause fill="currentColor" />
      </IconButton>
      {backToRecited()}
    </div>
  );

  // The same functions at every render, so that a page is drawn again only for what it shows.
  const now = useRef({ markPage, listen, onShown, onReveal });
  now.current = { markPage, listen, onShown, onReveal };
  const buttons = useMemo(
    () => ({
      onFlag: () => now.current.markPage(),
      // Of the recitation that is open, wherever it is.
      onListen: toggle,
      onShown: (a: PageAyah, whole: boolean) => now.current.onShown(a, whole),
      onReveal: () => now.current.onReveal(),
      onJump: () => setJumpOpen(true),
      onMenu: () => {
        clearTimeout(leaving.current);
        setFull(false);
      },
    }),
    [setFull],
  );
  const onWord = useCallback((a: PageAyah, pos: number, el: HTMLElement) => setWord({ surah: a.surah, ayah: a.ayah, pos, el }), []);

  const book = (
    <div
      ref={scroller}
      dir="rtl"
      role="group"
      aria-roledescription={t("mushaf.title")}
      aria-label={placeLabel}
      onScroll={onScroll}
      onTouchMove={() => (scrolledAt.current = Date.now())}
      // A tap on the page (not on a number, nor the end of a hold) gives it the whole screen, or brings the bars back.
      onClick={(e) => mobile && !(e.target as HTMLElement).closest("button,a") && Date.now() - held.at > 700 && showBars(full)}
      className="book flex h-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain select-none"
    >
      {Array.from({ length: slots }, (_, i) => {
        const close = Math.abs(i - at) <= 2;
        const list = spread ? [i * 2 + 1, i * 2 + 2] : [i + 1];
        return (
          <div key={i} className="flex h-full w-full shrink-0 snap-center snap-always justify-center">
            {close &&
              ready &&
              list.map((p) => {
                const q = pages.get(p);
                if (q?.isError)
                  return (
                    <div key={p} className="self-center p-4" style={{ width: pageWidth }}>
                      <LoadErrorOrOffline onRetry={() => void q.refetch()} />
                    </div>
                  );
                if (!q?.data) return <div key={p} className="h-full bg-surface" style={{ width: pageWidth }} aria-hidden="true" />;
                return (
                  <div key={p} className={spread ? "h-full" : "h-full w-full"} style={spread ? { width: pageWidth } : undefined}>
                    <PageView data={q.data} names={names} family={text} width={pageWidth} height={box.h} spread={spread} bare={mobile} flash={i === at ? flashId : null} asked={i === at ? (underReview?.id ?? null) : null} live={i === at} reserve={mobile && barOpen ? 84 : 0} over={i === at && p === page && mobile && !barOpen ? gradeRow || (away && full && awayRow) : null} onWord={wordTap ? onWord : undefined} {...buttons} />
                  </div>
                );
              })}
          </div>
        );
      })}
    </div>
  );

  return (
    <>
      <title>{`${here ? names.shown(here.surah) : t("mushaf.title")} · ${placeLabel || t("mushaf.subtitle")} · ${t("site.name")}`}</title>
      <meta name="description" content={t("mushaf.metaDescription", { n: n(PAGES) })} />
      <h1 className="sr-only">{t("mushaf.title")}</h1>

      {mobile ? (
        <>
          <AppBarActions>
            <IconButton label={t("mushaf.bySurah")} onClick={() => bySurah()}>
              <Rows3 {...ICON} size={22} />
            </IconButton>
            <IconButton label={t("reader.display")} onClick={() => ui.set({ settingsOpen: true })}>
              <SlidersHorizontal {...ICON} size={22} />
            </IconButton>
          </AppBarActions>
          <div className="fixed inset-0 z-10 bg-surface pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
            {/* For keyboards and screen readers, whose taps don't reach the page itself. */}
            {full && (
              <button type="button" className="sr-only" onClick={() => showBars(true)}>
                {t("mushaf.showBars")}
              </button>
            )}
            {book}
          </div>
          {/* The visible state of the memorization, with its way out: it comes and goes with the bars. */}
          {hide && !full && (
            <div className="pointer-events-none fixed inset-x-0 top-[calc(var(--header-h,64px)+8px)] z-20 flex justify-center">
              <MemoChip className="pointer-events-auto shadow-[var(--shadow-2)]" />
            </div>
          )}
        </>
      ) : (
        // Beside the tafsir, on a wide screen, the book makes room for it.
        <div className="flex h-full flex-col" style={splitOpen ? { marginInlineEnd: 440 } : undefined}>
          <div role="toolbar" aria-label={t("reader.bar")} className="@container flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border bg-bg px-3">
            <div className="flex min-w-0 items-center gap-1">
              <IconButton label={t("mobile.back")} onClick={goBack}>
                {rtl ? <ArrowRight {...ICON} /> : <ArrowLeft {...ICON} />}
              </IconButton>
              <span className="shrink-0">
                <ModeSwitch value="book" onChange={bySurah} />
              </span>
              <button
                type="button"
                onClick={() => setJumpOpen(true)}
                className="press flex h-11 min-w-0 items-center gap-2 rounded-full px-3 text-[15px] hover:bg-accent-tint hover:text-on-tint"
                aria-label={`${t("jump.title")} — ${placeLabel}`}
              >
                <Navigation size={16} strokeWidth={1.6} className="shrink-0 text-accent" aria-hidden="true" />
                <span className="truncate font-medium">{here && names.shown(here.surah)}</span>
                <span className="truncate text-[13px] text-muted @max-[1100px]:hidden">{barLabel}</span>
              </button>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <MemoChip className="@max-[1100px]:hidden" />
              <span data-section="adhkar" className="inline-flex">
                <IconButton label={t("memo.title")} aria-pressed={hide} onClick={openMemo}>
                  <EyeOff {...ICON} />
                </IconButton>
                <IconButton label={t("recite.title")} aria-pressed={reciting} onClick={reciteHere}>
                  <Mic {...ICON} />
                </IconButton>
              </span>
              <IconButton label={t(marked ? "reader.unmark" : "mushaf.markPage")} aria-pressed={marked} onClick={markPage}>
                <Flag {...ICON} fill={marked ? "currentColor" : "none"} />
              </IconButton>
              {canSpread && (
                <IconButton label={t(twoPages ? "mushaf.onePage" : "mushaf.twoPages")} onClick={() => useSettings.getState().set({ bookPages: twoPages ? 1 : 2 })}>
                  {twoPages ? <RectangleVertical {...ICON} /> : <BookOpen {...ICON} />}
                </IconButton>
              )}
              <IconButton label={t("reader.display")} onClick={() => ui.set({ settingsOpen: true })}>
                <SlidersHorizontal {...ICON} />
              </IconButton>
              <IconButton label={t("keys.title")} onClick={() => setKeysOpen(true)} className="@max-[1000px]:hidden">
                <Keyboard {...ICON} />
              </IconButton>
              <Button variant="primary" className="ms-2" icon={active ? <Pause fill="currentColor" /> : <Play fill="currentColor" />} onClick={listen}>
                {active ? t("player.pause") : t("reader.listen")}
              </Button>
            </div>
          </div>
          <div className="relative min-h-0 flex-1" dir="rtl">
            {/* The self-check and the bars of a review or a tasmee' stand under the pages, not on their last line. */}
            <div className="absolute inset-x-0 top-0" style={{ bottom: hide || barOpen ? 76 : 0 }}>
              {book}
            </div>
            {/* The way the pages turn is the book's, not the interface's. */}
            <IconButton label={t("mushaf.prev")} disabled={at === 0} onClick={() => step(-1)} className={`${TURN} right-3`}>
              <ChevronRight {...ICON} size={24} />
            </IconButton>
            <IconButton label={t("mushaf.next")} disabled={at === slots - 1} onClick={() => step(1)} className={`${TURN} left-3`}>
              <ChevronLeft {...ICON} size={24} />
            </IconButton>
          </div>
        </div>
      )}

      {slot &&
        createPortal(
          <div role="toolbar" aria-label={t("reader.bar")} className="flex h-16">
            <BarButton icon={Flag} label={t("mushaf.mark")} aria-label={t(marked ? "reader.unmark" : "mushaf.markPage")} pressed={marked} onClick={markPage} />
            <BarButton icon={EyeOff} label={t("reader.barMemo")} pressed={hide} onClick={openMemo} />
            <BarButton icon={active ? Pause : Play} label={active ? t("player.pause") : t("reader.listen")} onClick={listen} />
            <BarButton icon={Mic} label={t("reader.barRecite")} pressed={reciting} onClick={reciteHere} />
            <Dropdown.Root>
              <Dropdown.Trigger asChild>
                <BarButton icon={MoreHorizontal} label={t("reader.more")} />
              </Dropdown.Trigger>
              <Dropdown.Portal>
                <Dropdown.Content align="end" sideOffset={4} collisionPadding={12} className={MENU}>
                  <Dropdown.Item onSelect={() => setJumpOpen(true)} className={MENU_ITEM}>
                    <Navigation size={18} strokeWidth={1.6} aria-hidden="true" />
                    {t("jump.open")}
                  </Dropdown.Item>
                  <Dropdown.Item onSelect={() => navigate("/search")} className={MENU_ITEM}>
                    <Search size={18} strokeWidth={1.6} aria-hidden="true" />
                    {t("nav.search")}
                  </Dropdown.Item>
                  {here && (
                    <div className="border-t border-rule px-2 pt-1">
                      <SurahDownload surah={here.surah} surahName={nameOf(here.surah)} labeled />
                    </div>
                  )}
                </Dropdown.Content>
              </Dropdown.Portal>
            </Dropdown.Root>
          </div>,
          slot,
        )}

      {/* Turned away from the page being recited: a way back to it, at the foot of the page when nothing is there. */}
      {away && !(mobile && !barOpen && full) && (
        <div className="pointer-events-none fixed inset-x-0 z-20 flex justify-center" style={{ bottom: `calc(max(var(--dock-h, 0px), env(safe-area-inset-bottom)) + ${barOpen ? 88 : 16}px)` }}>
          <span className="pointer-events-auto">{backToRecited("shadow-[var(--shadow-2)]")}</span>
        </div>
      )}

      {!reciteOpen && <ReviewBar grade={gradeRow} onShow={showAsked} shown={!!askedPage && !!underReview && !stillHidden(askedPage, underReview, askedShown)} />}
      {!mobile && !barOpen && gradeRow && (
        <div className="pointer-events-none fixed inset-x-0 z-20 flex justify-center px-3" style={{ bottom: "calc(var(--dock-h, 0px) + 12px)" }}>
          <div className="pointer-events-auto w-full max-w-md rounded-[var(--r-lg)] bg-surface p-2 shadow-[var(--shadow-2)]">{gradeRow}</div>
        </div>
      )}
      <WordPopover target={word && wordVerse ? { verse: wordVerse, wordPos: word.pos, el: word.el } : null} onClose={() => setWord(null)} surahName={word ? nameOf(word.surah) : ""} />
      {here && (
        <MemoSheet
          surah={here.surah}
          count={hereWarsh?.length ?? chapters?.[here.surah - 1]?.verses_count ?? here.to}
          visibleAyah={here.ayah}
          warsh={hereWarsh}
        />
      )}
      <AyahSheet resolve={resolve} />
      <NoteDialog surahName={oneSurah ? nameOf(oneSurah) : ""} numberOf={riwaya === "warsh" ? (key) => pickWarsh(key)?.ayah ?? Number(key.split(":")[1]) : undefined} />
      <ReaderSettings onAyahs={bySurah} />
      <ShortcutsSheet open={keysOpen} onOpenChange={setKeysOpen} book />
      <JumpSheet
        open={jumpOpen}
        onOpenChange={setJumpOpen}
        surah={here?.surah ?? 1}
        ayah={here?.ayah ?? 1}
        at={open && { juz: open.juz, hizb: open.hizb, page }}
        warsh={riwaya === "warsh" ? warshAll.data?.surahs : undefined}
        onJump={(to) => void jump(to)}
      />
      <Suspense fallback={null}>
        {tafsirKey && ui.tafsirKey && oneChapter && oneVerses.data && (riwaya === "hafs" || oneWarsh) && (
          <TafsirDrawer
            chapter={oneChapter}
            verses={oneVerses.data}
            warsh={oneWarsh}
            pushed={!!(location.state as { tafsirPushed?: boolean } | null)?.tafsirPushed}
            split={splitOpen}
            linkTo={(a, withTafsir) => `/mushaf/${pageIn(a)}${withTafsir ? `?tafsir=${oneSurah}:${a}` : ""}`}
          />
        )}
        {ui.imageKey && oneChapter && oneVerses.data && (riwaya === "hafs" || oneWarsh) && (
          <ImageDialog chapter={oneChapter} verses={oneVerses.data} warsh={imageWarsh} oneToOne={!!imageWarsh && imageWarsh.from === imageWarsh.to && warshGroup(oneWarsh!, imageWarsh.from).list.length === 1} />
        )}
      </Suspense>
    </>
  );
}
