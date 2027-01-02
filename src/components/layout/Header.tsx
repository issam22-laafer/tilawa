import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Heart, Search } from "lucide-react";
import { useThemeToggle } from "./ThemeToggle";
import { useUi } from "@/components/ui/uiStore";
import { IconButton } from "@/components/ui/IconButton";
import { type Lang } from "@/features/settings/store";
import { activeSection, SECTIONS } from "./nav";
import { QuickSettings } from "./QuickSettings";
import { Wordmark } from "./Brand";
import { LanguageMenu } from "./LanguageMenu";
import { BRAND } from "@/config/brand";

export const LANGS: { code: Lang; label: string }[] = [
  { code: "ar", label: "العربية" },
  { code: "en", label: "English" },
  { code: "fr", label: "Français" },
];

/**
 * Desktop and tablet header (the original preview): the wordmark (seal + name) on the start side; text nav, a pill search
 * that opens the Ctrl K palette, and theme / settings icon buttons on the end side. No background, no border at
 * the top of the page; after 80px it sticks on the paper (blur + hairline) and tightens from 28px to 14px.
 */
export function Header() {
  const { t, i18n } = useTranslation();
  const { pathname } = useLocation();
  const openPalette = useUi((s) => s.openPalette);
  const themeToggle = useThemeToggle();
  const current = activeSection(pathname);
  const mac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
  const [stuck, setStuck] = useState(false);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    // Hysteresis: compact past 80px, full again only near the top, so it can never flip back and forth.
    const onScroll = () => setStuck((was) => (was ? scrollY > 24 : scrollY > 80));
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);
  // Sticky toolbars inside pages sit under the header (--header-h).
  useEffect(() => {
    const el = ref.current!;
    const apply = () => document.documentElement.style.setProperty("--header-h", `${el.offsetHeight}px`);
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el, { box: "border-box" }); // the shrink is padding: watch the whole box
    return () => ro.disconnect();
  }, []);

  return (
    <header
      ref={ref}
      data-stuck={stuck || undefined}
      // Compact: 28px less padding, given back as bottom margin in the same transition, so the header's
      // footprint never changes — shrinking moves neither the content nor the scroll position (which used to
      // pull the page back under the threshold and make it flicker). Always on the page colour: text never shows
      // through the bar, not even in the first pixels of a scroll.
      className={`chrome sticky top-0 z-20 border-b transition-[padding,margin,border-color] duration-[var(--dur-base)] print:hidden ${
        stuck ? "mb-7 border-border bg-bg/92 py-3.5 supports-[backdrop-filter]:backdrop-blur-[12px]" : "mb-0 border-transparent bg-bg py-7"
      }`}
    >
      <div className="container-page flex items-center gap-4 lg:gap-6">
        <Link to="/" aria-label={t("site.name")} className="shrink-0">
          {/* On a tablet the mark alone, so that the eight sections stay in the row. */}
          <Wordmark size={stuck ? 24 : 30} nameClass="max-lg:hidden" />
        </Link>

        <nav aria-label={t("nav.sections")} className="ms-auto min-w-0">
          <ul className="flex items-center gap-x-3 overflow-x-auto [scrollbar-width:none] lg:gap-x-4 xl:gap-x-5">
            {SECTIONS.map((s) => {
              const active = current === s.key;
              return (
                <li key={s.key} data-section={s.key}>
                  <Link
                    to={s.to}
                    aria-current={active ? "page" : undefined}
                    className={`relative inline-flex min-h-11 items-center whitespace-nowrap text-[14px] lg:text-[15px] after:absolute after:inset-x-0 after:bottom-1 after:h-0.5 after:rounded-full after:content-[''] ${
                      active ? "font-semibold text-accent after:bg-accent" : "text-text-2 hover:text-accent"
                    }`}
                  >
                    {/* French has no room for its "Horaires de prière". The preview's labels: القرآن · الاستماع · الأحاديث · مواقيت الصلاة · الأذكار · مكتبتي. */}
                    <span className="xl:hidden">{t(s.short)}</span>
                    <span className="hidden xl:inline">{t(s.key === "prayer" && i18n.language !== "fr" ? s.label : s.short)}</span>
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
            aria-label={t("nav.searchShort")}
            // A narrow window: the icon alone, so every section stays in the row.
            className="press flex h-10 w-10 items-center justify-center gap-2 rounded-full border-border-input text-[15px] text-text-3 hover:bg-[color-mix(in_oklab,var(--text)_5%,transparent)] pointer-coarse:max-xl:h-11 pointer-coarse:max-xl:w-11 xl:w-[174px] xl:border xl:px-3.5"
          >
            <Search size={18} strokeWidth={1.5} className="shrink-0 text-text-2" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate text-start max-xl:hidden">{t("nav.searchShort")}</span>
            <kbd className="hidden shrink-0 font-ui text-[13px] xl:inline" dir="ltr">
              {mac ? "⌘K" : "Ctrl K"}
            </kbd>
          </button>
          {/* With its word in Arabic only: the English and French menus leave no room for it. */}
          {BRAND.supportUrl && (
            <Link
              to="/about#support"
              data-section="honey"
              aria-label={t("support.title")}
              title={t("support.title")}
              className={`press ms-1 inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-full bg-accent-tint text-[14px] font-medium text-on-tint hover:bg-[color-mix(in_oklab,var(--accent)_16%,var(--accent-tint))] pointer-coarse:min-h-11 pointer-coarse:min-w-11 ${i18n.language === "ar" ? "min-[1360px]:px-3.5" : ""}`}
            >
              <Heart size={18} strokeWidth={1.6} className="shrink-0" aria-hidden="true" />
              {i18n.language === "ar" && <span className="hidden min-[1360px]:inline">{t("support.short")}</span>}
            </Link>
          )}
          <LanguageMenu />
          {/* The narrowest tablets change it in the quick settings beside it: the row is the sections'. */}
          <IconButton label={themeToggle.label} onClick={themeToggle.toggle} className="max-[819px]:hidden">
            <themeToggle.icon size={20} strokeWidth={1.5} />
          </IconButton>
          <QuickSettings />
        </div>
      </div>
    </header>
  );
}
