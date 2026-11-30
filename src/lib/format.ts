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

export function useNumber() {
  const lang = useSettings((s) => s.lang);
  const digits = resolveDigits(useSettings((s) => s.digits), lang);
  return {
    n: (v: number) => formatNumber(v, digits, lang),
    s: (v: string) => localizeDigits(v, digits),
    digits,
    lang,
  };
}

/** "05:42" → "5:42 م" style when 12h is chosen; digits localized. */
export function formatClock(hhmm: string, clock: "24h" | "12h", digits: Digits, lang: Lang): string {
  const [h, m] = hhmm.split(":").map(Number);
  if (clock === "24h") return localizeDigits(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`, digits);
  const suffix = lang === "ar" ? (h < 12 ? " ص" : " م") : h < 12 ? " AM" : " PM";
  const h12 = h % 12 || 12;
  return localizeDigits(`${h12}:${String(m).padStart(2, "0")}`, digits) + suffix;
}
