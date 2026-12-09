import { Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight, Search, Settings } from "lucide-react";
import { Toaster } from "@/components/ui/Toast";
import { create } from "zustand";
import { activeSection, isReaderPath, isTabRoot, SECTIONS, TABS, tabOf, useChrome, useGoBack } from "@/components/layout/nav";
import { OfflineBanner, Overlays, RouteFallback } from "@/app/Layout";
import { BrandMark } from "@/components/layout/Brand";
import { useThemeToggle } from "@/components/layout/ThemeToggle";
import { AdhanScheduler } from "@/features/prayer/AdhanScheduler";
import { usePrayerSettings, FIVE } from "@/features/prayer/prayerStore";
import { PlayerBar } from "@/features/player/PlayerBar";
import { InstallDialog } from "@/features/pwa/InstallDialog";
import { UpdatePrompt } from "@/features/pwa/PwaLines";
import { haptic } from "@/lib/haptics";

const APPBAR = 56; // px, plus the safe area on top
const rtl = () => document.documentElement.dir === "rtl";
const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("reduce-motion");

/** Identity of a screen for transitions: the reader is one screen whatever ayah is in the URL. */
const screenId = (pathname: string) => pathname.match(/^\/surah\/[^/]+/)?.[0] ?? pathname;

/** Last path (with query) visited in each tab this session: a tab tap returns there. */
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

const iconBtn = "press inline-flex h-11 w-11 items-center justify-center rounded-full";

/**
 * Top app bar: 56px + the safe area, on --bg. A hairline fades in once the page has scrolled.
 *  Root pages: app mark on the start side; the page's large title sits under the bar and the bar's small
 *  title fades in once it has scrolled away. Search and the theme toggle (and settings on Home) on the end side.
 *  Sub-pages: back chevron (mirrored in Arabic), a centred title from the start.
 *  Reader: back · surah + juz · the reader's own actions (portalled into #appbar-actions).
 */
function AppBar() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const goBack = useGoBack();
  const sub = useChrome((s) => s.sub);
  const root = isTabRoot(pathname);
  const reader = isReaderPath(pathname);
  const pageTitle = usePageTitle();
  const [scrolled, setScrolled] = useState(false);
  // Large titles: the page's own tile shows its title; the bar's small title fades in once it scrolls away.
  const [past, setPast] = useState(false);
  // Home keeps its large title in the page; every other screen shows its title in the bar (Amiri 22).
  const showTitle = pathname !== "/" || past;
  const ref = useRef<HTMLElement>(null);
  const tab = tabOf(pathname);
  const title = pathname === "/" ? t("site.name") : root && tab ? t(tab.label) : pageTitle;
  const themeToggle = useThemeToggle();

  useEffect(() => {
    const onScroll = () => {
      setScrolled(scrollY > 8);
      setPast(scrollY > 96);
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, [pathname]);
  // Sticky things inside pages sit under the bar (--header-h), and slide up with it in the reader.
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
      className={`chrome fixed inset-x-0 top-0 z-20 border-b bg-bg pt-[env(safe-area-inset-top)] transition-[border-color] duration-[var(--dur-fast)] ${
        scrolled ? "border-border" : "border-transparent"
      }`}
    >
      <div className="relative flex h-14 items-center gap-1 px-2">
        {pathname === "/" ? (
          // The logo appears only on Home; other tab roots show just their title.
          <Link to="/" aria-label={t("site.name")} className="press inline-flex h-11 w-11 items-center justify-center rounded-full">
            <BrandMark size={32} className="text-text" />
          </Link>
        ) : root ? (
          <span className="w-2" aria-hidden="true" />
        ) : (
          <button type="button" onClick={goBack} aria-label={t("mobile.back")} className={`${iconBtn} text-text hover:bg-surface-2`}>
            <Chevron size={24} strokeWidth={1.75} aria-hidden="true" />
          </button>
        )}

        {/* Centred, with room for the widest side (three end buttons on Home, two elsewhere). The reader has
            three actions, so its title sits next to the back button instead, as in native apps. */}
        <p
          className={`pointer-events-none leading-tight transition-[opacity,transform] duration-[var(--dur-fast)] ${showTitle ? "opacity-100" : "translate-y-1 opacity-0"} ${
            reader ? "min-w-0 flex-1 ps-1 text-start" : `absolute text-center ${pathname === "/" ? "inset-x-[148px]" : "inset-x-[104px]"}`
          }`}
          aria-hidden="true"
        >
          <span className="block truncate font-display text-[22px] font-bold leading-tight text-text">{title}</span>
          {reader && sub && <span className="block truncate text-[13px] text-text-2">{sub}</span>}
        </p>

        <div className="ms-auto flex items-center gap-1">
          {reader && <div id="appbar-actions" className="flex items-center" />}
          {!reader && pathname !== "/search" && (
            <Link to="/search" aria-label={t("nav.search")} className={`${iconBtn} text-text-2 hover:bg-surface-2`}>
              <Search size={24} strokeWidth={1.5} aria-hidden="true" />
            </Link>
          )}
          {!reader && (
            <button type="button" onClick={themeToggle.toggle} aria-label={themeToggle.label} className={`${iconBtn} text-text-2 hover:bg-surface-2`}>
              <themeToggle.icon size={22} strokeWidth={1.5} aria-hidden="true" />
            </button>
          )}
          {pathname === "/" && (
            <Link to="/settings" aria-label={t("nav.settings")} className={`${iconBtn} text-text-2 hover:bg-surface-2`}>
              <Settings size={24} strokeWidth={1.5} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

/** Keyboard open (visual viewport noticeably shorter than the layout viewport). */
function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const on = () => setOpen(innerHeight - vv.height > 150);
    vv.addEventListener("resize", on);
    return () => vv.removeEventListener("resize", on);
  }, []);
  return open;
}

/** Phone tab bar: real links; the highlighted tab comes from the URL alone (tabOf). */
function TabBar({ hidden }: { hidden: boolean }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const current = tabOf(pathname);
  const last = useTabLast((s) => s.last);
  // A dot on the prayer tab when an adhan alert is on but notifications are blocked.
  const adhanOn = usePrayerSettings((s) => FIVE.some((k) => s.adhan.enabled[k]));
  const blocked = adhanOn && typeof Notification !== "undefined" && Notification.permission === "denied";

  return (
    // On the paper with a hairline on top; the active tab: accent icon, ink label and a 2px accent bar.
    <nav
      aria-label={t("nav.sections")}
      className="chrome border-t border-border bg-bg pb-[env(safe-area-inset-bottom)]"
      aria-hidden={hidden}
    >
      <ul className="grid h-16" style={{ gridTemplateColumns: `repeat(${TABS.length}, minmax(0, 1fr))` }}>
        {TABS.map((tab) => {
          const active = tab.key === current?.key;
          // Another tab: back to its last screen, unless that is the screen already open (e.g. Settings
          // reached from Home's gear), so the tap always does something.
          const here = pathname + search;
          const to = !active && last[tab.key] && last[tab.key] !== here ? last[tab.key] : tab.root;
          return (
            <li key={tab.key}>
              <Link
                to={to}
                state={{ restorePath: true }}
                data-section={SECTIONS.some((s) => s.key === tab.key) ? tab.key : undefined}
                onClick={(e) => {
                  haptic("light");
                  if (!active || e.metaKey || e.ctrlKey) return;
                  // Native behaviour: first tap scrolls to the top, the next one returns to the tab's root.
                  e.preventDefault();
                  if (scrollY > 8) scrollTo({ top: 0, behavior: reduceMotion() ? "auto" : "smooth" });
                  else if (pathname !== tab.root) navigate(tab.root);
                }}
                aria-current={active ? "page" : undefined}
                tabIndex={hidden ? -1 : undefined}
                className={`relative flex h-full w-full min-w-0 flex-col items-center justify-center gap-1 text-[13px] before:absolute before:inset-x-3 before:top-0 before:h-0.5 before:rounded-full before:content-[''] ${active ? "font-semibold text-text before:bg-accent" : "font-medium text-text-2"}`}
              >
                <span className="relative inline-flex h-7 w-10 items-center justify-center">
                  <tab.icon size={24} strokeWidth={1.5} className={active ? "text-accent" : ""} aria-hidden="true" />
                  {tab.key === "prayer" && blocked && <span className="absolute -end-1 -top-0.5 h-2 w-2 rounded-full bg-warn" aria-hidden="true" />}
                </span>
                <span className="max-w-full truncate px-0.5">{t(tab.label)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Mini player above the tab bar (or alone at the bottom on focus screens), then the safe area. */
function Dock({ tabsHidden }: { tabsHidden: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const apply = () => document.documentElement.style.setProperty("--dock-h", tabsHidden ? "0px" : `${el.offsetHeight}px`);
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => ro.disconnect();
  }, [tabsHidden]);
  return (
    // The mini-player card floats 8px above the full-width tab bar.
    <div
      ref={ref}
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-20 transition-transform duration-[var(--dur-base)] [&>*]:pointer-events-auto ${
        tabsHidden ? "translate-y-full" : ""
      }`}
    >
      <div className="mx-2 mb-2 overflow-hidden rounded-[var(--r-md)] border border-border bg-surface shadow-2 empty:hidden">
        <PlayerBar />
      </div>
      <TabBar hidden={tabsHidden} />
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
    const tabSwitch = !!(loc.state as { restorePath?: boolean } | null)?.restorePath;
    if (reduceMotion() || tabSwitch) {
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: tabSwitch ? 140 : 120, easing: "ease-out" });
      return;
    }
    const s = rtl() ? -1 : 1; // inline-end is the left in RTL
    const push = navType !== "POP";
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
    if (isTabRoot(loc.pathname)) return;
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
      e.preventDefault();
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
    addEventListener("touchmove", onMove, { passive: false });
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
    <div ref={ref} className="min-h-[100dvh] bg-bg" style={{ paddingTop: `calc(${APPBAR}px + env(safe-area-inset-top))` }}>
      <OfflineBanner className="-mx-0" />
      <main id="main" className="container-page" tabIndex={-1} data-section={activeSection(loc.pathname) ?? undefined} data-root={loc.pathname === "/" ? "true" : "false"}>
        <Suspense fallback={<RouteFallback />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}

/** In the reader the tab bar steps aside while scrolling down and returns on scroll up (or near the top). */
function useReadingScroll(enabled: boolean) {
  const [down, setDown] = useState(false);
  useEffect(() => {
    if (!enabled) {
      setDown(false);
      return;
    }
    let last = scrollY;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = scrollY;
        if (Math.abs(y - last) < 6) return;
        setDown(y > last && y > 160);
        last = y;
      });
    };
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", onScroll);
    };
  }, [enabled]);
  return down;
}

export default function MobileShell() {
  const { pathname, search } = useLocation();
  const keyboard = useKeyboardOpen();
  const readingDown = useReadingScroll(isReaderPath(pathname));
  const remember = useTabLast((s) => s.set);

  useEffect(() => {
    const tab = tabOf(pathname);
    if (tab) remember(tab.key, pathname + search);
  }, [pathname, search, remember]);

  return (
    <div style={{ paddingBottom: "calc(var(--dock-h, 0px) + 16px)" }}>
      <AppBar />
      <Screen />
      {/* The tab bar steps aside for the on-screen keyboard, and in the reader while scrolling down. */}
      <Dock tabsHidden={keyboard || readingDown} />
      <Overlays />
      <UpdatePrompt />
      <InstallDialog />
      <Toaster />
      <AdhanScheduler />
    </div>
  );
}
