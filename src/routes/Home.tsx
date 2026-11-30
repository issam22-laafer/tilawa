import { useTranslation } from "react-i18next";
import { Hero } from "@/features/home/Hero";
import { PrayerRow } from "@/features/home/PrayerRow";
import { ContinueAndAdhkar } from "@/features/home/ContinueAndAdhkar";
import { IndexSection } from "@/features/home/IndexSection";

export default function Home() {
  const { t } = useTranslation();
  return (
    <>
      <title>{`${t("site.name")} | ${t("footer.tagline")}`}</title>
      <meta name="description" content={t("site.description")} />
      <Hero />
      <PrayerRow />
      <ContinueAndAdhkar />
      <IndexSection />
    </>
  );
}
