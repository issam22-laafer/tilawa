import { Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation, useNavigationType } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronDown, ChevronLeft, ChevronRight, Search, Settings } from "lucide-react";
import { PageError } from "@/components/ui/PageError";
import { Toaster } from "@/components/ui/Toast";
import { create } from "zustand";
import { activeSection, backTarget, hasReadingBar, isBookPath, isReaderPath, isTabRoot, SECTIONS, TABS, tabOf, useChrome, useGoBack } from "@/components/layout/nav";
import { OfflineBanner, Overlays, RouteFallback } from "@/app/Layout";
import { Wordmark } from "@/components/layout/Brand";
import { AdhanScheduler } from "@/features/prayer/AdhanScheduler";
import { usePrayerSettings, FIVE } from "@/features/prayer/prayerStore";
import { PlayerBar } from "@/features/player/PlayerBar";
import { InstallDialog } from "@/features/pwa/InstallDialog";
import { InstallPopup, UpdatePrompt } from "@/features/pwa/PwaLines";
import { haptic } from "@/lib/haptics";
import { LanguageMenu } from "@/components/layout/LanguageMenu";

const APPBAR = 56; // px, plus the safe area on top
const rtl = () => document.documentElement.dir === "rtl";
const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("reduce-motion");

/** Identity of a screen for transitions: the reader is one screen whatever ayah is in the URL, and the book whatever its page. */
const screenId = (pathname: string) => (isBookPath(pathname) ? "/mushaf" : (pathname.match(/^\/surah\/[^/]+/)?.[0] ?? pathname));

/** Each tab's own screen as it was left (its open list is in the query): a tab tap goes back to that, never to a page deep inside. */
const savedLast = JSON.parse(sessionStorage.getItem("tab-last") || "{}") as Record<string, string>;
const useTabLast = create<{ last: Record<string, string>; set: (tab: string, path: string) => void }>()((set) => ({
  last: savedLast,
  set: (tab, path) =>
    set((s) => {
      const last = { ...s.last, [tab]: path };
      sessionStorage.setItem("tab-last", JSON.stringify(last));
      return { last };
    }),
}));

/** The page's title from <title>. */
function usePageTitle() {
  // First segment only: "كتاب الإيمان · صحيح البخاري · رحيقنا" → "كتاب الإيمان" (fits the compact bar).
  const read = () => document.title.split(/\s[|·]\s/)[0]?.trim() ?? "";
  const [title, setTitle] = useState(read);
  useEffect(() => {
    const mo = new MutationObserver(() => setTitle(read()));
    mo.observe(document.head, { subtree: true, childList: true, characterData: true });
    return () => mo.disconnect();
  }, []);
  return title;
}

const iconBtn = "press inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-surface-2";

/**
 * Top app bar, the same three slots on every screen (56px + the safe area, on --bg; a hairline once scrolled):
 *  start   Home: the lockup (mark + name, links home) · other tab roots: nothing · sub-pages: back (mirrored in RTL)
 *  title   always shown, on the start side, one line (the reader adds the juz and page; a tap there goes to another place)
 *  end     the page's own actions (AppBarActions) if it has any, otherwise search (not on /search) and the language
 *          · settings on the tab roots
 * Theme lives in Settings › المظهر, not in the bar.
 */
function AppBar() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const goBack = useGoBack();
  const sub = useChrome((s) => s.sub);
  const onTitle = useChrome((s) => s.onTitle);
  const ownActions = useChrome((s) => s.actions > 0);
  const home = pathname === "/";
  const root = isTabRoot(pathname);
  const reader = isReaderPath(pathname) || isBookPath(pathname);
  const full = useChrome((s) => s.full);
  const pageTitle = usePageTitle();
  const [scrolled, setScrolled] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const tab = tabOf(pathname);
  const title = root && tab ? t(tab.label) : pageTitle;

  useEffect(() => {
    const onScroll = () => setScrolled(scrollY > 8);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, [pathname]);
  // Sticky things inside pages sit under the bar (--header-h).
  useEffect(() => {
    const el = ref.current!;
    const apply = () => document.documentElement.style.setProperty("--header-h", `${el.offsetHeight}px`);
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const Chevron = rtl() ? ChevronRight : ChevronLeft;
  return (
    <header
      ref={ref}
      inert={full}
      className={`chrome fixed inset-x-0 top-0 z-20 border-b bg-bg pt-[env(safe-area-inset-top)] transition-[border-color,transform] duration-[var(--dur-base)] ${
        scrolled || isBookPath(pathname) ? "border-border" : "border-transparent"
      } ${full ? "-translate-y-full" : ""}`}
    >
      <div className="@container flex h-14 items-center gap-1 ps-2 pe-1">
        {home ? (
          <Link to="/" aria-label={t("site.name")} className="press flex h-11 min-w-0 flex-1 items-center rounded-full px-2">
            <Wordmark size={22} />
          </Link>
        ) : (
          <>
            {!root && (
              <button type="button" onClick={goBack} aria-label={t("mobile.back")} className={`${iconBtn} text-text`}>
                <Chevron size={24} strokeWidth={1.75} aria-hidden="true" />
              </button>
            )}
            {/* The page keeps its own h1 for screen readers; this is the visible label of the screen. */}
            {reader && onTitle ? (
              <button type="button" onClick={onTitle} aria-label={`${title}. ${t("jump.open")}`} className="press flex h-12 min-w-0 flex-1 items-center rounded-[var(--r-md)] px-1 text-start">
                <span className="min-w-0">
                  <span className="flex min-w-0 items-center gap-1">
                    <span className="truncate font-display text-[20px] font-bold leading-tight text-text">{title}</span>
                    <ChevronDown size={16} strokeWidth={2} className="shrink-0 text-text-2" aria-hidden="true" />
                  </span>
                  {sub && <span className="block truncate text-[13px] leading-snug text-text-2">{sub}</span>}
                </span>
              </button>
            ) : (
              <div className={`flex min-w-0 flex-1 items-center ${root ? "ps-2" : ""}`} aria-hidden="true">
                <p className={`font-display font-bold text-text ${title.length > 20 ? "line-clamp-2 text-[17px] leading-[1.25]" : "truncate text-[22px] leading-tight @max-[340px]:text-[18px]"}`}>{title}</p>
              </div>
            )}
          </>
        )}

        <div className="flex shrink-0 items-center">
          <div id="appbar-actions" className="flex items-center empty:hidden" />
          {!ownActions && pathname !== "/search" && (
            <Link to="/search" aria-label={t("nav.search")} className={`${iconBtn} text-text-2`}>
              <Search size={22} strokeWidth={1.75} aria-hidden="true" />
            </Link>
          )}
          {!ownActions && !reader && <LanguageMenu />}
          {root && (
            <Link to="/settings" aria-label={t("nav.settings")} className={`${iconBtn} text-text-2`}>
              <Settings size={22} strokeWidth={1.75} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

/**
 * Keyboard open: what is visible is noticeably shorter than the tallest it has been at this width. Android shrinks the
 * page itself (`interactive-widget` in index.html); iPhones only cover it, so `--kb` tells sheets how much to rise.
 */
function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const full = { w: innerWidth, h: innerHeight };
    const on = () => {
      if (innerWidth !== full.w) Object.assign(full, { w: innerWidth, h: innerHeight });
      full.h = Math.max(full.h, innerHeight);
      // × scale: a pinch zoom is not a keyboard.
      const seen = vv.height * vv.scale;
      setOpen(full.h - seen > 150);
      const covered = vv.scale > 1.01 ? 0 : innerHeight - vv.height - vv.offsetTop;
      document.documentElement.style.setProperty("--kb", covered > 100 ? `${Math.round(covered)}px` : "0px");
    };
    vv.addEventListener("resize", on);
    vv.addEventListener("scroll", on);
    return () => {
      vv.removeEventListener("resize", on);
      vv.removeEventListener("scroll", on);
      document.documentElement.style.removeProperty("--kb");
    };
  }, []);
  return open;
}

/** Phone tab bar: real links; the highlighted tab comes from the URL alone (tabOf). */
function TabBar({ hidden }: { hidden: boolean }) {
  const { t } = useTranslation();
  const goBack = useGoBack();
  const { pathname } = useLocation();
  const current = tabOf(pathname);
  const last = useTabLast((s) => s.last);
  // A dot on the prayer tab when an adhan alert is on but notifications are blocked.
  const adhanOn = usePrayerSettings((s) => FIVE.some((k) => s.adhan.enabled[k]));
  const blocked = adhanOn && typeof Notification !== "undefined" && Notification.permission === "denied";

  return (
    // On the paper with a hairline on top; the active tab: accent icon, ink label and a 2px accent bar.
    <nav
      data-dock-bar=""
      aria-label={t("nav.sections")}
      className={`chrome border-t bg-bg pb-[env(safe-area-inset-bottom)] ${hidden ? "border-transparent" : "border-border"}`}
      aria-hidden={hidden}
    >
      <ul className="@container grid h-16" style={{ gridTemplateColumns: `repeat(${TABS.length}, minmax(0, 1fr))` }}>
        {TABS.map((tab) => {
          const active = tab.key === current?.key;
          const to = last[tab.key] ?? tab.root;
          return (
            <li key={tab.key}>
              <Link
                to={to}
                state={{ restorePath: true }}
                // From one tab to another is not a step to undo: Back goes to Home, then out.
                replace={isTabRoot(pathname) && pathname !== "/"}
                data-section={SECTIONS.some((s) => s.key === tab.key) ? tab.key : "neutral"}
                onClick={(e) => {
                  haptic("light");
                  if (e.metaKey || e.ctrlKey) return;
                  // Already on that screen: up to its top.
                  if (pathname === tab.root) {
                    e.preventDefault();
                    scrollTo({ top: 0, behavior: reduceMotion() ? "auto" : "smooth" });
                  } else if (tab.key === "home" && isTabRoot(pathname) && backTarget(pathname) && "steps" in backTarget(pathname)!) {
                    // Home is still under this tab: back to it, rather than a second one on top.
                    e.preventDefault();
                    goBack();
                  }
                }}
                aria-current={active ? "page" : undefined}
                tabIndex={hidden ? -1 : undefined}
                className={`relative flex h-full w-full min-w-0 flex-col items-center justify-center gap-1 text-[13px] before:absolute before:inset-x-3 before:top-0 before:h-0.5 before:rounded-full before:content-[''] ${active ? "font-semibold text-text before:bg-accent" : "font-medium text-text-2"}`}
              >
                <span className={`relative inline-flex h-7 w-12 items-center justify-center rounded-full text-accent transition-colors duration-[var(--dur-fast)] ${active ? "bg-accent-tint" : ""}`}>
                  <tab.icon size={22} strokeWidth={active ? 2 : 1.75} aria-hidden="true" />
                  {tab.key === "prayer" && blocked && <span className="absolute -end-1 -top-0.5 h-2 w-2 rounded-full bg-warn" aria-hidden="true" />}
                </span>
                <span className="max-w-full truncate px-0.5 @max-[300px]:px-0 @max-[300px]:text-[11px]">{t(tab.label)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** In a surah, the reader's own actions sit where the tabs are (Surah.tsx fills it): under the thumb while reading. */
function ReadingBar({ hidden }: { hidden: boolean }) {
  return (
    <div
      id="reading-bar"
      data-dock-bar=""
      data-section="quran"
      inert={hidden}
      className={`chrome @container border-t bg-bg pb-[env(safe-area-inset-bottom)] empty:hidden ${hidden ? "border-transparent" : "border-border"}`}
    />
  );
}

/**
 * Mini player above the tab bar (or the reading bar), then the safe area.
 * - `tabsHidden` (reading, scrolling down): only the tab bar slides away; the player stays docked at the bottom,
 *   so what is being recited can still be paused while reading along.
 * - `allHidden` (on-screen keyboard): everything slides away.
 * Two heights go to the page: --dock-space, the full dock, which never changes while scrolling (shrinking the
 * page's bottom padding mid-scroll made the end of a surah jump and the bar flicker in and out), and --dock-h,
 * the part on screen now, for things that float above it (toasts, "back to the ayah being recited").
 */
function Dock({ tabsHidden, allHidden, reading }: { tabsHidden: boolean; allHidden: boolean; reading: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [down, setDown] = useState(0);
  useEffect(() => {
    const el = ref.current!;
    const root = document.documentElement;
    const apply = () => {
      const full = el.offsetHeight;
      const nav = el.querySelector<HTMLElement>("[data-dock-bar]");
      const hasPlayer = (el.firstElementChild?.childElementCount ?? 0) > 0;
      const safe = nav ? parseFloat(getComputedStyle(nav).paddingBottom) || 0 : 0;
      const tabs = nav ? nav.offsetHeight - safe : 0;
      const shift = allHidden || (tabsHidden && !hasPlayer) ? full : tabsHidden ? tabs : 0;
      setDown(shift);
      root.style.setProperty("--dock-space", `${full}px`);
      root.style.setProperty("--dock-h", `${full - shift}px`);
    };
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    // The player card appearing or going away changes what "hidden" leaves on screen.
    const mo = new MutationObserver(apply);
    if (el.firstElementChild) mo.observe(el.firstElementChild, { childList: true });
    return () => {
      ro.disconnect();
      mo.disconnect();
    };
  }, [tabsHidden, allHidden, reading]);
  return (
    // The mini-player card floats 8px above the full-width tab bar.
    <div
      ref={ref}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 transition-transform duration-[var(--dur-base)] [&>*]:pointer-events-auto"
      style={{ transform: down ? `translateY(${down}px)` : undefined }}
    >
      <div className="mx-2 mb-2 overflow-hidden rounded-[var(--r-md)] border border-border bg-surface shadow-2 empty:hidden">
        <PlayerBar />
      </div>
      {reading ? <ReadingBar hidden={tabsHidden || allHidden} /> : <TabBar hidden={tabsHidden || allHidden} />}
    </div>
  );
}

/**
 * The screen area: push/pop slides (from the inline-end going deeper, back from the inline-start),
 * a crossfade between tabs, and an interactive swipe from the inline-start edge to go back.
 */
function Screen() {
  const loc = useLocation();
  const navType = useNavigationType();
  const goBack = useGoBack();
  const ref = useRef<HTMLDivElement>(null);
  const prev = useRef(loc.pathname);

  useLayoutEffect(() => {
    const from = prev.current;
    const to = loc.pathname;
    prev.current = to;
    const el = ref.current;
    if (!el || screenId(from) === screenId(to)) return;
    // Tab bar switches crossfade; any other navigation (even into another tab's URLs) is a push/pop.
    const state = loc.state as { restorePath?: boolean; up?: boolean } | null;
    const tabSwitch = !!state?.restorePath && !state.up;
    if (reduceMotion() || tabSwitch) {
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: tabSwitch ? 140 : 120, easing: "ease-out" });
      return;
    }
    const s = rtl() ? -1 : 1; // inline-end is the left in RTL
    const push = navType !== "POP" && !state?.up;
    el.animate(
      [
        { transform: `translateX(${(push ? s * 28 : -s * 22)}%)`, opacity: 0.5 },
        { transform: "none", opacity: 1 },
      ],
      { duration: 240, easing: "cubic-bezier(.2,.8,.2,1)" },
    );
  }, [loc.pathname, loc.state, navType]);

  // Edge swipe back (24px zone on the inline-start edge), not on tab roots.
  useEffect(() => {
    // In the book a swipe turns the page.
    if (isTabRoot(loc.pathname) || isBookPath(loc.pathname)) return;
    const el = ref.current!;
    let startX = 0;
    let startY = 0;
    let dx = 0;
    let active = false;
    let decided = false;
    const W = () => innerWidth;
    const onStart = (e: TouchEvent) => {
      const x = e.touches[0].clientX;
      const inZone = rtl() ? x > W() - 24 : x < 24;
      if (!inZone || e.touches.length > 1) return;
      startX = x;
      startY = e.touches[0].clientY;
      dx = 0;
      active = true;
      decided = false;
    };
    const onMove = (e: TouchEvent) => {
      if (!active) return;
      const x = e.touches[0].clientX;
      const y = e.touches[0].clientY;
      const d = rtl() ? startX - x : x - startX; // positive = toward the inline-end
      if (!decided) {
        if (Math.abs(y - startY) > Math.abs(d)) {
          active = false;
          return;
        }
        if (Math.abs(d) < 8) return;
        decided = true;
      }
      dx = Math.max(0, d);
      el.style.transition = "none";
      el.style.transform = `translateX(${rtl() ? -dx : dx}px)`;
    };
    const onEnd = () => {
      if (!active) return;
      active = false;
      if (!decided) return;
      const done = dx > W() * 0.33;
      el.style.transition = "transform 180ms ease-out";
      el.style.transform = done ? `translateX(${rtl() ? -W() : W()}px)` : "";
      setTimeout(() => {
        el.style.transition = "";
        el.style.transform = "";
        if (done) {
          haptic("light");
          goBack();
        }
      }, 180);
    };
    addEventListener("touchstart", onStart, { passive: true });
    addEventListener("touchmove", onMove, { passive: true });
    addEventListener("touchend", onEnd);
    addEventListener("touchcancel", onEnd);
    return () => {
      removeEventListener("touchstart", onStart);
      removeEventListener("touchmove", onMove);
      removeEventListener("touchend", onEnd);
      removeEventListener("touchcancel", onEnd);
    };
  }, [loc.pathname, goBack]);

  return (
    // As tall as what is visible above the dock: a page that fits never scrolls.
    <div ref={ref} className="bg-bg" style={{ minHeight: "calc(100dvh - var(--dock-space, 0px) - 16px)", paddingTop: `calc(${APPBAR}px + env(safe-area-inset-top))` }}>
      <OfflineBanner className="-mx-0" />
      <main id="main" className="container-page" tabIndex={-1} data-section={activeSection(loc.pathname) ?? undefined} data-root={loc.pathname === "/" ? "true" : "false"}>
        <PageError at={loc.pathname}>
          <Suspense fallback={<RouteFallback />}>
            <Outlet />
          </Suspense>
        </PageError>
      </main>
    </div>
  );
}

/**
 * In the reader the tab bar steps aside while scrolling down and returns on scroll up (or near the top).
 * It hides only after a real run downwards (48px in one direction): the browser's own small nudges (scroll
 * anchoring when an ayah above grows as its font loads, a few px) used to read as "down" right after the reader
 * scrolled up, so the bar came back and vanished again. Any run upwards (6px) brings it back.
 * A page that opens at an ayah scrolls there by itself: until the reader touches it, that is not reading down.
 */
function useReadingScroll(enabled: boolean, pathname: string) {
  const [down, setDown] = useState(false);
  useEffect(() => {
    setDown(false);
    if (!enabled) return;
    let touched = false;
    const onTouch = () => (touched = true);
    const events = ["pointerdown", "wheel", "keydown"] as const;
    events.forEach((e) => addEventListener(e, onTouch, { passive: true, capture: true }));
    let last = scrollY;
    let run = 0; // px moved in the current direction (+ down, − up)
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = scrollY;
        const dy = y - last;
        last = y;
        if (!dy || !touched) return;
        run = Math.sign(dy) === Math.sign(run) ? run + dy : dy;
        if (y <= 160 || run <= -6) setDown(false);
        else if (run >= 48) setDown(true);
      });
    };
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", onScroll);
      events.forEach((e) => removeEventListener(e, onTouch, { capture: true }));
    };
  }, [enabled, pathname]);
  return down;
}

export default function MobileShell() {
  const { pathname, search } = useLocation();
  const keyboard = useKeyboardOpen();
  const full = useChrome((s) => s.full);
  const readingDown = useReadingScroll(isReaderPath(pathname), pathname);
  const remember = useTabLast((s) => s.set);

  useEffect(() => {
    const tab = tabOf(pathname);
    if (tab?.root === pathname) remember(tab.key, pathname + search);
  }, [pathname, search, remember]);

  return (
    <div style={{ paddingBottom: "calc(var(--dock-space, 0px) + 16px)" }}>
      <AppBar />
      <Screen />
      {/* The tab bar steps aside for the on-screen keyboard, and in the reader while scrolling down. */}
      <Dock tabsHidden={readingDown} allHidden={keyboard || full} reading={hasReadingBar(pathname)} />
      <Overlays />
      <UpdatePrompt />
      <InstallDialog />
      <InstallPopup />
      <Toaster />
      <AdhanScheduler />
    </div>
  );
}
