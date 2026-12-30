import { useTranslation } from "react-i18next";

/** The seal's geometry (64×64), exactly as the kit's rahiquna-mark-*.svg: the khatam outline and the nectar drop. */
export const SEAL_POINTS = "57.46,32 50,39.46 50,50 39.46,50 32,57.46 24.54,50 14,50 14,39.46 6.54,32 14,24.54 14,14 24.54,14 32,6.54 39.46,14 50,14 50,24.54";
export const DROP_PATH = "M32 20.5C36.6 26.4 39.5 30.3 39.5 34.5a7.5 7.5 0 0 1-15 0C24.5 30.3 27.4 26.4 32 20.5Z";

/**
 * The mark (rahiquna-mark-ink.svg): the 8-point seal outline in the current text colour (stroke 3, rounded joins),
 * the drop in the accent green. ﴿رَحِيقٍ مَّخْتُومٍ﴾: sealed nectar. Decorative: the wordmark next to it names the site.
 */
export function BrandMark({ size = 32, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={`shrink-0 ${className}`} aria-hidden="true" focusable="false">
      <polygon points={SEAL_POINTS} stroke="currentColor" strokeWidth={3} strokeLinejoin="round" />
      <path d={DROP_PATH} fill="var(--green)" />
    </svg>
  );
}

/**
 * The wordmark: the mark on the start side, then the name as live text — "رحيقنا" in Amiri 700, "Rahiquna" in
 * IBM Plex Sans 600 (−0.01em). The gap is 0.4× the text size; `size` is the text size in px.
 */
export function Wordmark({ size = 28, className = "", nameClass = "" }: { size?: number; className?: string; nameClass?: string }) {
  const { t, i18n } = useTranslation();
  const ar = i18n.language === "ar";
  return (
    <span className={`inline-flex items-center leading-none text-text ${className}`} style={{ gap: size * 0.4 }}>
      <BrandMark size={Math.round(size * 1.1)} />
      <span
        className={`${ar ? "font-display font-bold" : "font-ui font-semibold tracking-[-0.01em]"} ${nameClass}`}
        // Plex sits larger than Amiri at the same size; this keeps both names the same visual height.
        style={{ fontSize: ar ? size : size * 0.82 }}
      >
        {t("site.name")}
      </span>
    </span>
  );
}
