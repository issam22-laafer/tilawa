import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSettings } from "@/features/settings/store";
import { LANGS } from "./Header";
import { SECTIONS } from "./nav";

export function Footer() {
  const { t } = useTranslation();
  const lang = useSettings((s) => s.lang);
  const setLang = useSettings((s) => s.setLang);

  return (
    <footer className="container-page mt-[104px] pb-12">
      <nav aria-label={t("nav.sections")} className="flex flex-wrap gap-x-6 gap-y-1 border-t border-rule pt-6 text-[15px]">
        {SECTIONS.map((x) => (
          <Link key={x.key} to={x.to} className="inline-block py-2 text-muted hover:text-ink">
            {t(x.label)}
          </Link>
        ))}
      </nav>
      <div className="mt-4 flex flex-col gap-4 pt-4 text-[14px] text-muted md:flex-row md:items-baseline md:justify-between">
        <p>
          <span className="font-display text-[18px] font-bold text-ink">{t("site.name")}</span>
          <span aria-hidden="true"> · </span>
          {t("footer.tagline")}
        </p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 [&_a]:inline-block [&_a]:py-2 [&_button]:py-2">
          <Link to="/about" className="link">
            {t("footer.about")}
          </Link>
          <a href="mailto:issamlaafer509@gmail.com" className="link">
            {t("footer.contact")}
          </a>
          <a href="https://github.com/issam22-laafer" target="_blank" rel="noopener noreferrer" className="link">
            {t("footer.github")}
          </a>
          <span className="flex gap-3" role="group" aria-label={t("footer.language")}>
            {LANGS.map((l) => (
              <button
                key={l.code}
                type="button"
                lang={l.code}
                onClick={() => setLang(l.code)}
                aria-pressed={lang === l.code}
                className={lang === l.code ? "text-ink" : "text-muted hover:text-ink"}
              >
                {l.label}
              </button>
            ))}
          </span>
        </div>
      </div>
    </footer>
  );
}
