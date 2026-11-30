import { useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Field, Select, Slider, TextToggle } from "@/components/ui/Controls";
import { Sheet } from "@/components/ui/Sheet";
import { toast } from "@/components/ui/Toast";
import { useSettings, defaultTafsir, type DigitPref, type Lang, type QuranFont, type TafsirId, type Theme } from "@/features/settings/store";
import { clearAllData, exportBackup, importBackup } from "@/features/settings/backup";
import { TranslationPicker } from "@/features/quran/reader/ReaderSettings";
import { getReciter } from "@/features/player/engine";
import { reciterName } from "@/features/player/reciters";
import { usePlayer } from "@/features/player/store";
import { TAFSIRS } from "@/lib/api/quran";
import { formatBytes, removeDownload, useDownloads } from "@/lib/offline";
import { useNumber } from "@/lib/format";
import { Fwd } from "@/components/ui/Fwd";
import { APP_SLUG } from "@/config/app";
import { InstallLink } from "@/features/pwa/PwaLines";
import { isIosSafari, usePwa } from "@/features/pwa/pwa";
import { useDigitOptions } from "@/components/layout/QuickSettings";

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-8">
      <h2 id={`${id}-h`} className="border-b border-rule pb-3 font-display text-[24px] font-bold">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function Settings() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const s = useSettings();
  const reciterId = usePlayer((p) => p.reciterId);
  const setPlayer = usePlayer((p) => p.set);
  const downloads = useDownloads((d) => d.items);
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const total = Object.values(downloads).reduce((a, d) => a + d.size, 0);
  const digitOptions = useDigitOptions();
  const installed = usePwa((p) => p.installed);
  const canPrompt = usePwa((p) => !!p.installEvent);

  return (
    <section className="pt-14 sm:pt-[72px]">
      <title>{`${t("nav.settings")} | ${t("site.name")}`}</title>
      <h1 className="font-display text-[26px] font-bold">{t("nav.settings")}</h1>
      <p className="mt-1 text-[14px] text-muted">{t("library.localOnly")}</p>

      <div className="mt-12 grid gap-x-16 gap-y-[72px] lg:grid-cols-2">
        <Section id="general" title={t("settings.general")}>
          <Field label={t("footer.language")}>
            <TextToggle<Lang>
              label={t("footer.language")}
              value={s.lang}
              onChange={s.setLang}
              options={[
                { value: "ar", label: "العربية" },
                { value: "en", label: "English" },
                { value: "fr", label: "Français" },
              ]}
            />
          </Field>
          <Field label={t("settings.theme")}>
            <TextToggle<Theme>
              label={t("settings.theme")}
              value={s.theme}
              onChange={s.setTheme}
              options={[
                { value: "light", label: t("settings.light") },
                { value: "dark", label: t("settings.dark") },
                { value: "system", label: t("settings.system") },
              ]}
            />
          </Field>
          <Field label={t("settings.digits")}>
            <TextToggle<DigitPref>
              label={t("settings.digits")}
              value={s.digits}
              onChange={s.setDigits}
              options={digitOptions}
            />
          </Field>
          <Field label={t("prayer.clock")}>
            <TextToggle
              label={t("prayer.clock")}
              value={s.clock}
              onChange={(v) => s.set({ clock: v })}
              options={[
                { value: "24h", label: t("prayer.h24") },
                { value: "12h", label: t("prayer.h12") },
              ]}
            />
          </Field>
        </Section>

        <Section id="reading" title={t("settings.reading")}>
          <Field label={t("settings.quranFont")}>
            <TextToggle<QuranFont>
              label={t("settings.quranFont")}
              value={s.quranFont}
              onChange={(v) => s.set({ quranFont: v })}
              options={[
                { value: "amiri-quran", label: "Amiri Quran" },
                { value: "amiri", label: "Amiri" },
              ]}
            />
          </Field>
          <Field label={`${t("settings.quranSize")} · ${n(s.quranSize)}`}>
            <Slider label={t("settings.quranSize")} value={s.quranSize} min={24} max={48} step={2} onChange={(v) => s.set({ quranSize: v })} dir={lang === "ar" ? "rtl" : "ltr"} />
            <p className="quran-text mt-3 text-center" style={{ fontSize: s.quranSize }} lang="ar" dir="rtl" aria-hidden="true">
              ﴿١﴾
            </p>
          </Field>
          <Field label={t("settings.defaultTafsir")}>
            <Select<TafsirId>
              label={t("settings.defaultTafsir")}
              value={s.tafsirId ?? defaultTafsir(lang)}
              onChange={(v) => s.set({ tafsirId: v })}
              options={TAFSIRS.map((x) => ({ value: x.id, label: lang === "ar" ? x.ar : x.en }))}
            />
          </Field>
          <Field label={t("settings.translations")}>
            <TranslationPicker />
          </Field>
        </Section>

        <Section id="listening" title={t("settings.listening")}>
          <Field label={t("settings.defaultReciter")}>
            <p className="flex flex-wrap items-baseline gap-x-4">
              <span>{reciterName(getReciter(reciterId), lang)}</span>
              <button type="button" className="link text-[14px]" onClick={() => setPlayer({ pickerOpen: true })}>
                {t("player.changeReciter")}
              </button>
            </p>
          </Field>
          <Field label={t("settings.downloads")}>
            {Object.keys(downloads).length === 0 ? (
              <p className="text-[14px] text-muted">
                {t("settings.noDownloads")}{" "}
                <Link to="/listen" className="link">
                  {t("nav.listen")}
                </Link>
              </p>
            ) : (
              <>
                <p className="text-[13px] text-muted">{t("settings.downloadsTotal", { size: formatBytes(total, n) })}</p>
                <ul className="mt-2">
                  {Object.values(downloads).map((d) => (
                    <li key={d.url} className="flex items-baseline justify-between gap-3 border-b border-rule py-2 text-[14px] last:border-0">
                      <span className="min-w-0 truncate">{d.title}</span>
                      <span className="flex shrink-0 gap-3 text-muted">
                        {formatBytes(d.size, n)}
                        <button type="button" className="link" onClick={() => void removeDownload(d.url)}>
                          {t("common.remove")}
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Field>
        </Section>

        <Section id="prayer" title={t("nav.prayer")}>
          <p className="py-4 text-[15px]">
            <Link to="/prayer-times#calc" className="link">
              {t("prayer.calcSettings")}
              <Fwd />
            </Link>
          </p>
          <p className="text-[15px]">
            <Link to="/prayer-times#adhan" className="link">
              {t("prayer.adhan")}
              <Fwd />
            </Link>
          </p>
        </Section>

        <Section id="app" title={t("pwa.section")}>
          <div className="py-4 text-[15px] leading-[1.8]">
            {installed ? (
              <p className="text-muted">{t("pwa.installed")}</p>
            ) : canPrompt ? (
              <InstallLink />
            ) : (
              <p className="text-muted">{isIosSafari() ? t("pwa.iosHowTo") : t("pwa.otherHowTo")}</p>
            )}
          </div>
        </Section>

        <Section id="data" title={t("settings.data")}>
          <p className="py-4 text-[14px] leading-[1.8] text-muted">{t("settings.dataHint")}</p>
          <div className="flex flex-wrap gap-x-6 gap-y-3 text-[15px]">
            <button
              type="button"
              className="link"
              onClick={() => {
                const url = URL.createObjectURL(new Blob([exportBackup()], { type: "application/json" }));
                const a = document.createElement("a");
                a.href = url;
                a.download = `${APP_SLUG}-backup-${new Date().toISOString().slice(0, 10)}.json`;
                a.click();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
              }}
            >
              {t("settings.export")}
            </button>
            <button type="button" className="link" onClick={() => fileRef.current?.click()}>
              {t("settings.import")}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                  importBackup(await f.text());
                  toast(t("settings.imported"));
                  setTimeout(() => location.reload(), 600);
                } catch {
                  toast(t("settings.importFailed"));
                }
                e.target.value = "";
              }}
            />
            <button type="button" className="link text-error" onClick={() => setConfirmClear(true)}>
              {t("settings.clear")}
            </button>
          </div>
        </Section>
      </div>

      <Sheet open={confirmClear} onOpenChange={setConfirmClear} variant="center" title={t("settings.clear")}>
        <p className="leading-[1.8]">{t("settings.clearConfirm")}</p>
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" className="rounded-[4px] px-4 py-2" onClick={() => setConfirmClear(false)}>
            {t("common.cancel")}
          </button>
          <button
            type="button"
            className="rounded-[4px] bg-[var(--error)] px-4 py-2 text-bg"
            onClick={async () => {
              await clearAllData();
              location.href = "/";
            }}
          >
            {t("settings.clearYes")}
          </button>
        </div>
      </Sheet>
    </section>
  );
}
