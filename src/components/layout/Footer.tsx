import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSettings } from "@/features/settings/store";
import { APP_VERSION } from "@/config/app";
import { LANGS } from "./Header";

/** Desktop only: one quiet band. Links, the language switcher, and the privacy line with the version. */
export function Footer() {
  const { t } = useTranslation();
  const lang = useSettings((s) => s.lang);
  const setLang = useSettings((s) => s.setLang);

  return (
    <footer className="container-page mt-16 pb-12 print:hidden">
      <div className="flex flex-col gap-4 border-t border-border pt-6 text-[14px] md:flex-row md:items-center md:justify-between">
        <nav aria-label={t("footer.links")} className="flex flex-wrap gap-x-5 gap-y-1">
          <Link to="/about" className="inline-flex min-h-11 items-center text-text-2 hover:text-text">
            {t("footer.about")}
          </Link>
          <Link to="/about#privacy" className="inline-flex min-h-11 items-center text-text-2 hover:text-text">
            {t("footer.privacy")}
          </Link>
          <Link to="/about#sources" className="inline-flex min-h-11 items-center text-text-2 hover:text-text">
            {t("footer.sources")}
          </Link>
          <Link to="/settings" className="inline-flex min-h-11 items-center text-text-2 hover:text-text">
            {t("nav.settings")}
          </Link>
        </nav>
        <div className="flex gap-1" role="group" aria-label={t("footer.language")}>
          {LANGS.map((l) => (
            <button
              key={l.code}
              type="button"
              lang={l.code}
              onClick={() => setLang(l.code)}
              aria-pressed={lang === l.code}
              className={`min-h-11 rounded-[var(--r-sm)] px-3 ${lang === l.code ? "font-medium text-text" : "text-text-2 hover:bg-surface-2 hover:text-text"}`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-2 text-[13px] text-text-3">
        {t("footer.localOnly")} · {t("footer.version", { v: APP_VERSION })}
      </p>
    </footer>
  );
}
