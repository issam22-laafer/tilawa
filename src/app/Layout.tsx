import { Suspense, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { activeSection, isBookPath } from "@/components/layout/nav";
import { useTranslation } from "react-i18next";
import { Wifi, WifiOff } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Toaster } from "@/components/ui/Toast";
import { AdhanScheduler } from "@/features/prayer/AdhanScheduler";
import { PlayerBar } from "@/features/player/PlayerBar";
import { usePlayer } from "@/features/player/store";
import { AskHafs } from "@/features/recite/AskHafs";
import { checkSaved, useRecite } from "@/features/recite/store";
import { PageError } from "@/components/ui/PageError";
import { useUi } from "@/components/ui/uiStore";
import { InstallPopup, UpdatePrompt } from "@/features/pwa/PwaLines";
import { InstallDialog } from "@/features/pwa/InstallDialog";
import { dropLeftovers } from "@/lib/offline";
import { lazyNow, loadAhead } from "@/lib/lazyNow";
import { setBookOpen, useIsMobile } from "@/lib/useIsMobile";
import MobileShell from "@/components/mobile/MobileShell";

// Overlays load on first open, keeping them out of the initial bundle.
const CommandPalette = lazyNow(() => import("@/components/CommandPalette").then((m) => ({ default: m.CommandPalette })));
const CityDialog = lazyNow(() => import("@/features/prayer/CityDialog").then((m) => ({ default: m.CityDialog })));
const PlayerSheet = lazyNow(() => import("@/features/player/PlayerSheet").then((m) => ({ default: m.PlayerSheet })));
const ReciteBar = lazyNow(() => import("@/features/recite/ReciteBar").then((m) => ({ default: m.ReciteBar })));
const ReciterPicker = lazyNow(() => import("@/features/player/ReciterPicker").then((m) => ({ default: m.ReciterPicker })));

/** Mount a lazy overlay once it has been opened at least once (keeps close animations/state). */
function useOnce(open: boolean) {
  const [seen, setSeen] = useState(open);
  useEffect(() => {
    if (open) setSeen(true);
  }, [open]);
  return seen || open;
}

/** One overlay: if its files can't arrive, the page stays; it is tried again on the next page. */
function Over({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <PageError at={pathname} quiet>
      <Suspense fallback={null}>{children}</Suspense>
    </PageError>
  );
}

export function Overlays() {
  const openPalette = useUi((s) => s.openPalette);
  // Every screen and panel, once the first one has settled.
  useEffect(() => {
    const id = setTimeout(loadAhead, 1200);
    return () => clearTimeout(id);
  }, []);
  // ⌘K / Ctrl+K anywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Start loading the palette as soon as Ctrl/⌘ goes down, before "K" arrives.
      if (e.key === "Control" || e.key === "Meta") void import("@/components/CommandPalette");
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openPalette();
      }
      // "/" also opens it, unless the user is typing somewhere.
      const el = e.target as HTMLElement;
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !el.closest("input, textarea, select, [contenteditable='true']")) {
        e.preventDefault();
        openPalette();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openPalette]);
  const palette = useOnce(useUi((s) => s.paletteOpen));
  const city = useOnce(useUi((s) => s.cityOpen));
  const sheet = useOnce(usePlayer((s) => s.expanded));
  const picker = useOnce(usePlayer((s) => s.pickerOpen));
  const recite = useOnce(useRecite((s) => s.status !== "off"));
  // Known before the first tap: on iPhones the microphone opens only within it.
  useEffect(() => void checkSaved(), []);
  useEffect(() => {
    const id = setTimeout(() => void dropLeftovers().catch(() => {}), 6000);
    return () => clearTimeout(id);
  }, []);
  // One boundary each: the first open of one overlay (its chunk loading) must not hide the others, which
  // unmounted the open player sheet's effects for a moment when the reciter picker first opened over it.
  return (
    <>
      <Over>{palette && <CommandPalette />}</Over>
      <Over>{city && <CityDialog />}</Over>
      <Over>{sheet && <PlayerSheet />}</Over>
      <Over>{picker && <ReciterPicker />}</Over>
      <Over>{recite && <ReciteBar />}</Over>
      <AskHafs />
    </>
  );
}

/** Offline line: a quiet 32px strip (never red). On reconnect it says "Back online" for 2 s, then leaves. */
export function OfflineBanner({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  const [state, setState] = useState<"online" | "offline" | "back">(navigator.onLine ? "online" : "offline");
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const on = () => {
      setState((s) => (s === "offline" ? "back" : s));
      timer = setTimeout(() => setState("online"), 2000);
    };
    const off = () => {
      clearTimeout(timer);
      setState("offline");
    };
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  if (state === "online") return null;
  const Icon = state === "offline" ? WifiOff : Wifi;
  return (
    <p role="status" className={`chrome flex min-h-8 items-center justify-center gap-2 bg-surface-2 px-4 py-1 text-center text-[13px] text-text-2 ${className}`}>
      <Icon size={16} strokeWidth={1.5} className={`shrink-0 ${state === "offline" ? "text-warning" : "text-success"}`} aria-hidden="true" />
      {state === "offline" ? t("common.offline") : t("common.backOnline")}
    </p>
  );
}

export function RouteFallback() {
  return (
    <div className="min-h-[100dvh] space-y-3 pt-10" aria-hidden="true">
      <div className="skeleton h-9 w-48" />
      <div className="skeleton h-4 w-72" />
      <div className="skeleton mt-8 h-24 w-full max-w-[var(--w-list)] rounded-[var(--r-md)]" />
    </div>
  );
}

/**
 * Desktop's fixed bottom container: the mini player (when active), then the safe area.
 * Its height goes to --dock-h so content and toasts never hide behind it.
 */
function BottomDock() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const apply = () => document.documentElement.style.setProperty("--dock-h", `${el.offsetHeight}px`);
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} className="fixed end-0 bottom-0 start-[var(--rail-w)] z-30">
      <PlayerBar />
      <div className="pb-safe" />
    </div>
  );
}


/** Phones get the app shell; tablets and desktops keep the website layout unchanged. */
export function Layout() {
  const mobile = useIsMobile();
  const book = isBookPath(useLocation().pathname);
  useLayoutEffect(() => setBookOpen(book), [book]);
  useEffect(() => {
    document.documentElement.classList.toggle("is-mobile", mobile);
  }, [mobile]);
  return mobile ? <MobileShell /> : <DesktopLayout />;
}

function DesktopLayout() {
  const { t } = useTranslation();
  // The page takes its section's hue (see data-section in index.css).
  const { pathname } = useLocation();
  const section = activeSection(pathname) ?? undefined;
  // The mushaf has the window to itself, down to the player: its own bar (Mushaf.tsx) has the way back.
  const book = isBookPath(pathname);
  useLayoutEffect(() => {
    if (book) document.documentElement.style.setProperty("--header-h", "0px");
  }, [book]);
  return (
    <div className={book ? "fixed inset-x-0 top-0 flex flex-col" : "ps-[var(--rail-w)]"} style={book ? { bottom: "var(--dock-h, 0px)" } : { paddingBottom: "calc(var(--dock-h, 0px) + 16px)" }}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[70] focus:bg-bg focus:px-3 focus:py-2"
      >
        {t("nav.skip")}
      </a>
      <OfflineBanner />
      {!book && <Header />}
      {/* At least a screen tall, so the footer starts below the fold while a page loads its data instead of
          showing at the top and jumping down (the main source of layout shift on desktop). */}
      <main id="main" className={book ? "min-h-0 flex-1" : "container-page min-h-[100dvh]"} tabIndex={-1} data-section={section}>
        <PageError at={pathname}>
          <Suspense fallback={<RouteFallback />}>
            <Outlet />
          </Suspense>
        </PageError>
      </main>
      {!book && <Footer />}
      <BottomDock />
      <Overlays />
      <UpdatePrompt />
      <InstallDialog />
      <InstallPopup />
      <Toaster />
      <AdhanScheduler />
    </div>
  );
}
