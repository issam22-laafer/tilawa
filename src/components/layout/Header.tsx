import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Moon, Search, Sun } from "lucide-react";
import { useUi } from "@/components/ui/uiStore";
import { IconButton } from "@/components/ui/IconButton";
import { isDarkTheme, useSettings, type Lang } from "@/features/settings/store";
import { activeSection, SECTIONS } from "./nav";
import { QuickSettings } from "./QuickSettings";

export const LANGS: { code: Lang; label: string }[] = [
  { code: "ar", label: "العربية" },
  { code: "en", label: "English" },
  { code: "fr", label: "Français" },
];

/** The app mark (phone app bar, PWA): the first letter of the site name on the accent. */
export function LogoMark({ size = 40 }: { size?: number }) {
  const { t } = useTranslation();
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-[var(--r-md)] bg-accent pb-[0.12em] font-display font-bold leading-none text-on-accent"
      style={{ width: size, height: size, fontSize: size * 0.55 }}
      aria-hidden="true"
    >
      {t("site.name").trim()[0]}
    </span>
  );
}

/**
 * Desktop and tablet header (the original preview): the logo in Amiri on the start side; text nav, a pill search
 * that opens the Ctrl K palette, and theme / settings icon buttons on the end side. No background, no border at
 * the top of the page; after 80px it sticks on the paper (blur + hairline) and tightens from 28px to 14px.
 */
export function Header() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const openPalette = useUi((s) => s.openPalette);
  const theme = useSettings((s) => s.theme);
  const setTheme = useSettings((s) => s.setTheme);
  const current = activeSection(pathname);
  const dark = isDarkTheme(theme);
  const mac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
  const [stuck, setStuck] = useState(false);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const onScroll = () => setStuck(scrollY > 80);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);
  // Sticky toolbars inside pages sit under the header.
  useEffect(() => {
    const el = ref.current!;
    const apply = () => document.documentElement.style.setProperty("--header-h", `${el.offsetHeight}px`);
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <header
      ref={ref}
      className={`chrome sticky top-0 z-20 border-b transition-[padding,background-color,border-color] duration-[var(--dur-base)] print:hidden ${
        stuck ? "border-border bg-bg/92 py-3.5 supports-[backdrop-filter]:backdrop-blur-[12px]" : "border-transparent py-7"
      }`}
    >
      <div className="container-page flex items-center gap-6">
        <Link to="/" className={`shrink-0 font-display font-bold leading-none text-text transition-[font-size] duration-[var(--dur-base)] ${stuck ? "text-[24px]" : "text-[30px]"}`}>
          {t("site.name")}
        </Link>

        <nav aria-label={t("nav.sections")} className="ms-auto min-w-0">
          <ul className="flex items-center gap-x-5 overflow-x-auto [scrollbar-width:none] lg:gap-x-6">
            {SECTIONS.map((s) => {
              const active = current === s.key;
              return (
                <li key={s.key}>
                  <Link
                    to={s.to}
                    aria-current={active ? "page" : undefined}
                    className={`relative inline-flex min-h-11 items-center whitespace-nowrap text-[15px] after:absolute after:inset-x-0 after:bottom-1 after:h-0.5 after:rounded-full after:content-[''] ${
                      active ? "font-semibold text-text after:bg-accent" : "text-text-2 hover:text-text"
                    }`}
                  >
                    {/* The preview's labels: القرآن · الاستماع · الأحاديث · مواقيت الصلاة · الأذكار · مكتبتي. */}
                    <span className="lg:hidden">{t(s.short)}</span>
                    <span className="hidden lg:inline">{t(s.key === "prayer" ? s.label : s.short)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => openPalette()}
            className="press flex h-10 w-40 items-center gap-2 rounded-full border border-border-input px-3.5 text-[15px] text-text-3 hover:bg-[color-mix(in_oklab,var(--text)_5%,transparent)] xl:w-48"
          >
            <Search size={18} strokeWidth={1.5} className="shrink-0 text-text-2" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate text-start">{t("nav.searchShort")}</span>
            <kbd className="hidden shrink-0 font-ui text-[13px] xl:inline" dir="ltr">
              {mac ? "⌘K" : "Ctrl K"}
            </kbd>
          </button>
          <IconButton label={dark ? t("nav.toLight") : t("nav.toDark")} onClick={() => setTheme(dark ? "light" : "dark")}>
            {dark ? <Sun size={20} strokeWidth={1.5} /> : <Moon size={20} strokeWidth={1.5} />}
          </IconButton>
          <QuickSettings />
        </div>
      </div>
    </header>
  );
}
