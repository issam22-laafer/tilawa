import { lazy, useEffect } from "react";
import { Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";
import { DirectionProvider } from "@radix-ui/react-direction";
import { Layout } from "./Layout";
import Home from "@/routes/Home";
import NotFound from "@/routes/NotFound";
import { isDarkTheme, useSettings } from "@/features/settings/store";
import { applyLang } from "@/lib/i18n";

// Route-level code splitting.
const QuranIndex = lazy(() => import("@/routes/QuranIndex"));
const Surah = lazy(() => import("@/routes/Surah"));
const PrayerTimes = lazy(() => import("@/routes/PrayerTimes"));
const PrayerCalendar = lazy(() => import("@/routes/PrayerCalendar"));
const Qibla = lazy(() => import("@/routes/Qibla"));
const Adhkar = lazy(() => import("@/routes/Adhkar"));
const AdhkarCategory = lazy(() => import("@/routes/AdhkarCategory"));
const Tasbih = lazy(() => import("@/routes/Tasbih"));
const Library = lazy(() => import("@/routes/Library"));
const Listen = lazy(() => import("@/routes/Listen"));
const ReciterPage = lazy(() => import("@/routes/ReciterPage"));
const Settings = lazy(() => import("@/routes/Settings"));
const About = lazy(() => import("@/routes/About"));

function SorahRedirect() {
  const { id } = useParams();
  return <Navigate to={`/surah/${id}`} replace />;
}

function useThemeAndLang() {
  const theme = useSettings((s) => s.theme);
  const lang = useSettings((s) => s.lang);

  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = isDarkTheme(theme);
      document.documentElement.classList.toggle("dark", dark);
      document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => {
        m.content = dark ? "#141412" : "#F6F2EA";
      });
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);

  useEffect(() => {
    void applyLang(lang);
  }, [lang]);
}

/** Scroll to top on navigation (except in-page hashes and deep links that scroll themselves). */
function useScrollReset() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);
}

export default function App() {
  useThemeAndLang();
  useScrollReset();
  const lang = useSettings((s) => s.lang);
  // Radix primitives (tabs, menus, sliders) default to LTR unless told otherwise.
  return (
    <DirectionProvider dir={lang === "ar" ? "rtl" : "ltr"}>
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="quran" element={<QuranIndex />} />
        <Route path="surah/:id" element={<Surah />} />
        <Route path="surah/:id/:ayah" element={<Surah />} />
        <Route path="prayer-times" element={<PrayerTimes />} />
        <Route path="prayer-times/calendar" element={<PrayerCalendar />} />
        <Route path="prayer-times/qibla" element={<Qibla />} />
        <Route path="adhkar" element={<Adhkar />} />
        <Route path="adhkar/:slug" element={<AdhkarCategory />} />
        <Route path="tasbih" element={<Tasbih />} />
        <Route path="library" element={<Library />} />
        <Route path="listen" element={<Listen />} />
        <Route path="listen/:id" element={<ReciterPage />} />
        <Route path="settings" element={<Settings />} />
        <Route path="about" element={<About />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route path="sorah/:id" element={<SorahRedirect />} />
      <Route path="PrayerTimes" element={<Navigate to="/prayer-times" replace />} />
    </Routes>
    </DirectionProvider>
  );
}
