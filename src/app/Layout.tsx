import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Toaster } from "@/components/ui/Toast";
import { AdhanScheduler } from "@/features/prayer/AdhanScheduler";
import { PlayerBar } from "@/features/player/PlayerBar";
import { usePlayer } from "@/features/player/store";
import { useUi } from "@/components/ui/uiStore";
import { IosInstallHint, SmartInstallPrompt, UpdatePrompt } from "@/features/pwa/PwaLines";
import { TabBar } from "@/components/layout/Header";
import { useChrome } from "@/components/layout/nav";
import { InstallDialog } from "@/features/pwa/InstallDialog";
import { useIsMobile } from "@/lib/useIsMobile";
import MobileShell from "@/components/mobile/MobileShell";

// Overlays load on first open, keeping them out of the initial bundle.
const CommandPalette = lazy(() => import("@/components/CommandPalette").then((m) => ({ default: m.CommandPalette })));
const CityDialog = lazy(() => import("@/features/prayer/CityDialog").then((m) => ({ default: m.CityDialog })));
const PlayerSheet = lazy(() => import("@/features/player/PlayerSheet").then((m) => ({ default: m.PlayerSheet })));
const ReciterPicker = lazy(() => import("@/features/player/ReciterPicker").then((m) => ({ default: m.ReciterPicker })));

/** Mount a lazy overlay once it has been opened at least once (keeps close animations/state). */
function useOnce(open: boolean) {
  const [seen, setSeen] = useState(open);
  useEffect(() => {
    if (open) setSeen(true);
  }, [open]);
  return seen || open;
}

const prefetchOverlays = () => {
  void import("@/components/CommandPalette");
  void import("@/features/prayer/CityDialog");
  void import("@/features/player/PlayerSheet");
  void import("@/features/player/ReciterPicker");
};

export function Overlays() {
  const openPalette = useUi((s) => s.openPalette);
  // Fetch overlay chunks once the page is idle so the first Ctrl+K never drops keystrokes.
  useEffect(() => {
    const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1500));
    ric(prefetchOverlays);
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
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openPalette]);
  const palette = useOnce(useUi((s) => s.paletteOpen));
  const city = useOnce(useUi((s) => s.cityOpen));
  const sheet = useOnce(usePlayer((s) => s.expanded));
  const picker = useOnce(usePlayer((s) => s.pickerOpen));
  return (
    <Suspense fallback={null}>
      {palette && <CommandPalette />}
      {city && <CityDialog />}
      {sheet && <PlayerSheet />}
      {picker && <ReciterPicker />}
    </Suspense>
  );
}

export function OfflineBanner({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  const [offline, setOffline] = useState(!navigator.onLine);
  useEffect(() => {
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  if (!offline) return null;
  return (
    <p role="status" className={`border-b border-rule py-2 text-center text-[14px] text-muted ${className}`}>
      {t("common.offline")}
    </p>
  );
}

export function RouteFallback() {
  return (
    <div className="min-h-screen space-y-4 pt-[72px]" aria-hidden="true">
      <div className="skeleton h-8 w-48" />
      <div className="skeleton h-4 w-72" />
    </div>
  );
}

/**
 * The one fixed bottom container: mini player (when active) above the mobile tab bar, then the
 * safe area. Its height goes to --dock-h so content and toasts never hide behind it.
 */
function BottomDock() {
  const ref = useRef<HTMLDivElement>(null);
  const hidden = useChrome((s) => s.hidden);
  useEffect(() => {
    const el = ref.current!;
    const apply = () => document.documentElement.style.setProperty("--dock-h", `${el.offsetHeight}px`);
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} className="fixed inset-x-0 bottom-0 z-40 bg-bg">
      <PlayerBar />
      {!hidden && <TabBar />}
      <div className="pb-safe" />
    </div>
  );
}


/** Phones get the app shell; tablets and desktops keep the website layout unchanged. */
export function Layout() {
  const mobile = useIsMobile();
  useEffect(() => {
    document.documentElement.classList.toggle("is-mobile", mobile);
  }, [mobile]);
  return mobile ? <MobileShell /> : <DesktopLayout />;
}

function DesktopLayout() {
  const { t } = useTranslation();
  return (
    <div style={{ paddingBottom: "calc(var(--dock-h, 0px) + 16px)" }}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[70] focus:bg-bg focus:px-3 focus:py-2"
      >
        {t("nav.skip")}
      </a>
      <OfflineBanner />
      <IosInstallHint />
      <Header />
      <main id="main" className="container-page" tabIndex={-1}>
        <Suspense fallback={<RouteFallback />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <BottomDock />
      <Overlays />
      <UpdatePrompt />
      <SmartInstallPrompt />
      <InstallDialog />
      <Toaster />
      <AdhanScheduler />
    </div>
  );
}
