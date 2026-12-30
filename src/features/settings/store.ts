import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Theme = "light" | "sepia" | "dark" | "system";
export type Lang = "ar" | "en" | "fr";
export type Digits = "arab" | "latn";
/** "auto" = Arabic-Indic for the Arabic UI, Western for en/fr (avoids mixed scripts). */
export type DigitPref = "auto" | Digits;
/** Whose reading the text is in: Hafs 'an 'Asim, or Warsh 'an Nafi' (for reading: lib/warsh.ts). */
export type Riwaya = "hafs" | "warsh";
export type ReaderMode = "ayah" | "mushaf" | "book";
export type QuranFont = "amiri-quran" | "amiri";
export type TafsirId = number | "jalalayn";

interface SettingsState {
  theme: Theme;
  lang: Lang;
  /** Vibration feedback on touch devices. */
  haptics: boolean;
  digits: DigitPref;
  clock: "24h" | "12h";
  riwaya: Riwaya;
  quranFont: QuranFont;
  quranSize: number; // px, QURAN_SIZE
  translations: (number | string)[]; // 0–2: quran.com ids (online) or "aq:<edition>" (downloaded, offline)
  showTranslation: boolean;
  wordByWord: boolean;
  /** Colour the tajweed rules in the ayah text (ayah-by-ayah view). */
  tajweed: boolean;
  /** Memorization mode (وضع الحفظ): ayahs hidden until tapped. */
  hideText: boolean;
  /** Turned on by a review session, which turns it off again. */
  hiddenForReview: boolean;
  /** How hidden ayahs look: all words, all but the first word, first letters only, or blurred. */
  memoStyle: "all" | "firstWord" | "firstLetters" | "blur";
  /** Keep the ayah being recited hidden and reveal it once it has been recited (tasmee'). */
  memoHideWhileReciting: boolean;
  /** "أتقنتها / تحتاج مراجعة" under each revealed ayah. */
  memoSelfCheck: boolean;
  /** Tasmee' by voice also listens to how words are pronounced. Off by default: it gives needless notes even on expert reciters. */
  reciteSounds: boolean;
  autoScrollSpeed: number; // px per second, 0 = off
  tafsirId: TafsirId | null; // null = default for language
  /** How the Quran is read: ayah by ayah, as continuous text ("mushaf"), or on the pages of the printed mushaf ("book"). */
  readerMode: ReaderMode;
  /** The mushaf on a wide screen: one page, or two that face each other. */
  bookPages: 1 | 2;
  /** Tap a word to see its meaning. Off by default on touch screens (scrolling/selection shouldn't open popovers). */
  wordTap: boolean;
  /** Play button when scrolled into a surah: ask, or always from the visible ayah / from the start. */
  playStart: "ask" | "visible" | "start";
  autoFollow: boolean; // scroll the reader to the ayah being recited
  /** Interface text size, 0.9–1.3 (100% = 1). */
  uiScale: number;
  /** Reduce motion: null follows the system setting. */
  reduceMotion: boolean | null;
  /** Quran line spacing in the reader. */
  lineSpacing: "compact" | "normal" | "relaxed";
  set: (patch: Partial<Omit<SettingsState, "set" | "setTheme" | "setLang" | "setDigits">>) => void;
  setTheme: (t: Theme) => void;
  setLang: (l: Lang) => void;
  setDigits: (d: DigitPref) => void;
}

/** Reader display preferences — what "Reset to defaults" in the reader sheet restores. */
/** The text sizes offered, the same wherever it is set. */
export const QURAN_SIZE = { min: 20, max: 56, step: 2 };

export const READER_DEFAULTS = {
  quranFont: "amiri-quran" as QuranFont,
  quranSize: 32,
  showTranslation: true,
  wordByWord: false,
  tajweed: false,
  hideText: false,
  hiddenForReview: false,
  autoScrollSpeed: 0,
  wordTap: typeof window !== "undefined" ? matchMedia("(pointer: fine)").matches : true,
  playStart: "ask" as "ask" | "visible" | "start",
  autoFollow: true,
  lineSpacing: "normal" as "compact" | "normal" | "relaxed",
};

export const LINE_HEIGHT = { compact: 2.05, normal: 2.2, relaxed: 2.5 } as const;

// Key name is read by the inline script in index.html — keep in sync.
export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      theme: "system",
      lang: "ar",
      uiScale: 1,
      reduceMotion: null,
      haptics: true,
      digits: "auto", // Arabic-Indic digits in the Arabic UI, Western in English and French
      clock: "24h",
      riwaya: "hafs",
      ...READER_DEFAULTS,
      // Memorization preferences are remembered apart from the display "reset to defaults".
      memoStyle: "firstWord",
      memoHideWhileReciting: false,
      memoSelfCheck: true,
      reciteSounds: false,
      translations: [],
      tafsirId: null,
      readerMode: "ayah",
      bookPages: 2,
      set: (patch) => set(patch),
      setTheme: (theme) => {
        // Crossfade the whole page at once (one snapshot), instead of the root fading while bars snap.
        const run = () => {
          set({ theme });
          applyTheme(theme);
        };
        const vt = (document as Document & { startViewTransition?: (cb: () => void) => unknown }).startViewTransition;
        const still = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("reduce-motion");
        if (vt && !still) vt.call(document, run);
        else run();
      },
      setLang: (lang) => set({ lang }),
      setDigits: (digits) => set({ digits }),
    }),
    {
      name: "rahiquna-settings",
      version: 2,
      // 2: a review hides the words only while it lasts; one begun in an older version had left them hidden.
      migrate: (saved, version) => {
        const s = saved as SettingsState;
        return version < 2 && s.hiddenForReview === undefined ? { ...s, hideText: false } : s;
      },
    },
  ),
);

export function isDarkTheme(theme: Theme): boolean {
  return theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
}

/** The palette on <html data-theme>: "system" resolves to light or dark. */
export function resolveTheme(theme: Theme): "light" | "sepia" | "dark" {
  return theme === "sepia" ? "sepia" : isDarkTheme(theme) ? "dark" : "light";
}

/** Puts the theme on <html> now (data-theme, .dark) and matches the status bar to the page paper (--bg). */
export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  const resolved = resolveTheme(theme);
  root.classList.add("theme-switching"); // no colour transitions for the frame the palette changes in
  root.dataset.theme = resolved;
  root.classList.toggle("dark", resolved === "dark");
  const bg = getComputedStyle(root).getPropertyValue("--bg").trim();
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => (m.content = bg));
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("theme-switching")));
}

export function resolveDigits(pref: DigitPref, lang: Lang): Digits {
  return pref === "auto" ? (lang === "ar" ? "arab" : "latn") : pref;
}

export function defaultTafsir(lang: Lang): TafsirId {
  return lang === "ar" ? 16 : 169;
}

/** "Pause Signs" stands first: it draws the pause signs and the spaces, the same on every device (scripts/build-pause-signs.ts). */
export const QURAN_FONT_FAMILY: Record<QuranFont, string> = {
  "amiri-quran": '"Pause Signs", "Amiri Quran", "Amiri", serif',
  amiri: '"Pause Signs", "Amiri", "Noto Naskh Arabic", serif',
};
