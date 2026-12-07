import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FileQuestion } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { SearchField } from "@/components/ui/SearchField";

/** Unknown path: what happened, a search, and two ways out. Known patterns get a specific line. */
export default function NotFound() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const hint = /^\/surah\//.test(pathname) ? t("notFound.surahRange") : /^\/juz\//.test(pathname) ? t("notFound.juzRange") : t("notFound.body");
  return (
    <section className="page mx-auto flex max-w-[560px] flex-col items-center text-center">
      <title>{`${t("notFound.title")} | ${t("site.name")}`}</title>
      <meta name="robots" content="noindex" />
      <span className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-accent-tint text-accent" aria-hidden="true">
        <FileQuestion size={48} strokeWidth={1.25} />
      </span>
      <h1 className="page-title mt-6">{t("notFound.title")}</h1>
      <p className="mt-2 text-text-2">{hint}</p>
      <form
        className="mt-6 w-full"
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim()) navigate(`/search?q=${encodeURIComponent(q.trim())}`);
        }}
      >
        <SearchField label={t("home.searchPlaceholder")} value={q} onValueChange={setQ} />
      </form>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link to="/" className={buttonClass("primary", "md")}>
          {t("notFound.home")}
        </Link>
        <Link to="/quran" className={buttonClass("secondary", "md")}>
          {t("notFound.quran")}
        </Link>
      </div>
    </section>
  );
}
