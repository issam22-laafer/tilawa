import cfg from "./app.json";

/** Single source of the product name. Rename the site by editing src/config/app.json only. */
export const APP_NAME = { ar: cfg.nameAr, latin: cfg.nameLatin } as const;
export const APP_SLUG = cfg.slug;
/** Public origin for canonical/OG/sitemap URLs; override with VITE_SITE_URL at build time. */
export const SITE_URL: string = (import.meta.env.VITE_SITE_URL as string | undefined) ?? cfg.siteUrl;

export const appName = (lang: string) => (lang === "ar" ? APP_NAME.ar : APP_NAME.latin);
