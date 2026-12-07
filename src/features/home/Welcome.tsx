import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Check, LocateFixed, MapPin, Sparkle } from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { Button, buttonClass } from "@/components/ui/Button";
import { RadioList } from "@/components/ui/Controls";
import { CardLabel } from "@/components/ui/Display";
import { useUi } from "@/components/ui/uiStore";
import { LANGS } from "@/components/layout/Header";
import { useSettings, type Lang } from "@/features/settings/store";
import { useLocation } from "@/features/prayer/locationStore";
import { useGeoLocate } from "@/features/prayer/useGeoLocate";

const KEY = "welcome-done";
/** The most common translation per interface language (quran.com ids): Saheeh International, Hamidullah. */
const DEFAULT_TR: Record<Lang, number | null> = { ar: null, en: 20, fr: 31 };
const TR_NAME: Record<number, string> = { 20: "Saheeh International", 31: "Muhammad Hamidullah" };

export const welcomeDone = () => localStorage.getItem(KEY) === "1";

/** First visit: replaces "Continue reading" until the three-step setup is finished or skipped. */
export function WelcomeCard({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <section className="card flex min-w-0 flex-col p-4 md:p-5" data-section="quran" aria-labelledby="wc-h">
      <CardLabel icon={Sparkle}>{t("welcome.label")}</CardLabel>
      <p id="wc-h" className="mt-3 text-[20px] font-semibold leading-snug text-text">
        {t("welcome.title")}
      </p>
      <p className="mt-1 text-[15px] text-text-2">{t("welcome.text")}</p>
      <div className="mt-auto pt-5">
        <Button variant="primary" onClick={() => setOpen(true)}>
          {t("welcome.start")}
        </Button>
      </div>
      {open && <SetupSheet onClose={onDone} />}
    </section>
  );
}

function SetupSheet({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const [step, setStep] = useState(0);
  const s = useSettings();
  const place = useLocation((st) => st.current);
  const setCityOpen = useUi((st) => st.setCityOpen);
  const geo = useGeoLocate(s.lang);
  const tr = DEFAULT_TR[s.lang];

  const finish = () => {
    if (tr && s.translations.length === 0) s.set({ translations: [tr] });
    localStorage.setItem(KEY, "1");
    onClose();
  };
  const next = () => (step < 2 ? setStep(step + 1) : finish());

  return (
    <Sheet
      open
      onOpenChange={(o) => !o && finish()}
      variant="center"
      title={t(["welcome.stepLang", "welcome.stepCity", "welcome.stepTranslation"][step])}
      footer={
        <div className="flex items-center justify-between gap-3">
          <div className="flex gap-1.5" aria-label={t("welcome.stepOf", { n: step + 1, total: 3 })} role="img">
            {[0, 1, 2].map((i) => (
              <span key={i} className={`h-2 w-2 rounded-full ${i === step ? "bg-accent" : "bg-surface-3"}`} />
            ))}
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={next}>
              {t("welcome.skip")}
            </Button>
            <Button variant="primary" onClick={next}>
              {step < 2 ? t("common.next") : t("welcome.done")}
            </Button>
          </div>
        </div>
      }
    >
      {step === 0 && (
        <RadioList<Lang> label={t("footer.language")} value={s.lang} onChange={s.setLang} options={LANGS.map((l) => ({ value: l.code, label: l.label, lang: l.code }))} />
      )}
      {step === 1 && (
        <div className="space-y-3 pb-2">
          {place && (
            <p className="flex items-center gap-2 rounded-[var(--r-md)] bg-accent-tint px-3 py-2 text-accent">
              <Check size={18} strokeWidth={2} aria-hidden="true" />
              {t("prayer.setFor", { city: place.name })}
            </p>
          )}
          <p className="text-[14px] text-text-3">{t("prayer.locationWhy")}</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={geo.locate} loading={geo.status === "locating"} icon={<LocateFixed size={18} strokeWidth={1.5} aria-hidden="true" />}>
              {t("prayer.useMyLocation")}
            </Button>
            <Button variant="secondary" onClick={() => setCityOpen(true)} icon={<MapPin size={18} strokeWidth={1.5} aria-hidden="true" />}>
              {t("prayer.searchCity")}
            </Button>
          </div>
          {geo.status === "denied" && <p className="text-[14px] text-text-2">{t("prayer.geoBlocked")}</p>}
        </div>
      )}
      {step === 2 && (
        <div className="pb-2">
          {tr ? (
            <div className="flex items-center justify-between gap-3 rounded-[var(--r-md)] border border-border p-3">
              <span>
                <span className="block text-text">{TR_NAME[tr]}</span>
                <span className="block text-[14px] text-text-3">{t("welcome.trSelected")}</span>
              </span>
              <Link to="/settings#reading" onClick={finish} className={buttonClass("ghost", "sm")}>
                {t("prayer.change")}
              </Link>
            </div>
          ) : (
            <p className="text-text-2">{t("welcome.trArabic")}</p>
          )}
          <p className="mt-3 text-[14px] text-text-3">{t("welcome.later")}</p>
        </div>
      )}
    </Sheet>
  );
}
