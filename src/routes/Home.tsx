import { useTranslation } from "react-i18next";
import { ContinueAdhkarSplit, PrayerSection } from "@/features/home/Today";
import { HeroAyah, SurahTabs } from "@/features/home/Daily";
import { InstallCard } from "@/features/pwa/PwaLines";
import { RamadanCard } from "@/features/ramadan/RamadanCard";

/**
 * Home, as in the original "paper & ink" preview: hero ayah and search, prayer times, continue reading | adhkar,
 * then the surah tabs. One 1080px editorial column, no cards, sections separated by generous space.
 * The ayah of the day comes first on every screen size.
 */
export default function Home() {
  const { t } = useTranslation();
  return (
    <div className="page flex flex-col gap-14 md:gap-[88px]">
      <title>{`${t("site.name")} · ${t("site.titleTail")}`}</title>
      <meta name="description" content={t("site.description")} />
      <h1 className="sr-only">{t("site.name")}</h1>
      <HeroAyah />
      <PrayerSection />
      <RamadanCard className="-mt-6 md:-mt-12" />
      <ContinueAdhkarSplit />
      <div>
        <SurahTabs />
        <InstallCard />
      </div>
    </div>
  );
}
