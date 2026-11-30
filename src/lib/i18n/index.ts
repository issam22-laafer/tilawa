import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import ar from "./ar.json";
import en from "./en.json";
import fr from "./fr.json";
import { useSettings, type Lang } from "@/features/settings/store";

i18n.use(initReactI18next).init({
  resources: { ar: { translation: ar }, en: { translation: en }, fr: { translation: fr } },
  lng: useSettings.getState().lang,
  fallbackLng: "ar",
  interpolation: { escapeValue: false },
  returnNull: false,
});

export function applyLang(lang: Lang) {
  const root = document.documentElement;
  root.lang = lang;
  root.dir = lang === "ar" ? "rtl" : "ltr";
  if (i18n.language !== lang) i18n.changeLanguage(lang);
}

export default i18n;
