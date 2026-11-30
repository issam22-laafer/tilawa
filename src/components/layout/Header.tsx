import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import * as Dialog from "@radix-ui/react-dialog";
import * as Dropdown from "@radix-ui/react-dropdown-menu";
import { Check, Download, Languages, Menu, Moon, Search, Settings2, Sun, X } from "lucide-react";
import { startInstall } from "@/features/pwa/InstallDialog";
import { InstallLink } from "@/features/pwa/PwaLines";
import { usePwa } from "@/features/pwa/pwa";
import { lazy, Suspense } from "react";
import { IconButton, ICON } from "@/components/ui/IconButton";
import { useUi } from "@/components/ui/uiStore";
import { isDarkTheme, useSettings, type Lang } from "@/features/settings/store";

export const LANGS: { code: Lang; label: string }[] = [
  { code: "ar", label: "العربية" },
  { code: "en", label: "English" },
  { code: "fr", label: "Français" },
];

export const NAV = [
  { to: "/quran", key: "nav.quran" },
  { to: "/listen", key: "nav.listen" },
  { to: "/prayer-times", key: "nav.prayer" },
  { to: "/adhkar", key: "nav.adhkar" },
  { to: "/library", key: "nav.library" },
] as const;

function ThemeToggle() {
  const { t } = useTranslation();
  const theme = useSettings((s) => s.theme);
  const setTheme = useSettings((s) => s.setTheme);
  const dark = isDarkTheme(theme);
  return (
    <IconButton label={dark ? t("nav.toLight") : t("nav.toDark")} onClick={() => setTheme(dark ? "light" : "dark")}>
      {dark ? <Sun {...ICON} /> : <Moon {...ICON} />}
    </IconButton>
  );
}

/** Header language menu: icon + current language code, opening a plain list. */
function LanguageMenu() {
  const { t } = useTranslation();
  const lang = useSettings((s) => s.lang);
  const setLang = useSettings((s) => s.setLang);
  return (
    <Dropdown.Root>
      <Dropdown.Trigger asChild>
        <button
          type="button"
          aria-label={t("footer.language")}
          className="inline-flex h-10 min-w-10 items-center justify-center gap-1.5 text-[13px] uppercase text-muted hover:text-ink sm:px-2"
        >
          <Languages size={20} strokeWidth={1.6} aria-hidden="true" />
          <span aria-hidden="true" className="hidden sm:inline">{lang}</span>
        </button>
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content align="end" sideOffset={4} collisionPadding={12} className="surface z-50 min-w-40 py-1">
          <Dropdown.RadioGroup value={lang} onValueChange={(v) => setLang(v as Lang)}>
            {LANGS.map((l) => (
              <Dropdown.RadioItem
                key={l.code}
                value={l.code}
                lang={l.code}
                className="flex cursor-pointer items-center justify-between gap-6 px-4 py-2.5 text-[15px] outline-none data-[highlighted]:text-accent data-[state=checked]:text-ink data-[state=unchecked]:text-muted"
              >
                {l.label}
                <Dropdown.ItemIndicator>
                  <Check size={16} strokeWidth={1.6} className="text-accent" />
                </Dropdown.ItemIndicator>
              </Dropdown.RadioItem>
            ))}
          </Dropdown.RadioGroup>
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}

const QuickSettings = lazy(() => import("./QuickSettings").then((m) => ({ default: m.QuickSettings })));

export function Header() {
  const { t } = useTranslation();
  const openPalette = useUi((s) => s.openPalette);
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const lang = useSettings((s) => s.lang);
  const setLang = useSettings((s) => s.setLang);
  const installed = usePwa((s) => s.installed);

  return (
    <header className="container-page flex h-20 items-center justify-between gap-3 sm:gap-6">
      <Link to="/" className="font-display text-[30px] font-bold leading-none text-ink">
        {t("site.name")}
      </Link>

      <nav aria-label={t("nav.menu")} className="hidden flex-1 items-center gap-7 text-[15px] md:flex">
        {NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            className={({ isActive }) => (isActive ? "text-ink" : "text-muted hover:text-ink")}
          >
            {t(n.key)}
          </NavLink>
        ))}
      </nav>

      <div className="-me-2 flex items-center">
        <IconButton label={t("nav.search")} onClick={() => openPalette()}>
          <Search {...ICON} />
        </IconButton>
        {!installed && (
          <IconButton label={t("pwa.install")} onClick={startInstall}>
            <Download {...ICON} />
          </IconButton>
        )}
        <LanguageMenu />
        <span className="hidden md:inline-flex">
          <ThemeToggle />
        </span>
        <IconButton label={t("nav.settings")} onClick={() => setSettingsOpen(true)}>
          <Settings2 {...ICON} />
        </IconButton>
        {settingsOpen && (
          <Suspense fallback={null}>
            <QuickSettings open={settingsOpen} onOpenChange={setSettingsOpen} />
          </Suspense>
        )}

        <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
          <Dialog.Trigger asChild>
            <IconButton label={t("nav.menu")} className="md:hidden">
              <Menu {...ICON} />
            </IconButton>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Content className="fixed inset-0 z-50 overflow-y-auto bg-bg" aria-describedby={undefined}>
              <Dialog.Title className="sr-only">{t("nav.menu")}</Dialog.Title>
              <div className="container-page flex h-20 items-center justify-between">
                <Link to="/" onClick={() => setMenuOpen(false)} className="font-display text-[30px] font-bold leading-none">
                  {t("site.name")}
                </Link>
                <div className="-me-2 flex items-center">
                  <ThemeToggle />
                  <Dialog.Close asChild>
                    <IconButton label={t("nav.close")}>
                      <X {...ICON} />
                    </IconButton>
                  </Dialog.Close>
                </div>
              </div>
              <nav className="container-page mt-6">
                {[{ to: "/", key: "nav.home" } as const, ...NAV, { to: "/settings", key: "nav.settings" } as const].map(
                  (n) => (
                    <NavLink
                      key={n.to}
                      to={n.to}
                      end={n.to === "/"}
                      onClick={() => setMenuOpen(false)}
                      className={({ isActive }) =>
                        `block border-b border-rule py-4 font-display text-[24px] font-bold ${isActive ? "text-ink" : "text-muted"}`
                      }
                    >
                      {t(n.key)}
                    </NavLink>
                  ),
                )}
              </nav>
              <div className="container-page mt-6">
                <InstallLink className="link text-[17px]" />
              </div>
              <div className="container-page mt-8 pb-10">
                <p className="mb-2 text-[13px] text-muted">{t("footer.language")}</p>
                <div className="flex gap-6" role="radiogroup" aria-label={t("footer.language")}>
                  {LANGS.map((l) => (
                    <button
                      key={l.code}
                      type="button"
                      role="radio"
                      aria-checked={lang === l.code}
                      lang={l.code}
                      onClick={() => setLang(l.code)}
                      className={`min-h-11 border-b text-[17px] ${lang === l.code ? "border-accent text-ink" : "border-transparent text-muted"}`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
    </header>
  );
}
