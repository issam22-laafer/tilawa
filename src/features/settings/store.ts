import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Theme = "light" | "dark" | "system";
export type Lang = "ar" | "en" | "fr";
export type Digits = "arab" | "latn";
/** "auto" = Arabic-Indic for the Arabic UI, Western for en/fr (avoids mixed scripts). */
export type DigitPref = "auto" | Digits;

interface SettingsState {
  theme: Theme;
  lang: Lang;
  digits: DigitPref;
  clock: "24h" | "12h";
  setTheme: (t: Theme) => void;
  setLang: (l: Lang) => void;
  setDigits: (d: DigitPref) => void;
}

// Key name is read by the inline script in index.html — keep in sync.
export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      theme: "light",
      lang: "ar",
      digits: "auto",
      clock: "24h",
      setTheme: (theme) => set({ theme }),
      setLang: (lang) => set({ lang }),
      setDigits: (digits) => set({ digits }),
    }),
    { name: "tilawa-settings", version: 1 },
  ),
);

export function isDarkTheme(theme: Theme): boolean {
  return theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
}

export function resolveDigits(pref: DigitPref, lang: Lang): Digits {
  return pref === "auto" ? (lang === "ar" ? "arab" : "latn") : pref;
}
