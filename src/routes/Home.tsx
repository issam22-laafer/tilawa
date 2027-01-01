import { useTranslation } from "react-i18next";
import { ContinueAdhkarSplit, PrayerSection } from "@/features/home/Today";
import { HeroAyah, SurahTabs } from "@/features/home/Daily";
import { HabitsCard } from "@/features/habits/HabitsCard";
import { useIsMobile } from "@/lib/useIsMobile";
import { RamadanCard } from "@/features/ramadan/RamadanCard";
import { SupportCard } from "@/features/support/SupportCard";

/**
 * Home, as in the original "paper & ink" preview: hero ayah and search, prayer times, continue reading | adhkar,
 * then the surah tabs. One 1080px editorial column, no cards, sections separated by generous space.
 * The ayah of the day comes first on every screen size; on phones, what one opens the app to do (carry on reading,
 * the adhkar of the hour) follows it right away, before the prayer times.
 */
export default function Home() {
  const { t } = useTranslation();
  const mobile = useIsMobile();
  return (
    <div className="page flex flex-col gap-9 md:gap-[88px]">
      <title>{`${t("site.name")} · ${t("site.titleTail")}`}</title>
      <meta name="description" content={t("site.description")} />
      <h1 className="sr-only">{t("site.name")}</h1>
      <HeroAyah />
      {mobile && (
        <div>
          <ContinueAdhkarSplit />
          <HabitsCard className="mt-3" />
        </div>
      )}
      <PrayerSection />
      <RamadanCard className="-mt-6 md:-mt-12" />
      {!mobile && (
        <div>
          <ContinueAdhkarSplit />
          <HabitsCard className="mt-4" />
          <SupportCard className="mt-4" />
        </div>
      )}
      {mobile && <SupportCard />}
      <div>
        <SurahTabs />
      </div>
    </div>
  );
}
