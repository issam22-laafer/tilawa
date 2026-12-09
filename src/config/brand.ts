/**
 * The brand, in one place. Every surface that shows the name, tagline, domain or storage prefix reads it from
 * here (the i18n "site.name" resource, index.html and the manifest via vite.config.js, the icon generator).
 * Name from ﴿يُسْقَوْنَ مِن رَّحِيقٍ مَّخْتُومٍ﴾ (المطففين ٢٥): pure, sealed nectar.
 */
export const BRAND = {
  nameAr: "رحيقنا",
  nameLatin: "Rahiqna",
  shortAr: "رحيقنا",
  shortLatin: "Rahiqna",
  taglineAr: "القرآن والحديث ومواقيت الصلاة، بلا تسجيل ولا إعلانات",
  taglineEn: "Quran, hadith and prayer times. No sign-up, no ads.",
  taglineFr: "Coran, hadiths et horaires de prière. Sans inscription, sans publicité.",
  domain: "rahiqna.com",
  siteUrl: "https://rahiqna.com",
  legacyHosts: ["tilawa-website.vercel.app"],
  storagePrefix: "rahiqna",
  // Theme colours are not here: they live in src/styles/index.css (--bg), read by vite.config.js for the manifest.
} as const;

/** Storage names of the previous brand: read once by the migration and the old-site hand-off, never written. */
export const LEGACY = { storagePrefix: "tilawa", backupApp: "tilawa" } as const;

export const brandName = (lang: "ar" | "en" | "fr" | string) => (lang === "ar" ? BRAND.nameAr : BRAND.nameLatin);
export const brandTagline = (lang: "ar" | "en" | "fr" | string) => (lang === "ar" ? BRAND.taglineAr : lang === "fr" ? BRAND.taglineFr : BRAND.taglineEn);
