import { useLocation } from "@/features/prayer/locationStore";
import { resolveDigits, useSettings, type Digits, type Lang } from "@/features/settings/store";

const nfCache = new Map<string, Intl.NumberFormat>();

export function formatNumber(n: number, digits: Digits, lang: Lang = "ar"): string {
  const key = `${lang}-${digits}`;
  let nf = nfCache.get(key);
  if (!nf) {
    nf = new Intl.NumberFormat(lang === "ar" ? "ar" : lang, { numberingSystem: digits, useGrouping: false });
    nfCache.set(key, nf);
  }
  return nf.format(n);
}

/** Replace every ASCII digit in a string (e.g. "05:42") with the chosen digit style. */
export function localizeDigits(s: string, digits: Digits): string {
  if (digits === "latn") return s;
  return s.replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
}

/** Ayah numbers inside the Quran text ornament: always Arabic-Indic (mushaf convention), whatever the UI setting. */
export const ayahNumber = (v: number) => formatNumber(v, "arab", "ar");

/** The language of dates: month names in Arabic follow the country (دجنبر in Morocco, ديسمبر in Egypt), the same on every page. */
export const dateLang = (lang: string, country = useLocation.getState().current?.countryCode) => (lang === "ar" && country ? `ar-${country}` : lang);

/** "سورة البقرة", "Surah Al-Baqarah", "Sourate Al-Baqarah". */
export const surahTitle = (name: string, lang: string) => `${lang === "ar" ? "سورة" : lang === "fr" ? "Sourate" : "Surah"} ${name}`;

/** Letters so large (the app's text size, times the phone's) that a phone's app bar has room for a surah's name alone. */
export function useLargeText() {
  const scale = useSettings((s) => s.uiScale) || 1;
  return scale * (Number(document.documentElement.style.getPropertyValue("--fs-phone")) || 1) > 1.1;
}

export function useNumber() {
  const lang = useSettings((s) => s.lang);
  const digits = resolveDigits(useSettings((s) => s.digits), lang);
  return {
    n: (v: number) => formatNumber(v, digits, lang),
    /** "x of y": "٢٥٥ من ٢٨٦" in Arabic; "255 / 286" isolated left-to-right elsewhere (never reversed by RTL). */
    progress: (current: number, total: number) =>
      lang === "ar" ? `${formatNumber(current, digits, lang)} من ${formatNumber(total, digits, lang)}` : `\u2066${formatNumber(current, digits, lang)} / ${formatNumber(total, digits, lang)}\u2069`,
    s: (v: string) => localizeDigits(v, digits),
    /** Between facts, numbers among them: a middle dot beside Arabic digits is read as a zero ("٣ ·" as "٣٠"). */
    sep: digits === "arab" ? "، " : " · ",
    digits,
    lang,
  };
}

/** "05:42" → "5:42 م" style when 12h is chosen; digits localized. */
export function formatClock(hhmm: string, clock: "24h" | "12h", digits: Digits, lang: Lang): string {
  const [h, m] = hhmm.split(":").map(Number);
  if (clock === "24h") return localizeDigits(`${h}:${String(m).padStart(2, "0")}`, digits);
  const suffix = lang === "ar" ? (h < 12 ? " ص" : " م") : h < 12 ? " AM" : " PM";
  const h12 = h % 12 || 12;
  return localizeDigits(`${h12}:${String(m).padStart(2, "0")}`, digits) + suffix;
}
