import { Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { Toaster } from "@/components/ui/Toast";
import { useUi } from "@/components/ui/uiStore";
import { useChrome } from "@/components/layout/nav";
import { OfflineBanner, Overlays, RouteFallback } from "@/app/Layout";
import { AdhanScheduler } from "@/features/prayer/AdhanScheduler";
import { usePrayerSettings, FIVE } from "@/features/prayer/prayerStore";
import { PlayerBar } from "@/features/player/PlayerBar";
import { InstallDialog } from "@/features/pwa/InstallDialog";
import { SmartInstallPrompt, UpdatePrompt } from "@/features/pwa/PwaLines";
import { haptic } from "@/lib/haptics";
import { isFocusScreen, isReaderScreen, isTabRoot, parentOf, screenId, TABS, tabOf, useTabMemory } from "./tabs";

const APPBAR = 56; // px, plus the safe area on top
const rtl = () => document.documentElement.dir === "rtl";
const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Back: in-app history when there is some, otherwise the screen's parent. Never leaves the app. */
function useGoBack() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return () => {
    const idx = (history.state as { idx?: number } | null)?.idx ?? 0;
    if (idx > 0) navigate(-1);
    else navigate(parentOf(pathname), { replace: true });
  };
}

/** The page's title from <title> ("Title · Brand" / "Title | Brand" → "Title"). */
function usePageTitle() {
  const read = () => document.title.split(/\s[|·]\s(?=[^|·]*$)/)[0]?.trim() ?? "";
  const [title, setTitle] = useState(read);
  useEffect(() => {
    const mo = new MutationObserver(() => setTitle(read()));
    mo.observe(document.head, { subtree: true, childList: true, characterData: true });
    return () => mo.disconnect();
  }, []);
  return title;
}

/** True once the page's own large title (its first h1) has scrolled under the app bar. */
function useLargeTitleGone(pathname: string) {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    setGone(false);
    let io: IntersectionObserver | null = null;
    let watched: Element | null = null;
    const attach = () => {
      const h1 = document.querySelector("#main h1");
      if (!h1 || h1 === watched) return;
      watched = h1;
      io?.disconnect();
      io = new IntersectionObserver(([e]) => setGone(!e.isIntersecting && e.boundingClientRect.top < APPBAR), { rootMargin: `-${APPBAR}px 0px 0px 0px` });
      io.observe(h1);
    };
    attach();
    const mo = new MutationObserver(attach);
    const main = document.getElementById("main");
    if (main) mo.observe(main, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      io?.disconnect();
    };
  }, [pathname]);
  return gone;
}

function AppBar() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const goBack = useGoBack();
  const openPalette = useUi((s) => s.openPalette);
  const chromeHidden = useChrome((s) => s.hidden);
  const root = isTabRoot(pathname);
  const hidden = isReaderScreen(pathname) && chromeHidden;
  const pageTitle = usePageTitle();
  const titleGone = useLargeTitleGone(pathname);
  const [scrolled, setScrolled] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const hasH1 = typeof document !== "undefined" && !!document.querySelector("#main h1");
  const title = root && pathname !== "/" ? t(tabOf(pathname).label) : pageTitle;
  // Large-title pattern: the small title appears once the page's own heading scrolls away.
  const showTitle = titleGone || !hasH1;

  useEffect(() => {
    const onScroll = () => setScrolled(scrollY > 2);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);
  // Sticky things inside pages sit under the bar (--header-h), and slide up with it in the reader.
  useEffect(() => {
    const el = ref.current!;
    const apply = () => document.documentElement.style.setProperty("--header-h", hidden ? "0px" : `${el.offsetHeight}px`);
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => ro.disconnect();
  }, [hidden]);

  const Chevron = rtl() ? ChevronRight : ChevronLeft;
  return (
    <header
      ref={ref}
      className={`chrome fixed inset-x-0 top-0 z-40 bg-surface pt-[env(safe-area-inset-top)] transition-[transform,border-color] duration-200 ${
        scrolled ? "border-b border-rule" : "border-b border-transparent"
      } ${hidden ? "-translate-y-full" : ""}`}
    >
      <div className="relative flex h-14 items-center px-1">
        <div className="flex min-w-12 items-center">
          {!root && (
            <button type="button" onClick={goBack} aria-label={t("mobile.back")} className="press inline-flex h-11 w-11 items-center justify-center rounded-full text-ink">
              <Chevron size={26} strokeWidth={1.9} aria-hidden="true" />
            </button>
          )}
        </div>
        <p
          className={`pointer-events-none absolute inset-x-16 truncate text-center text-[17px] font-semibold transition-opacity duration-150 ${showTitle ? "opacity-100" : "opacity-0"}`}
          aria-hidden={!showTitle}
        >
          {title}
        </p>
        <div className="ms-auto flex items-center">
          {root && (
            <button type="button" onClick={() => openPalette()} aria-label={t("nav.search")} className="press inline-flex h-11 w-11 items-center justify-center rounded-full text-muted">
              <Search size={22} strokeWidth={1.75} aria-hidden="true" />
            </button>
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

function TabBar({ hidden }: { hidden: boolean }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const current = tabOf(pathname);
  const last = useTabMemory((s) => s.last);
  // A dot on the prayer tab when an adhan alert is on but notifications are blocked.
  const adhanOn = usePrayerSettings((s) => FIVE.some((k) => s.adhan.enabled[k]));
  const blocked = adhanOn && typeof Notification !== "undefined" && Notification.permission === "denied";

  const press = (key: string) => {
    const tab = TABS.find((x) => x.key === key)!;
    haptic("light");
    if (tab.key === current.key) {
      // Native behaviour: first tap scrolls to the top, the next one returns to the tab's root.
      if (scrollY > 8) scrollTo({ top: 0, behavior: reduceMotion() ? "auto" : "smooth" });
      else if (pathname !== tab.root) navigate(tab.root);
      return;
    }
    navigate(last[tab.key] ?? tab.root, { state: { restorePath: true } });
  };

  return (
    <nav aria-label={t("nav.sections")} className={`chrome border-t border-rule bg-surface transition-transform duration-200 ${hidden ? "pointer-events-none translate-y-full" : ""}`} aria-hidden={hidden}>
      <ul className="grid h-14 grid-cols-6">
        {TABS.map((tab) => {
          const active = tab.key === current.key;
          return (
            <li key={tab.key}>
              <button
                type="button"
                onClick={() => press(tab.key)}
                aria-current={active ? "page" : undefined}
                tabIndex={hidden ? -1 : 0}
                className={`relative flex h-full w-full min-w-0 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${active ? "text-ink" : "text-muted"}`}
              >
                {active && <span className="absolute top-0 left-1/2 h-[3px] w-6 -translate-x-1/2 rounded-b-full bg-accent" aria-hidden="true" />}
                <span className="relative">
                  <tab.icon size={22} strokeWidth={active ? 2.1 : 1.75} className={active ? "text-accent" : ""} aria-hidden="true" />
                  {tab.key === "prayer" && blocked && <span className="absolute -end-1 -top-0.5 h-2 w-2 rounded-full bg-warn" aria-hidden="true" />}
                </span>
                <span className="max-w-full truncate px-0.5">{t(tab.label)}</span>
              </button>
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
    const apply = () => document.documentElement.style.setProperty("--dock-h", `${el.offsetHeight - (tabsHidden ? 56 : 0)}px`);
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => ro.disconnect();
  }, [tabsHidden]);
  return (
    <div ref={ref} className={`fixed inset-x-0 bottom-0 z-40 transition-transform duration-200 ${tabsHidden ? "translate-y-14" : ""}`}>
      <PlayerBar />
      <TabBar hidden={tabsHidden} />
      <div className="pb-safe bg-surface" />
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
    const tabSwitch = tabOf(from).key !== tabOf(to).key || !!(loc.state as { restorePath?: boolean } | null)?.restorePath;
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
      <main id="main" className="container-page" tabIndex={-1}>
        <Suspense fallback={<RouteFallback />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}

export default function MobileShell() {
  const { pathname, search } = useLocation();
  const keyboard = useKeyboardOpen();
  const remember = useTabMemory((s) => s.set);
  const focus = isFocusScreen(pathname);

  useEffect(() => {
    remember(tabOf(pathname).key, pathname + search);
  }, [pathname, search, remember]);

  return (
    <div style={{ paddingBottom: "calc(var(--dock-h, 0px) + 16px)" }}>
      <AppBar />
      <Screen />
      <Dock tabsHidden={focus || keyboard} />
      <Overlays />
      <UpdatePrompt />
      <SmartInstallPrompt />
      <InstallDialog />
      <Toaster />
      <AdhanScheduler />
    </div>
  );
}
