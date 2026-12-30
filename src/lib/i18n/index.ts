import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { useSettings, type Lang } from "@/features/settings/store";
import ar from "./ar.json";
import { appName } from "@/config/app";
import { brandTagline } from "@/config/brand";

// Arabic (the default) ships with the app so first paint never waits; en/fr load on demand.
const loaders: Record<Lang, () => Promise<{ default: Record<string, unknown> }>> = {
  ar: async () => ({ default: ar }),
  en: () => import("./en.json"),
  fr: () => import("./fr.json"),
};

async function ensure(lang: Lang) {
  if (i18n.hasResourceBundle(lang, "translation")) return;
  const mod = await loaders[lang]();
  i18n.addResourceBundle(lang, "translation", mod.default, true, true);
  // The product name comes from src/config/brand.ts, never from translation files.
  i18n.addResource(lang, "translation", "site.name", appName(lang));
  i18n.addResource(lang, "translation", "site.tagline", brandTagline(lang));
}

/** The numbers written in the Arabic strings themselves ("حتى ٤٠ حرفًا") are in ١٢٣: with 123 chosen they follow it. */
const digits = {
  type: "postProcessor",
  name: "digits",
  process: (text: string, key: string | string[]) =>
    useSettings.getState().digits === "arab" || typeof text !== "string" || String(key) === "settings.digitsEastern" ? text : text.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/٪/g, "%"),
} as const;

/** Resolves once the saved language's strings are ready — call before the first render. */
export async function initI18n() {
  const lang = useSettings.getState().lang;
  await i18n.use(initReactI18next).use(digits).init({
    postProcess: ["digits"],
    resources: {},
    lng: lang,
    fallbackLng: false,
    // {{brand}} in any string is the product name in the current language (src/config/brand.ts).
    interpolation: { escapeValue: false, defaultVariables: { brand: appName(lang) } },
    returnNull: false,
  });
  await ensure(lang);
  await i18n.changeLanguage(lang);
}

export async function applyLang(lang: Lang) {
  const root = document.documentElement;
  await ensure(lang);
  i18n.options.interpolation!.defaultVariables = { brand: appName(lang) };
  if (i18n.language !== lang) await i18n.changeLanguage(lang);
  root.lang = lang;
  root.dir = lang === "ar" ? "rtl" : "ltr";
}

export default i18n;
