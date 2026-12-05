import { useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  ALargeSmall,
  Bell,
  BookOpenText,
  Calculator,
  Clock,
  Download,
  FileDown,
  FileUp,
  Globe,
  Hash,
  Headphones,
  Languages,
  Smartphone,
  SunMoon,
  Trash2,
  Type,
  Vibrate,
  type LucideIcon,
} from "lucide-react";
import { Select, Slider, Switch, TextToggle } from "@/components/ui/Controls";
import { Group, Row } from "@/components/mobile/Grouped";
import { Sheet } from "@/components/ui/Sheet";
import { toast } from "@/components/ui/Toast";
import { useSettings, defaultTafsir, type DigitPref, type Lang, type QuranFont, type TafsirId, type Theme } from "@/features/settings/store";
import { clearAllData, exportBackup, importBackup } from "@/features/settings/backup";
import { TranslationPicker } from "@/features/quran/reader/ReaderSettings";
import { getReciter } from "@/features/player/engine";
import { reciterName } from "@/features/player/reciters";
import { usePlayer } from "@/features/player/store";
import { usePrayerSettings } from "@/features/prayer/prayerStore";
import { useLocation } from "@/features/prayer/locationStore";
import { methodForCountry, methodName } from "@/lib/prayer/methods";
import { TAFSIRS } from "@/lib/api/quran";
import { formatBytes, useDownloads } from "@/lib/offline";
import { useNumber } from "@/lib/format";
import { APP_SLUG } from "@/config/app";
import { startInstall } from "@/features/pwa/InstallDialog";
import { usePwa } from "@/features/pwa/pwa";
import { LANGS } from "@/components/layout/Header";
import { useDigitOptions } from "@/components/layout/QuickSettings";
import { PageHeader } from "@/components/ui/Page";
import { Button, buttonClass } from "@/components/ui/Button";

const ICON_DOT = "my-2.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent";

/**
 * A grouped-list row that holds a control (the house Row only holds text). `inline` puts the control
 * on the end side of the title; otherwise it sits full-width under the title.
 */
function ControlRow({ icon: Icon, title, hint, inline, children }: { icon: LucideIcon; title?: ReactNode; hint?: ReactNode; inline?: boolean; children: ReactNode }) {
  return (
    <li className="flex gap-3 ps-4">
      <span className={ICON_DOT}>
        <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
      </span>
      <div className={`min-w-0 flex-1 pe-4 [li+li_&]:border-t [li+li_&]:border-rule ${title ? "py-3" : ""} ${inline ? "flex flex-wrap items-center justify-between gap-x-4 gap-y-2" : ""}`}>
        {title && (
          <div className="min-w-0">
            <p className="text-[16px]">{title}</p>
            {hint && <p className="text-[13px] text-muted">{hint}</p>}
          </div>
        )}
        <div className={title && !inline ? "mt-2.5" : ""}>{children}</div>
      </div>
    </li>
  );
}

const GROUPS = ["appearance", "reading", "listening", "prayer", "app", "data"] as const;

/** One column of inset-grouped rows (same pattern as the More page); a section index on wide screens. */
export default function Settings() {
  const { t } = useTranslation();
  const { n, lang, s: digitsOf } = useNumber();
  const s = useSettings();
  const reciterId = usePlayer((p) => p.reciterId);
  const setPlayer = usePlayer((p) => p.set);
  const downloads = useDownloads((d) => d.items);
  const method = usePrayerSettings((p) => p.method);
  const countryCode = useLocation((l) => l.current?.countryCode);
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [translationsOpen, setTranslationsOpen] = useState(false);
  const total = Object.values(downloads).reduce((a, d) => a + d.size, 0);
  const digitOptions = useDigitOptions();
  const installed = usePwa((p) => p.installed);
  const updateReady = usePwa((p) => p.updateReady);
  const applyUpdate = usePwa((p) => p.applyUpdate);
  const groupTitle = { appearance: t("settings.appearance"), reading: t("settings.reading"), listening: t("settings.listening"), prayer: t("nav.prayer"), app: t("pwa.section"), data: t("settings.data") };

  function exportFile() {
    const url = URL.createObjectURL(new Blob([exportBackup()], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${APP_SLUG}-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <section className="pt-14 sm:pt-[72px]">
      <title>{`${t("nav.settings")} | ${t("site.name")}`}</title>
      <PageHeader title={<>{t("nav.settings")}</>} subtitle={t("library.localOnly")} />

      <div className="mt-8 gap-16 lg:grid lg:grid-cols-[minmax(0,640px)_200px]">
        <div className="max-w-[640px]">
          {updateReady && applyUpdate && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-line bg-surface p-4">
              <span className="text-[15px]">{t("pwa.updateReady")}</span>
              <button type="button" className={buttonClass("primary", "sm")} onClick={applyUpdate}>
                {t("pwa.update")}
              </button>
            </div>
          )}

          <Group id="appearance" title={groupTitle.appearance}>
            <ControlRow icon={Globe} title={t("footer.language")}>
              <TextToggle<Lang> stretch label={t("footer.language")} value={s.lang} onChange={s.setLang} options={LANGS.map((l) => ({ value: l.code, label: l.label }))} />
            </ControlRow>
            <ControlRow icon={SunMoon} title={t("settings.theme")}>
              <TextToggle<Theme>
                stretch
                label={t("settings.theme")}
                value={s.theme}
                onChange={s.setTheme}
                options={[
                  { value: "light", label: t("settings.light") },
                  { value: "dark", label: t("settings.dark") },
                  { value: "system", label: t("settings.system") },
                ]}
              />
            </ControlRow>
            <ControlRow icon={Hash} title={t("settings.digits")} hint={t("settings.digitsPreview", { example: digitsOf("12:24 · 114") })}>
              {/* The numerals say it all on narrow rows; the full names stay for screen readers. */}
              <TextToggle<DigitPref>
                stretch
                label={t("settings.digits")}
                value={s.digits}
                onChange={s.setDigits}
                options={digitOptions.map((o) => ({
                  value: o.value,
                  label:
                    o.value === "auto" ? (
                      o.label
                    ) : (
                      <>
                        <span aria-hidden="true">{o.value === "arab" ? "١٢٣" : "123"}</span>
                        <span className="sr-only">{o.label}</span>
                      </>
                    ),
                }))}
              />
            </ControlRow>
            <ControlRow icon={Clock} title={t("prayer.clock")} inline>
              <TextToggle
                label={t("prayer.clock")}
                value={s.clock}
                onChange={(v) => s.set({ clock: v })}
                options={[
                  { value: "24h", label: t("prayer.h24", { n: n(24) }) },
                  { value: "12h", label: t("prayer.h12", { n: n(12) }) },
                ]}
              />
            </ControlRow>
            {typeof navigator !== "undefined" && "vibrate" in navigator && (
              <ControlRow icon={Vibrate}>
                <Switch checked={s.haptics} onChange={(v) => s.set({ haptics: v })} label={t("settings.haptics")} hint={t("settings.hapticsHint")} />
              </ControlRow>
            )}
          </Group>

          <Group id="reading" title={groupTitle.reading}>
            <ControlRow icon={Type} title={t("settings.quranFont")} inline>
              <TextToggle<QuranFont>
                label={t("settings.quranFont")}
                value={s.quranFont}
                onChange={(v) => s.set({ quranFont: v })}
                options={[
                  { value: "amiri-quran", label: "Amiri Quran" },
                  { value: "amiri", label: "Amiri" },
                ]}
              />
            </ControlRow>
            <ControlRow icon={ALargeSmall} title={`${t("settings.quranSize")} · ${n(s.quranSize)}`}>
              <div className="flex items-center gap-4">
                <Slider label={t("settings.quranSize")} value={s.quranSize} min={24} max={48} step={2} onChange={(v) => s.set({ quranSize: v })} dir={lang === "ar" ? "rtl" : "ltr"} />
                {/* Fixed-width preview so the slider doesn't jump while the marker grows. */}
                <span className="quran-text w-16 shrink-0 text-center text-accent" style={{ fontSize: s.quranSize, lineHeight: 1.4 }} lang="ar" aria-hidden="true">
                  ﴿١﴾
                </span>
              </div>
            </ControlRow>
            <ControlRow icon={BookOpenText} title={t("settings.defaultTafsir")}>
              <Select<TafsirId>
                label={t("settings.defaultTafsir")}
                value={s.tafsirId ?? defaultTafsir(lang)}
                onChange={(v) => s.set({ tafsirId: v })}
                options={TAFSIRS.map((x) => ({ value: x.id, label: lang === "ar" ? x.ar : x.en }))}
              />
            </ControlRow>
            <Row
              icon={Languages}
              title={t("settings.translations")}
              trailing={s.translations.length ? t("settings.selectedN", { n: n(s.translations.length) }) : t("settings.noTranslation")}
              onClick={() => setTranslationsOpen(true)}
            />
          </Group>

          <Group id="listening" title={groupTitle.listening}>
            <Row icon={Headphones} title={t("settings.defaultReciter")} subtitle={reciterName(getReciter(reciterId), lang)} onClick={() => setPlayer({ pickerOpen: true })} />
            <Row
              icon={Download}
              title={t("offline.title")}
              subtitle={Object.keys(downloads).length ? t("settings.downloadsTotal", { size: formatBytes(total, n) }) : t("offline.summaryEmpty")}
              to="/settings/offline"
            />
          </Group>

          <Group id="prayer" title={groupTitle.prayer}>
            <Row icon={Calculator} title={t("settings.prayerCalc")} subtitle={methodName(method ?? methodForCountry(countryCode), lang)} to="/prayer-times#calc" />
            <Row icon={Bell} title={t("prayer.adhan")} to="/prayer-times#adhan" />
          </Group>

          <Group id="app" title={groupTitle.app}>
            {installed ? (
              <Row icon={Smartphone} title={t("pwa.installed")} />
            ) : (
              <Row icon={Smartphone} title={t("pwa.install")} subtitle={(t("install.benefits", { returnObjects: true, n: n(5) }) as string[])[0]} onClick={startInstall} />
            )}
          </Group>

          <Group id="data" title={groupTitle.data} footer={t("settings.dataHint")}>
            <Row icon={FileDown} title={t("settings.export")} onClick={exportFile} chevron={false} />
            <Row icon={FileUp} title={t("settings.import")} onClick={() => fileRef.current?.click()} chevron={false} />
            <Row icon={Trash2} title={t("settings.clear")} onClick={() => setConfirmClear(true)} chevron={false} danger />
          </Group>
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
        </div>

        {/* Wide screens: jump to a group. */}
        <nav aria-label={t("settings.sections")} className="sticky top-[calc(var(--header-h,0px)+24px)] hidden self-start lg:block">
          <ul className="space-y-1 border-s border-rule ps-4 text-[14px]">
            {GROUPS.map((g) => (
              <li key={g}>
                <a href={`#${g}`} className="block py-1 text-muted hover:text-ink">
                  {groupTitle[g]}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <Sheet open={translationsOpen} onOpenChange={setTranslationsOpen} title={t("settings.translations")}>
        <TranslationPicker />
      </Sheet>

      <Sheet open={confirmClear} onOpenChange={setConfirmClear} variant="center" title={t("settings.clear")}>
        <p className="leading-[1.8]">{t("settings.clearConfirm")}</p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setConfirmClear(false)}>
            {t("common.cancel")}
          </Button>
          <Button
            variant="danger"
            onClick={async () => {
              await clearAllData();
              location.href = "/";
            }}
          >
            {t("settings.clearYes")}
          </Button>
        </div>
      </Sheet>
    </section>
  );
}
