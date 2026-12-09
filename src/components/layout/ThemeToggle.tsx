import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Moon, Sun } from "lucide-react";
import { isDarkTheme, useSettings } from "@/features/settings/store";

/** Light ↔ dark from the header (sepia and "system" resolve first). Follows the OS while the theme is "system". */
export function useThemeToggle() {
  const { t } = useTranslation();
  const theme = useSettings((s) => s.theme);
  const setTheme = useSettings((s) => s.setTheme);
  const [, rerender] = useState(0);
  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const on = () => rerender((n) => n + 1);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  const dark = isDarkTheme(theme);
  return {
    label: dark ? t("nav.toLight") : t("nav.toDark"),
    icon: dark ? Sun : Moon,
    toggle: () => setTheme(dark ? "light" : "dark"),
  };
}
