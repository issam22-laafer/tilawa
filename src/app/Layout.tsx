import { Suspense, useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CommandPalette } from "@/components/CommandPalette";
import { CityDialog } from "@/features/prayer/CityDialog";

function OfflineBanner() {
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
    <p role="status" className="border-b border-rule py-2 text-center text-[14px] text-muted">
      {t("common.offline")}
    </p>
  );
}

export function Layout() {
  const { t } = useTranslation();
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[70] focus:bg-bg focus:px-3 focus:py-2"
      >
        {t("nav.skip")}
      </a>
      <OfflineBanner />
      <Header />
      <main id="main" className="container-page">
        <Suspense fallback={<div className="min-h-[60vh]" />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <CommandPalette />
      <CityDialog />
    </>
  );
}

/** Legacy pages carry their own dark full-bleed styles until rebuilt; render them outside the column. */
export function LegacyLayout() {
  return (
    <>
      <Header />
      <Suspense fallback={<div className="min-h-[60vh]" />}>
        <Outlet />
      </Suspense>
      <CommandPalette />
      <CityDialog />
    </>
  );
}
