import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useNumber } from "@/lib/format";
import { buttonClass } from "@/components/ui/Button";
import { SearchField } from "@/components/ui/SearchField";

/** Unknown path: what happened, a search, and two ways out. Known patterns get a specific line. */
export default function NotFound() {
  const { t } = useTranslation();
  const { n } = useNumber();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const hint = /^\/surah\//.test(pathname) ? t("notFound.surahRange") : /^\/juz\//.test(pathname) ? t("notFound.juzRange") : t("notFound.body");
  return (
    <section className="page mx-auto flex max-w-[560px] flex-col items-center text-center">
      <title>{`${t("notFound.title")} · ${t("site.name")}`}</title>
      <meta name="robots" content="noindex" />
      <p className="font-display text-[96px] font-bold leading-none text-text" aria-hidden="true">
        {n(404)}
      </p>
      <h1 className="mt-4 font-display text-[28px] font-bold text-text">{t("notFound.title")}</h1>
      <p className="mt-2 text-text-2">{hint}</p>
      <form
        className="mt-8 w-full"
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim()) navigate(`/search?q=${encodeURIComponent(q.trim())}`);
        }}
      >
        <SearchField variant="underline" label={t("home.searchPlaceholder")} value={q} onValueChange={setQ} />
      </form>
      <Link to="/" className={buttonClass("primary", "md", "mt-8")}>
        {t("notFound.home")}
      </Link>
    </section>
  );
}
