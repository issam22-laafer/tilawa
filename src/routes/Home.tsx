import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AdhkarCard, ContinueCard, Greeting, HomeSearch, KhatmaCard, NextPrayerCard } from "@/features/home/Today";
import { AyahOfTheDay, HadithOfTheDay, QuickAccess, SurahList } from "@/features/home/Daily";
import { WelcomeCard, welcomeDone } from "@/features/home/Welcome";
import { useLibrary } from "@/features/library/store";
import { InstallCard } from "@/features/pwa/PwaLines";

/**
 * Home: a calm daily dashboard. Three cards answer "what now?" (next prayer, continue reading, adhkar of the
 * moment), then the khatma and quick tools, then the ayah and hadith of the day, then surahs.
 * Desktop grid (1200px, 24px gaps): 4·4·4 / 4·8 / 7·5 / 12.
 */
export default function Home() {
  const { t } = useTranslation();
  const lastRead = useLibrary((s) => s.lastRead);
  const [welcomed, setWelcomed] = useState(welcomeDone);
  const firstVisit = !lastRead && !welcomed;
  return (
    <div className="page mx-auto max-w-[var(--w-grid)]">
      <title>{`${t("site.name")} · ${t("site.titleTail")}`}</title>
      <meta name="description" content={t("site.description")} />
      <Greeting />
      <HomeSearch />

      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-12 lg:gap-6">
        <div className="flex lg:col-span-4 [&>*]:flex-1">
          <NextPrayerCard />
        </div>
        <div className="flex lg:col-span-4 [&>*]:flex-1">{firstVisit ? <WelcomeCard onDone={() => setWelcomed(true)} /> : <ContinueCard />}</div>
        <div className="flex md:col-span-2 lg:col-span-4 [&>*]:flex-1">
          <AdhkarCard />
        </div>
      </div>

      {/* Phones: the khatma is a slim row, and only with a plan. */}
      <div className="md:hidden">
        <KhatmaCard slim />
      </div>

      <div className="mt-4 grid gap-4 lg:mt-6 lg:grid-cols-12 lg:gap-6">
        <div className="hidden md:flex lg:col-span-4 [&>*]:flex-1">
          <KhatmaCard />
        </div>
        <QuickAccess className="lg:col-span-8" />
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-12 lg:gap-6">
        <AyahOfTheDay className="lg:col-span-7" />
        <HadithOfTheDay className="lg:col-span-5" />
      </div>

      <div className="mt-10">
        <SurahList />
      </div>
      <InstallCard />
    </div>
  );
}
