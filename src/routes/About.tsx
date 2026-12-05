import { useTranslation } from "react-i18next";
import { PageHeader, SectionHeader } from "@/components/ui/Page";

const SOURCES = [
  { name: "Quran.com API", url: "https://api.quran.com", key: "about.srcQuran" },
  { name: "AlQuran Cloud", url: "https://alquran.cloud", key: "about.srcAlquran" },
  { name: "mp3quran.net", url: "https://mp3quran.net", key: "about.srcMp3" },
  { name: "EveryAyah", url: "https://everyayah.com", key: "about.srcEveryayah" },
  { name: "fawazahmed0/hadith-api (The Unlicense)", url: "https://github.com/fawazahmed0/hadith-api", key: "about.srcHadith" },
  { name: "adhan-js (MIT)", url: "https://github.com/batoulapps/adhan-js", key: "about.srcAdhanJs" },
  { name: "Aladhan", url: "https://aladhan.com", key: "about.srcAladhan" },
  { name: "GeoNames (CC BY 4.0)", url: "https://www.geonames.org", key: "about.srcCities" },
  { name: "Wikidata (CC0)", url: "https://www.wikidata.org", key: "about.srcWikidata" },
  { name: "Open-Meteo", url: "https://open-meteo.com", key: "about.srcGeo" },
  { name: "BigDataCloud", url: "https://www.bigdatacloud.com", key: "about.srcReverse" },
  { name: "Hisn al-Muslim (hisnmuslim.com)", url: "https://www.hisnmuslim.com", key: "about.srcHisn" },
  { name: "Seen Arabic — Adhkar DB (MIT)", url: "https://github.com/Seen-Arabic/Morning-And-Evening-Adhkar-DB", key: "about.srcAdhkar" },
  { name: "Wikimedia Commons (CC0)", url: "https://commons.wikimedia.org/wiki/File:Adhan.ogg", key: "about.srcAdhan" },
];

export default function About() {
  const { t } = useTranslation();
  return (
    <section className="page max-w-[760px]">
      <title>{`${t("footer.about")} | ${t("site.name")}`}</title>
      <PageHeader title={<>{t("footer.about")}</>} />
      <p className="mt-6 leading-[1.9]">{t("about.body", { name: t("site.name") })}</p>
      <p className="mt-4 leading-[1.9] text-muted">{t("about.privacy")}</p>
      <SectionHeader className="mt-12" title={t("about.sources")} />
      <ul className="mt-4">
        {SOURCES.map((s) => (
          <li key={s.name} className="list-row flex-wrap justify-between gap-y-1">
            <a href={s.url} target="_blank" rel="noopener noreferrer" className="link">
              {s.name}
            </a>
            <span className="text-[14px] text-muted">{t(s.key)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
