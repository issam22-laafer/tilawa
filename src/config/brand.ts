/**
 * The brand, in one place. Every surface that shows the name, tagline, domain or storage prefix reads it from
 * here (the i18n "site.name" resource, index.html and the manifest via vite.config.js, the icon generator).
 * Name from ﴿يُسْقَوْنَ مِن رَّحِيقٍ مَّخْتُومٍ﴾ (المطففين ٢٥): pure, sealed nectar.
 */
export const BRAND = {
  nameAr: "رحيقنا",
  nameLatin: "Rahiquna",
  shortAr: "رحيقنا",
  shortLatin: "Rahiquna",
  taglineAr: "القرآن والحديث ومواقيت الصلاة، بلا تسجيل ولا إعلانات",
  taglineEn: "Quran, hadith and prayer times. No sign-up, no ads.",
  taglineFr: "Coran, hadiths et horaires de prière. Sans inscription, sans publicité.",
  domain: "rahiquna.com",
  siteUrl: "https://www.rahiquna.com",
  // The page where people can support the project. Empty: every support link and the About section disappear.
  supportUrl: "https://ko-fi.com/rahiquna_site" as string,
  legacyHosts: ["tilawa-website.vercel.app"],
  storagePrefix: "rahiquna",
  // Theme colours are not here: they live in src/styles/index.css (--bg), read by vite.config.js for the manifest.
} as const;

/**
 * Storage names of the earlier spellings (تلاوة "tilawa", then "rahiqna"): read once by the migration, backup import
 * and the old-site hand-off, never written. `storagePrefix` is the first brand's, still used by moved.html.
 */
export const LEGACY = { storagePrefix: "tilawa", backupApp: "tilawa", prefixes: ["rahiqna", "tilawa"], apps: ["rahiqna", "tilawa"] } as const;

export const brandName = (lang: "ar" | "en" | "fr" | string) => (lang === "ar" ? BRAND.nameAr : BRAND.nameLatin);
export const brandTagline = (lang: "ar" | "en" | "fr" | string) => (lang === "ar" ? BRAND.taglineAr : lang === "fr" ? BRAND.taglineFr : BRAND.taglineEn);
