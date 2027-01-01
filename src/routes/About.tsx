import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Check, Heart, Share2 } from "lucide-react";
import { PageHeader, SectionHeader } from "@/components/ui/Page";
import { Button, buttonClass } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";
import { usePwa } from "@/features/pwa/pwa";
import { APP_VERSION } from "@/config/app";
import { BRAND } from "@/config/brand";
import { shareSite } from "@/lib/shareSite";

const SOURCES = [
  { name: "Quran.com API", url: "https://api.quran.com", key: "about.srcQuran" },
  { name: "King Fahd Complex (KFGQPC)", url: "https://github.com/thetruetruth/quran-data-kfgqpc", key: "about.srcWarsh" },
  { name: "AlQuran Cloud", url: "https://alquran.cloud", key: "about.srcAlquran" },
  { name: "mp3quran.net", url: "https://mp3quran.net", key: "about.srcMp3" },
  { name: "EveryAyah", url: "https://everyayah.com", key: "about.srcEveryayah" },
  { name: "fawazahmed0/hadith-api (The Unlicense)", url: "https://github.com/fawazahmed0/hadith-api", key: "about.srcHadith" },
  { name: "adhan-js (MIT)", url: "https://github.com/batoulapps/adhan-js", key: "about.srcAdhanJs" },
  { name: "Aladhan", url: "https://aladhan.com", key: "about.srcAladhan" },
  { name: "GeoNames (CC BY 4.0)", url: "https://www.geonames.org", key: "about.srcCities" },
  { name: "Wikidata (CC0)", url: "https://www.wikidata.org", key: "about.srcWikidata" },
  { name: "Open-Meteo", url: "https://open-meteo.com", key: "about.srcGeo" },
  { name: "Hisn al-Muslim (hisnmuslim.com)", url: "https://www.hisnmuslim.com", key: "about.srcHisn" },
  { name: "Seen Arabic — Adhkar DB (MIT)", url: "https://github.com/Seen-Arabic/Morning-And-Evening-Adhkar-DB", key: "about.srcAdhkar" },
  { name: "Tilawa (MIT)", url: "https://tilawa.dev", key: "about.srcTilawa" },
  { name: "Tanzil (CC BY 3.0)", url: "https://tanzil.net", key: "about.srcTanzil" },
  { name: "Wikimedia Commons (CC0)", url: "https://commons.wikimedia.org/wiki/File:Adhan.ogg", key: "about.srcAdhan" },
];

const FONTS = [
  { name: "Amiri Quran (SIL OFL 1.1)", url: "https://github.com/aliftype/amiri" },
  { name: "IBM Plex Sans Arabic (SIL OFL 1.1)", url: "https://github.com/IBM/plex" },
  { name: "Noto Naskh Arabic (SIL OFL 1.1)", url: "https://fonts.google.com/noto/specimen/Noto+Naskh+Arabic" },
];

export default function About() {
  const { t } = useTranslation();
  const updateReady = usePwa((p) => p.updateReady);
  const applyUpdate = usePwa((p) => p.applyUpdate);
  // The footer and "More" link to a section of this page; the router doesn't scroll to it by itself.
  const { hash, key } = useLocation();
  useEffect(() => {
    if (!hash) return;
    let here = true;
    const go = () => here && document.getElementById(hash.slice(1))?.scrollIntoView();
    // Again once the fonts are in: they change the height of the text above.
    requestAnimationFrame(() => {
      go();
      void document.fonts.ready.then(go);
    });
    return () => {
      here = false;
    };
  }, [hash, key]);
  return (
    <section className="page mx-auto max-w-[var(--w-reading)]">
      <title>{`${t("footer.about")} · ${t("site.name")}`}</title>
      <meta name="description" content={t("about.metaDescription")} />
      <PageHeader title={t("site.name")} subtitle={t("site.tagline")} />
      <p className="measure mt-4 leading-[1.8] text-text">{t("about.body")}</p>

      <section id="privacy" className="mt-10 md:mt-20 scroll-mt-24" aria-labelledby="privacy-h">
        <SectionHeader id="privacy-h" title={t("footer.privacy")} />
        <ul className="measure mt-2 space-y-2 text-text">
          {(["privacy1", "privacy2", "privacy3", "privacy5", "privacy4"] as const).map((k) => (
            <li key={k} className="flex gap-3">
              <Check size={20} strokeWidth={1.5} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
              {t(`about.${k}`)}
            </li>
          ))}
        </ul>
      </section>

      {/* The same questions and answers are in the page crawlers read (scripts/seo-pages.mjs). */}
      <section id="faq" className="mt-10 md:mt-20 scroll-mt-24" aria-labelledby="faq-h">
        <SectionHeader id="faq-h" title={t("about.faq")} />
        <div className="mt-2 divide-y divide-border border-y border-border">
          {([1, 2, 3, 4, 5, 6] as const).map((i) => (
            <div key={i} className="py-4">
              <h3 className="text-[17px] font-semibold text-text">{t(`about.q${i}`)}</h3>
              <p className="measure mt-1 leading-[1.8] text-text-2">{t(`about.a${i}`)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* A plain link, not Ko-fi's own button: nothing of theirs loads here. */}
      {BRAND.supportUrl && (
        <section id="support" className="mt-10 md:mt-20 scroll-mt-24" aria-labelledby="support-h">
          <SectionHeader id="support-h" title={t("support.title")} />
          <div className="mt-2 rounded-[var(--r-lg)] border border-border bg-surface p-5 md:p-6">
            <p className="measure leading-[1.8] text-text">{t("support.body")}</p>
            <p className="measure mt-2 leading-[1.8] text-text-2">{t("support.share")}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a href={BRAND.supportUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("primary")}>
                <Heart strokeWidth={1.6} aria-hidden="true" />
                {t("support.cta")}
              </a>
              <Button icon={<Share2 strokeWidth={1.6} />} onClick={() => void shareSite(t)}>
                {t("mobile.shareApp")}
              </Button>
            </div>
            <p className="mt-4 text-[13px] text-text-3">{t("support.note")}</p>
          </div>
        </section>
      )}

      <section id="sources" className="mt-10 md:mt-20 scroll-mt-24" aria-labelledby="sources-h">
        <SectionHeader id="sources-h" title={t("about.sources")} />
        <ul className="mt-2 border-y border-border">
          {[...SOURCES.map((s) => ({ name: s.name, url: s.url, note: t(s.key) })), ...FONTS.map((f) => ({ ...f, note: t("about.font") }))].map((s) => (
            <li key={s.name} className="flex flex-wrap items-center justify-between gap-x-4 border-b border-border px-4 py-1 last:border-b-0">
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-medium text-accent hover:underline">
                {s.name}
              </a>
              <span className="text-[14px] text-text-2">{s.note}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-10 flex flex-wrap items-center gap-3 text-[14px] text-text-2">
        {t("footer.version", { v: APP_VERSION })}
        <Button
          variant="secondary"
          size="sm"
          onClick={() => (updateReady && applyUpdate ? applyUpdate() : void navigator.serviceWorker?.getRegistration().then((r) => r?.update()).then(() => toast(t("settings.upToDate"))))}
        >
          {updateReady ? t("pwa.update") : t("settings.checkUpdates")}
        </Button>
      </div>
    </section>
  );
}
