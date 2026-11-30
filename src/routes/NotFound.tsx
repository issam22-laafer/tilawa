import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Fwd } from "@/components/ui/Fwd";
import illustration from "@/assets/notfound.png";

export default function NotFound() {
  const { t } = useTranslation();
  return (
    <section className="flex flex-col items-center pt-[88px] text-center">
      <title>{`${t("notFound.title")} | ${t("site.name")}`}</title>
      <meta name="robots" content="noindex" />
      <img src={illustration} alt="" className="h-40 opacity-80 dark:opacity-60" />
      <p className="mt-8 text-[14px] text-muted tabular-nums">404</p>
      <h1 className="mt-1 font-display text-[26px] font-bold">{t("notFound.title")}</h1>
      <p className="mt-2 max-w-md text-muted">{t("notFound.body")}</p>
      <p className="mt-8">
        <Link to="/" className="link">
          {t("common.back")}
          <Fwd />
        </Link>
      </p>
    </section>
  );
}
