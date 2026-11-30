import { lazy, useEffect } from "react";
import { Navigate, Route, Routes, useParams } from "react-router-dom";
import { Layout, LegacyLayout } from "./Layout";
import Home from "@/routes/Home";
import Placeholder from "@/routes/Placeholder";
import NotFound from "@/routes/NotFound";
import { isDarkTheme, useSettings } from "@/features/settings/store";
import { applyLang } from "@/lib/i18n";

// Legacy pages — replaced in phases 2 and 4.
const LegacyQuran = lazy(() => import("@/components/Quran.jsx"));
const LegacySurah = lazy(() => import("@/components/Sorah.jsx"));
const LegacyPrayer = lazy(() => import("@/components/PrayerTime.jsx"));

function SorahRedirect() {
  const { id } = useParams();
  return <Navigate to={`/surah/${id}`} replace />;
}

function useThemeAndLang() {
  const theme = useSettings((s) => s.theme);
  const lang = useSettings((s) => s.lang);

  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => document.documentElement.classList.toggle("dark", isDarkTheme(theme));
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);

  useEffect(() => applyLang(lang), [lang]);
}

export default function App() {
  useThemeAndLang();
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="listen/*" element={<Placeholder titleKey="nav.listen" />} />
        <Route path="adhkar/*" element={<Placeholder titleKey="nav.adhkar" />} />
        <Route path="tasbih" element={<Placeholder titleKey="nav.adhkar" />} />
        <Route path="library" element={<Placeholder titleKey="nav.library" />} />
        <Route path="settings" element={<Placeholder titleKey="nav.settings" />} />
        <Route path="about" element={<Placeholder titleKey="footer.about" />} />
        <Route path="prayer-times/calendar" element={<Placeholder titleKey="prayer.monthly" />} />
        <Route path="prayer-times/qibla" element={<Placeholder titleKey="prayer.qibla" />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route element={<LegacyLayout />}>
        <Route path="quran" element={<LegacyQuran />} />
        <Route path="surah/:id" element={<LegacySurah />} />
        <Route path="surah/:id/:ayah" element={<LegacySurah />} />
        <Route path="prayer-times" element={<LegacyPrayer />} />
      </Route>
      <Route path="sorah/:id" element={<SorahRedirect />} />
      <Route path="PrayerTimes" element={<Navigate to="/prayer-times" replace />} />
    </Routes>
  );
}
