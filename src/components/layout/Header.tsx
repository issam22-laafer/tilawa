import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import * as Dialog from "@radix-ui/react-dialog";
import { Menu, Moon, Search, Sun, X } from "lucide-react";
import { IconButton, ICON } from "@/components/ui/IconButton";
import { useUi } from "@/components/ui/uiStore";
import { isDarkTheme, useSettings } from "@/features/settings/store";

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

export function Header() {
  const { t } = useTranslation();
  const openPalette = useUi((s) => s.openPalette);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="container-page flex h-20 items-center justify-between gap-6">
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
        <span className="hidden md:inline-flex">
          <ThemeToggle />
        </span>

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
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
    </header>
  );
}
