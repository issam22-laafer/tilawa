import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSettings } from "@/features/settings/store";
import { APP_VERSION } from "@/config/app";
import { BRAND } from "@/config/brand";
import { LANGS } from "./Header";
import { Wordmark } from "./Brand";

/** Desktop only: one quiet band. Links, the language switcher, and the privacy line with the version. */
export function Footer() {
  const { t } = useTranslation();
  const lang = useSettings((s) => s.lang);
  const setLang = useSettings((s) => s.setLang);

  return (
    <footer className="container-page mt-24 pb-12 print:hidden">
      <div className="flex flex-col gap-6 border-t border-border pt-8 md:flex-row md:items-start md:justify-between">
        <div>
          <Link to="/" aria-label={t("site.name")}>
            <Wordmark size={26} />
          </Link>
          <p className="mt-2 text-[14px] text-text-2">{t("site.tagline")}</p>
          <p className="mt-1 text-[13px] text-text-3">
            {t("footer.localOnly")} · {t("footer.version", { v: APP_VERSION })}
          </p>
        </div>
        <div className="flex flex-col items-start gap-2 md:items-end">
          <nav aria-label={t("footer.links")} className="flex flex-wrap gap-x-5 text-[14px]">
            {[
              ["/habits", t("habits.title")],
              ["/about", t("footer.about")],
              ["/about#privacy", t("footer.privacy")],
              ["/about#sources", t("footer.sources")],
              ["/settings", t("nav.settings")],
              ...(BRAND.supportUrl ? [["/about#support", t("support.title")]] : []),
            ].map(([to, label]) => (
              <Link key={to} to={to} className="link-quiet inline-flex min-h-11 items-center">
                {label}
              </Link>
            ))}
          </nav>
          <div className="flex gap-1" role="group" aria-label={t("footer.language")}>
            {LANGS.map((l) => (
              <button
                key={l.code}
                type="button"
                lang={l.code}
                onClick={() => setLang(l.code)}
                aria-pressed={lang === l.code}
                className={`min-h-11 rounded-full px-3 text-[14px] ${lang === l.code ? "font-semibold text-text" : "text-text-2 hover:text-text"}`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
