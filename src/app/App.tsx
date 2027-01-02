import { lazy, useEffect, useLayoutEffect, useRef } from "react";
import { Navigate, Route, Routes, useLocation, useNavigationType, useParams } from "react-router-dom";
import { DirectionProvider } from "@radix-ui/react-direction";
import { Layout } from "./Layout";
import { lazyNow } from "@/lib/lazyNow";
import { keepWarsh } from "@/lib/warsh";
import Home from "@/routes/Home";
import NotFound from "@/routes/NotFound";
import { applyTheme, QURAN_FONT_FAMILY, useSettings } from "@/features/settings/store";
import { applyLang } from "@/lib/i18n";
import { useTranslation } from "react-i18next";
import { SITE_URL } from "@/config/app";
import { TRANSFER_RESULT } from "@/lib/storage";
import { toast } from "@/components/ui/Toast";
import { useLibrary } from "@/features/library/store";

// Route-level code splitting.
const QuranIndex = lazyNow(() => import("@/routes/QuranIndex"));
const Surah = lazyNow(() => import("@/routes/Surah"));
const Mushaf = lazyNow(() => import("@/routes/Mushaf"));
const PrayerTimes = lazyNow(() => import("@/routes/PrayerTimes"));
const PrayerCalendar = lazyNow(() => import("@/routes/PrayerCalendar"));
const PrayerCity = lazyNow(() => import("@/routes/PrayerCity"));
const Qibla = lazyNow(() => import("@/routes/Qibla"));
const PrayerLog = lazyNow(() => import("@/routes/PrayerLog"));
const Adhkar = lazyNow(() => import("@/routes/Adhkar"));
const AdhkarCategory = lazyNow(() => import("@/routes/AdhkarCategory"));
const Sunan = lazyNow(() => import("@/routes/Sunan"));
const SunanCategory = lazyNow(() => import("@/routes/SunanCategory"));
const Duas = lazyNow(() => import("@/routes/Duas"));
const DuasSubject = lazyNow(() => import("@/routes/DuasSubject"));
const Habits = lazyNow(() => import("@/routes/Habits"));
const Tasbih = lazyNow(() => import("@/routes/Tasbih"));
const Library = lazyNow(() => import("@/routes/Library"));
const Listen = lazyNow(() => import("@/routes/Listen"));
const ReciterPage = lazyNow(() => import("@/routes/ReciterPage"));
const Settings = lazyNow(() => import("@/routes/Settings"));
const About = lazyNow(() => import("@/routes/About"));
const OfflineDownloads = lazyNow(() => import("@/routes/OfflineDownloads"));
const HadithHome = lazyNow(() => import("@/routes/HadithHome"));
const HadithBook = lazyNow(() => import("@/routes/HadithBook"));
const HadithSection = lazyNow(() => import("@/routes/HadithSection"));
const HadithItem = lazyNow(() => import("@/routes/HadithItem"));
const More = lazyNow(() => import("@/routes/More"));
const Gallery = import.meta.env.DEV ? lazy(() => import("@/dev/Gallery")) : () => null;
const Juz = lazyNow(() => import("@/routes/Juz"));
const Search = lazyNow(() => import("@/routes/Search"));

/** /continue (PWA shortcut): jump to the last-read ayah, or the start of the mushaf. */
function ContinueRedirect() {
  const last = useLibrary((s) => s.readingMark ?? s.lastRead);
  const book = useLibrary((s) => !!s.lastRead?.book);
  const { search } = useLocation(); // e.g. ?memo=1 from the memorization tile
  // Whoever reads in the mushaf goes back to it.
  if (book) return <Navigate to={`/mushaf${search}`} replace />;
  return <Navigate to={`${last ? `/surah/${last.surah}/${last.ayah}` : "/surah/1"}${search}`} replace />;
}

function SorahRedirect() {
  const { id } = useParams();
  return <Navigate to={`/surah/${id}`} replace />;
}

function useThemeAndLang() {
  const theme = useSettings((s) => s.theme);
  const lang = useSettings((s) => s.lang);
  const uiScale = useSettings((s) => s.uiScale);
  const reduceMotion = useSettings((s) => s.reduceMotion);

  // Interface text size (Settings › Appearance) and the in-app "Reduce motion".
  useEffect(() => {
    const root = document.getElementById("root");
    if (root) root.style.setProperty("zoom", uiScale && uiScale !== 1 ? String(uiScale) : "");
  }, [uiScale]);
  useEffect(() => {
    document.documentElement.classList.toggle("reduce-motion", reduceMotion === true);
  }, [reduceMotion]);
  // The chosen Quran font everywhere Quran text shows (ayah of the day, player, tafsir, search), not only the reader.
  const quranFont = useSettings((s) => s.quranFont);
  useEffect(() => {
    document.documentElement.style.setProperty("--font-quran", QURAN_FONT_FAMILY[quranFont] ?? "");
  }, [quranFont]);
  const warsh = useSettings((s) => s.riwaya === "warsh");
  useEffect(() => {
    if (!warsh) return;
    const id = setTimeout(() => void keepWarsh().catch(() => {}), 3000);
    return () => clearTimeout(id);
  }, [warsh]);

  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => applyTheme(theme);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);

  useEffect(() => {
    void applyLang(lang);
  }, [lang]);
}

/**
 * Scroll memory: new pages start at the top; Back/Forward return to where you were.
 * Positions are saved continuously per history entry (content loads async, so restore waits
 * until the page is tall enough).
 */
function useScrollMemory() {
  const { key, hash, state, pathname, search } = useLocation();
  const navType = useNavigationType();
  const keepScroll = !!(state as { keepScroll?: boolean } | null)?.keepScroll;
  // Switching phone tabs returns to where that screen was left (per path, not per history entry).
  const restorePath = !!(state as { restorePath?: boolean } | null)?.restorePath;
  const pathKey = `scrollp:${pathname}${search}`;

  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  }, []);

  // History entry already positioned (guards StrictMode's double effect run and the first load).
  const handled = useRef<string | null>(null);

  // Layout effect: the listener is removed during the commit, before the browser clamps the
  // scroll position for the (shorter) next page — otherwise that clamped value would be saved.
  useLayoutEffect(() => {
    let pending: number | null = null;
    let saving: ReturnType<typeof setTimeout> | undefined;
    const write = () => {
      clearTimeout(saving);
      saving = undefined;
      if (pending == null) return;
      sessionStorage.setItem(`scroll:${key}`, String(pending));
      sessionStorage.setItem(pathKey, String(pending));
      pending = null;
    };
    // Written a few times a second, not at every frame: storage makes the scrolling wait.
    const save = () => {
      pending = Math.round(scrollY); // read now, not when it is written
      saving ??= setTimeout(write, 200);
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    // A fresh page load always has key "default"; never restore a stale offset into it.
    const isInitial = handled.current === null;
    const already = handled.current === `${key}${hash}`;
    handled.current = `${key}${hash}`;
    if (already) {
      /* same entry re-run: only re-attach the listener */
    } else if (/^\/surah\//.test(pathname) && (navType === "POP" || restorePath)) {
      /* the reader goes back to the ayah that was on screen (Surah.tsx), not to a number of pixels: its ayahs are measured as they come near */
    } else if ((navType === "POP" || restorePath) && !isInitial) {
      const y = Number(sessionStorage.getItem(navType === "POP" ? `scroll:${key}` : pathKey) || 0);
      let tries = 0;
      const restore = () => {
        if (document.documentElement.scrollHeight - innerHeight >= y || tries++ > 60) window.scrollTo(0, y);
        else timer = setTimeout(restore, 50);
      };
      restore();
    } else if (!hash && !isInitial && !keepScroll) window.scrollTo(0, 0);
    window.addEventListener("scroll", save, { passive: true });
    window.addEventListener("pagehide", write);
    return () => {
      clearTimeout(timer);
      write();
      window.removeEventListener("scroll", save);
      window.removeEventListener("pagehide", write);
    };
  }, [key, hash, navType, keepScroll, restorePath, pathKey]);
}

/** Canonical and og:url follow the route on the brand's domain; the old-site hand-off reports its result once. */
function useBrandHousekeeping() {
  const { pathname } = useLocation();
  const { t } = useTranslation();
  useEffect(() => {
    // An ayah link (/surah/2/255) is the surah's page scrolled to an ayah: its canonical is the surah, not a duplicate page.
    // So is each page of the mushaf.
    const path = pathname.replace(/^(\/surah\/\d+)\/\d+\/?$/, "$1").replace(/^(\/mushaf)\/.*$/, "$1");
    const url = `${SITE_URL}${path === "/" ? "/" : path}`;
    // The shell for routes without a page of their own (app.html) has neither tag yet.
    const tag = (selector: string, make: () => HTMLElement) => document.querySelector(selector) ?? document.head.appendChild(make());
    tag('link[rel="canonical"]', () => Object.assign(document.createElement("link"), { rel: "canonical" })).setAttribute("href", url);
    tag('meta[property="og:url"]', () => {
      const m = document.createElement("meta");
      m.setAttribute("property", "og:url");
      return m;
    }).setAttribute("content", url);
  }, [pathname]);
  useEffect(() => {
    const result = sessionStorage.getItem(TRANSFER_RESULT);
    if (!result) return;
    sessionStorage.removeItem(TRANSFER_RESULT);
    toast(result === "imported" ? t("settings.imported") : result === "ok" ? t("brand.transferOk") : t("brand.transferFailed"), { duration: 6000 });
  }, [t]);
}

export default function App() {
  useThemeAndLang();
  useScrollMemory();
  useBrandHousekeeping();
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
        <Route path="mushaf/:page?" element={<Mushaf />} />
        <Route path="juz/:n" element={<Juz />} />
        <Route path="search" element={<Search />} />
        <Route path="prayer-times" element={<PrayerTimes />} />
        <Route path="prayer-times/calendar" element={<PrayerCalendar />} />
        <Route path="prayer-times/qibla" element={<Qibla />} />
        <Route path="prayer-times/log" element={<PrayerLog />} />
        <Route path="prayer-times/:city" element={<PrayerCity />} />
        <Route path="adhkar" element={<Adhkar />} />
        <Route path="adhkar/:slug" element={<AdhkarCategory />} />
        <Route path="sunan" element={<Sunan />} />
        <Route path="sunan/:slug" element={<SunanCategory />} />
        <Route path="duas" element={<Duas />} />
        <Route path="duas/:slug" element={<DuasSubject />} />
        <Route path="tasbih" element={<Tasbih />} />
        <Route path="habits" element={<Habits />} />
        <Route path="library" element={<Library />} />
        <Route path="listen" element={<Listen />} />
        <Route path="listen/:id" element={<ReciterPage />} />
        <Route path="more" element={<More />} />
        <Route path="hadith" element={<HadithHome />} />
        <Route path="hadith/:book" element={<HadithBook />} />
        <Route path="hadith/:book/section/:n" element={<HadithSection />} />
        <Route path="hadith/:book/:number" element={<HadithItem />} />
        <Route path="settings" element={<Settings />} />
        <Route path="settings/offline" element={<OfflineDownloads />} />
        <Route path="about" element={<About />} />
        {/* Development builds only: the component gallery is never part of production routes. */}
        {import.meta.env.DEV && <Route path="dev/ui" element={<Gallery />} />}
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route path="continue" element={<ContinueRedirect />} />
      <Route path="sorah/:id" element={<SorahRedirect />} />
      <Route path="PrayerTimes" element={<Navigate to="/prayer-times" replace />} />
    </Routes>
    </DirectionProvider>
  );
}
