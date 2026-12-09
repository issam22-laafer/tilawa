import { BRAND, brandName } from "./brand";

/** Kept for existing imports: the brand itself lives in src/config/brand.ts. */
export const APP_NAME = { ar: BRAND.nameAr, latin: BRAND.nameLatin } as const;
export const APP_SLUG = BRAND.storagePrefix;
/** Public origin for canonical/OG/sitemap/share URLs; override with VITE_SITE_URL at build time. */
export const SITE_URL: string = ((import.meta.env.VITE_SITE_URL as string | undefined) ?? BRAND.siteUrl).replace(/\/$/, "");

export const appName = brandName;

declare const __APP_VERSION__: string;
/** Build date, e.g. "2026.12.07". */
export const APP_VERSION: string = typeof __APP_VERSION__ === "string" ? __APP_VERSION__ : "dev";
