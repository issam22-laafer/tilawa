import { useTranslation } from "react-i18next";
import { Hero } from "@/features/home/Hero";
import { PrayerRow } from "@/features/home/PrayerRow";
import { ContinueAndAdhkar } from "@/features/home/ContinueAndAdhkar";
import { DailyHadith, QuickTiles, SurahRow } from "@/features/home/Shortcuts";
import { InstallCard } from "@/features/pwa/PwaLines";

/** Most-used first: today + next prayer, continue reading + adhkar, quick tiles, then the daily texts. */
export default function Home() {
  const { t } = useTranslation();
  return (
    <div className="pt-6 sm:pt-10">
      <title>{`${t("site.name")} · ${t("site.titleTail")}`}</title>
      <meta name="description" content={t("site.description")} />
      <PrayerRow />
      <ContinueAndAdhkar />
      <QuickTiles />
      <Hero />
      <DailyHadith />
      <SurahRow />
      <InstallCard />
    </div>
  );
}
