import { useTranslation } from "react-i18next";
import { ContinueAdhkarSplit, PrayerSection } from "@/features/home/Today";
import { HeroAyah, SurahTabs } from "@/features/home/Daily";
import { InstallCard } from "@/features/pwa/PwaLines";

/**
 * Home, as in the original "paper & ink" preview: hero ayah and search, prayer times, continue reading | adhkar,
 * then the surah tabs. One 1080px editorial column, no cards, sections separated by generous space.
 * Phones put the next prayer first, then continue reading and adhkar, then the ayah of the day.
 */
export default function Home() {
  const { t } = useTranslation();
  return (
    <div className="page flex flex-col gap-14 md:gap-[88px]">
      <title>{`${t("site.name")} · ${t("site.titleTail")}`}</title>
      <meta name="description" content={t("site.description")} />
      <h1 className="sr-only">{t("site.name")}</h1>
      <div className="order-3 md:order-1">
        <HeroAyah />
      </div>
      <div className="order-1 md:order-2">
        <PrayerSection />
      </div>
      <div className="order-2 md:order-3">
        <ContinueAdhkarSplit />
      </div>
      <div className="order-4">
        <SurahTabs />
        <InstallCard />
      </div>
    </div>
  );
}
