import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Theme = "light" | "dark" | "system";
export type Lang = "ar" | "en" | "fr";
export type Digits = "arab" | "latn";
/** "auto" = Arabic-Indic for the Arabic UI, Western for en/fr (avoids mixed scripts). */
export type DigitPref = "auto" | Digits;
export type QuranFont = "amiri-quran" | "amiri";
export type TafsirId = number | "jalalayn";

interface SettingsState {
  theme: Theme;
  lang: Lang;
  digits: DigitPref;
  clock: "24h" | "12h";
  quranFont: QuranFont;
  quranSize: number; // px, 24–48
  translations: (number | string)[]; // 0–2: quran.com ids (online) or "aq:<edition>" (downloaded, offline)
  showTranslation: boolean;
  wordByWord: boolean;
  hideText: boolean; // hifz self-test
  autoScrollSpeed: number; // px per second, 0 = off
  tafsirId: TafsirId | null; // null = default for language
  readerMode: "ayah" | "mushaf";
  autoFollow: boolean; // scroll the reader to the ayah being recited
  set: (patch: Partial<Omit<SettingsState, "set" | "setTheme" | "setLang" | "setDigits">>) => void;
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
      quranFont: "amiri-quran",
      quranSize: 32,
      translations: [],
      showTranslation: true,
      wordByWord: false,
      hideText: false,
      autoScrollSpeed: 0,
      tafsirId: null,
      readerMode: "ayah",
      autoFollow: true,
      set: (patch) => set(patch),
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

export function defaultTafsir(lang: Lang): TafsirId {
  return lang === "ar" ? 16 : 169;
}

export const QURAN_FONT_FAMILY: Record<QuranFont, string> = {
  "amiri-quran": '"Amiri Quran", "Amiri", serif',
  amiri: '"Amiri", "Noto Naskh Arabic", serif',
};
