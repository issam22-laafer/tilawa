import { useTranslation } from "react-i18next";
import { Hero } from "@/features/home/Hero";
import { Greeting, PrayerRow } from "@/features/home/PrayerRow";
import { ContinueAndAdhkar } from "@/features/home/ContinueAndAdhkar";
import { DailyHadith, QuickTiles, SurahRow } from "@/features/home/Shortcuts";
import { InstallCard } from "@/features/pwa/PwaLines";

/**
 * Home is a tile wall. Greeting + search, then the tiles: the big prayer tile (2×2 on desktop), continue
 * reading, adhkar and khatma, the quick-access squares, the ayah of the day, then hadith and surahs side by side.
 */
export default function Home() {
  const { t } = useTranslation();
  return (
    <div className="page">
      <title>{`${t("site.name")} · ${t("site.titleTail")}`}</title>
      <meta name="description" content={t("site.description")} />
      <Greeting />
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <PrayerRow className="col-span-2 min-h-[260px] md:row-span-2" />
        <ContinueAndAdhkar />
      </div>
      <QuickTiles />
      <Hero />
      <div className="mt-12 grid gap-12 lg:grid-cols-2 lg:gap-8">
        <DailyHadith />
        <SurahRow />
      </div>
      <InstallCard />
    </div>
  );
}
