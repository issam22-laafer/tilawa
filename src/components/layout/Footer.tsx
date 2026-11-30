import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSettings, type Lang } from "@/features/settings/store";

const LANGS: { code: Lang; label: string }[] = [
  { code: "ar", label: "العربية" },
  { code: "en", label: "English" },
  { code: "fr", label: "Français" },
];

export function Footer() {
  const { t } = useTranslation();
  const lang = useSettings((s) => s.lang);
  const setLang = useSettings((s) => s.setLang);

  return (
    <footer className="container-page mt-[104px] pb-12">
      <div className="flex flex-col gap-4 border-t border-rule pt-8 text-[14px] text-muted md:flex-row md:items-baseline md:justify-between">
        <p>
          <span className="font-display text-[18px] font-bold text-ink">{t("site.name")}</span>
          <span aria-hidden="true"> · </span>
          {t("footer.tagline")}
        </p>
        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2">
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
