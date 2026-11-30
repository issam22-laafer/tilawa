import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Fwd } from "@/components/ui/Fwd";

/** Temporary page for routes rebuilt in later phases, so nav links never dead-end. */
export default function Placeholder({ titleKey }: { titleKey: string }) {
  const { t } = useTranslation();
  return (
    <section className="pt-[104px]">
      <title>{`${t(titleKey)} | ${t("site.name")}`}</title>
      <h1 className="font-display text-[26px] font-bold">{t(titleKey)}</h1>
      <p className="mt-4 text-muted">{t("common.soon")}</p>
      <p className="text-muted">{t("common.soonHint")}</p>
      <p className="mt-8">
        <Link to="/" className="link">
          {t("common.back")}
          <Fwd />
        </Link>
      </p>
    </section>
  );
}
