import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import {
  Gauge,
  Info,
  Mail,
  MapPin,
  Mic,
  Navigation,
  RefreshCw,
  Rows3,
  Shield,
  SkipForward,
  Tag,
  WholeWord,
  Wind,
  ALargeSmall,
  Bell,
  BookOpen,
  BookOpenText,
  Calculator,
  Clock,
  Download,
  FileDown,
  FileUp,
  Share2,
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
import { ConfirmSheet, Sheet } from "@/components/ui/Sheet";
import { RiwayaToggle } from "@/features/quran/reader/RiwayaToggle";
import { SoundsSwitch } from "@/features/recite/SoundsSwitch";
import { toast } from "@/components/ui/Toast";
import { QURAN_SIZE, useSettings, defaultTafsir, type DigitPref, type Lang, type QuranFont, type ReaderMode, type TafsirId, type Theme } from "@/features/settings/store";
import { clearAllData, exportBackup, openBackup, restoreBackup, type ReadBackup } from "@/features/settings/backup";
import { useLibrary } from "@/features/library/store";
import { TranslationPicker } from "@/features/quran/reader/ReaderSettings";
import { getReciter, useDefaultReciterId } from "@/features/player/engine";
import { reciterName } from "@/features/player/reciters";
import { usePlayer } from "@/features/player/store";
import { usePrayerSettings } from "@/features/prayer/prayerStore";
import { useLocation } from "@/features/prayer/locationStore";
import { methodForCountry, methodName } from "@/lib/prayer/methods";
import { TAFSIRS } from "@/lib/tafsir";
import { formatBytes, useDownloads } from "@/lib/offline";
import { dateLang, useNumber } from "@/lib/format";
import { TRANSFER_RESULT } from "@/lib/storage";
import { APP_SLUG, APP_VERSION } from "@/config/app";
import { useUi } from "@/components/ui/uiStore";
import { setSpeed } from "@/features/player/engine";

// Feedback goes to the project contact (the same address the footer used).
const FEEDBACK = "issamlaafer509@gmail.com";
import { startInstall } from "@/features/pwa/InstallDialog";
import { usePwa } from "@/features/pwa/pwa";
import { LANGS } from "@/components/layout/Header";
import { useDigitOptions, useThemeOptions } from "@/components/layout/QuickSettings";
import { PageHeader } from "@/components/ui/Page";
import { IconBadge } from "@/components/ui/IconBadge";
import { buttonClass } from "@/components/ui/Button";


/**
 * A grouped-list row that holds a control (the house Row only holds text). `inline` puts the control
 * on the end side of the title; otherwise it sits full-width under the title.
 */
function ControlRow({ icon: Icon, title, hint, inline, children }: { icon: LucideIcon; title?: ReactNode; hint?: ReactNode; inline?: boolean; children: ReactNode }) {
  return (
    <li className="flex gap-3 ps-4">
      <IconBadge icon={Icon} className="my-2" />
      <div className={`min-w-0 flex-1 pe-4 [li+li_&]:border-t [li+li_&]:border-border ${title ? "py-3" : ""} ${inline ? "flex flex-wrap items-center justify-between gap-x-4 gap-y-2" : ""}`}>
        {title && (
          <div className="min-w-0">
            <p className="text-[16px] text-text-2">{title}</p>
            {hint && <p className="text-[14px] text-text-3">{hint}</p>}
          </div>
        )}
        <div className={`min-w-0 max-w-full ${title && !inline ? "mt-2.5" : ""}`}>{children}</div>
      </div>
    </li>
  );
}

const GROUPS = ["appearance", "reading", "listening", "prayer", "data", "app"] as const;

/** The group at the top of the screen, and its link kept in view in the row of links. */
function useGroupOnScreen(chips: RefObject<HTMLElement | null>) {
  const [here, setHere] = useState<string>(GROUPS[0]);
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const line = (chips.current?.getBoundingClientRect().bottom ?? 0) + 60;
        const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
        setHere(atEnd && scrollY > 0 ? GROUPS[GROUPS.length - 1] : ([...GROUPS].reverse().find((g) => (document.getElementById(g)?.getBoundingClientRect().top ?? Infinity) <= line) ?? GROUPS[0]));
      });
    };
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("scroll", onScroll);
    };
  }, [chips]);
  useEffect(() => {
    const row = chips.current;
    const a = row?.querySelector<HTMLElement>(`a[href="#${here}"]`);
    if (!row || !a) return;
    const r = a.getBoundingClientRect();
    const box = row.getBoundingClientRect();
    row.scrollBy({ left: r.left + r.width / 2 - (box.left + box.width / 2) });
  }, [here, chips]);
  return here;
}

/** Grouped rows on phones; a sticky group menu on the start side on desktop. Every row shows its current value. */
export default function Settings() {
  const { t } = useTranslation();
  const { n, lang, digits, s: digitsOf } = useNumber();
  const s = useSettings();
  const reciterId = useDefaultReciterId();
  const autoContinue = usePlayer((p) => p.autoContinue);
  const speed = usePlayer((p) => p.speed);
  const setPlayer = usePlayer((p) => p.set);
  const downloads = useDownloads((d) => d.items);
  const method = usePrayerSettings((p) => p.method);
  const place = useLocation((l) => l.current);
  const setCityOpen = useUi((u) => u.setCityOpen);
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [incoming, setIncoming] = useState<ReadBackup | null>(null);
  const chipsRef = useRef<HTMLElement>(null);
  const here = useGroupOnScreen(chipsRef);
  const [translationsOpen, setTranslationsOpen] = useState(false);
  const total = Object.values(downloads).reduce((a, d) => a + d.size, 0);
  const digitOptions = useDigitOptions();
  const themes = useThemeOptions();
  const installed = usePwa((p) => p.installed);
  const updateReady = usePwa((p) => p.updateReady);
  const applyUpdate = usePwa((p) => p.applyUpdate);
  const systemReduce = typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const groupTitle = { appearance: t("settings.appearance"), reading: t("settings.reading"), listening: t("settings.listening"), prayer: t("nav.prayer"), data: t("settings.data"), app: t("settings.app") };

  const backupFile = () => new File([exportBackup()], `${APP_SLUG}-backup-${new Date().toISOString().slice(0, 10)}.json`, { type: "application/json" });
  // Phone to phone: the system share sheet (Nearby Share, AirDrop, a chat with yourself) carries the backup file.
  const canShareFile = typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [new File(["{}"], "x.json", { type: "application/json" })] });
  async function shareFile() {
    try {
      await navigator.share({ files: [backupFile()], title: t("settings.shareBackup") });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) exportFile();
    }
  }

  function exportFile() {
    const url = URL.createObjectURL(new Blob([exportBackup()], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${APP_SLUG}-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(t("settings.exported"));
  }

  return (
    <section className="page mx-auto max-w-[var(--w-list)]">
      <title>{`${t("nav.settings")} · ${t("site.name")}`}</title>
      <meta name="robots" content="noindex" />
      <PageHeader title={t("nav.settings")} subtitle={t("library.localOnly")} />

      {/* Phones and tablets: the groups as one line of links that stays under the app bar; the one on screen is marked. */}
      <nav ref={chipsRef} aria-label={t("settings.sections")} className="sticky-bar tab-scroller mt-2 flex gap-2 overflow-x-auto py-2 lg:hidden">
        {GROUPS.map((g) => (
          <a
            key={g}
            href={`#${g}`}
            aria-current={here === g ? "true" : undefined}
            onClick={(e) => {
              e.preventDefault();
              document.getElementById(g)?.scrollIntoView({ block: "start" });
              history.replaceState(history.state, "", `#${g}`);
            }}
            className={`press inline-flex h-10 shrink-0 items-center rounded-full border px-3.5 text-[14px] pointer-coarse:h-11 ${here === g ? "border-border-input bg-accent-tint font-semibold text-text" : "border-border-input text-text-2"}`}
          >
            {groupTitle[g]}
          </a>
        ))}
      </nav>

      <div className="mt-4 gap-12 lg:mt-6 lg:grid lg:grid-cols-[180px_minmax(0,1fr)]">
        {/* Wide screens: the group menu on the start side; a click scrolls and updates the hash. */}
        <nav aria-label={t("settings.sections")} className="sticky top-[calc(var(--header-h,0px)+24px)] hidden self-start lg:block">
          <ul className="space-y-0.5 text-[15px]">
            {GROUPS.map((g) => (
              <li key={g}>
                <a href={`#${g}`} className="block rounded-[var(--r-md)] px-3 py-2 text-text-2 hover:bg-surface-2 hover:text-text">
                  {groupTitle[g]}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0 max-w-[680px] max-lg:mx-auto max-lg:[&>section]:scroll-mt-[calc(var(--header-h,0px)+72px)]">
          {updateReady && applyUpdate && (
            <div className="card mb-6 flex flex-wrap items-center justify-between gap-3 p-4 md:p-5">
              <span className="text-[15px]">{t("pwa.updateReady")}</span>
              <button type="button" className={buttonClass("primary", "sm")} onClick={applyUpdate}>
                {t("pwa.update")}
              </button>
            </div>
          )}

          <Group id="appearance" title={groupTitle.appearance} section="plum">
            <ControlRow icon={Globe} title={t("footer.language")}>
              <TextToggle<Lang> stretch label={t("footer.language")} value={s.lang} onChange={s.setLang} options={LANGS.map((l) => ({ value: l.code, label: <span lang={l.code}>{l.label}</span> }))} />
            </ControlRow>
            <ControlRow icon={SunMoon} title={t("settings.theme")}>
              <TextToggle<Theme> stretch label={t("settings.theme")} value={s.theme} onChange={s.setTheme} options={themes} />
            </ControlRow>
            <ControlRow icon={ALargeSmall} title={t("settings.uiSize")} hint={`${n(Math.round((s.uiScale ?? 1) * 100))}${lang === "ar" ? "٪" : "%"}`}>
              <Slider label={t("settings.uiSize")} value={s.uiScale ?? 1} min={0.9} max={1.3} step={0.05} onChange={(v) => s.set({ uiScale: Math.round(v * 100) / 100 })} dir={lang === "ar" ? "rtl" : "ltr"} />
            </ControlRow>
            <ControlRow icon={Hash} title={t("settings.digits")} hint={t("settings.digitsPreview", { example: digitsOf("12:24") + "، " + digitsOf("114") })}>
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
            <ControlRow icon={Wind}>
              <Switch checked={s.reduceMotion ?? systemReduce} onChange={(v) => s.set({ reduceMotion: v })} label={t("settings.reduceMotion")} hint={s.reduceMotion == null ? t("settings.followsSystem") : undefined} />
            </ControlRow>
            {typeof navigator !== "undefined" && "vibrate" in navigator && (
              <ControlRow icon={Vibrate}>
                <Switch checked={s.haptics} onChange={(v) => s.set({ haptics: v })} label={t("settings.haptics")} hint={t("settings.hapticsHint")} />
              </ControlRow>
            )}
          </Group>

          <Group id="reading" title={groupTitle.reading} section="quran">
            <ControlRow icon={BookOpenText} title={t("reader.mode")} hint={t("settings.modeHint")}>
              <TextToggle<ReaderMode>
                stretch
                label={t("reader.mode")}
                value={s.readerMode}
                onChange={(readerMode) => {
                  s.set({ readerMode });
                  // "Continue reading" opens in the view chosen here.
                  useLibrary.setState((x) => (x.lastRead ? { lastRead: { ...x.lastRead, book: readerMode === "book" } } : {}));
                }}
                options={[
                  { value: "ayah", label: t("reader.ayahMode") },
                  { value: "mushaf", label: t("reader.mushafMode") },
                  { value: "book", label: t("mushaf.title") },
                ]}
              />
            </ControlRow>
            <ControlRow icon={BookOpen} title={t("reader.riwaya")} hint={t("reader.riwayaHint")}>
              <RiwayaToggle />
            </ControlRow>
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
            <ControlRow icon={ALargeSmall} title={t("settings.quranSize")} hint={n(s.quranSize)}>
              <div className="flex items-center gap-4">
                <Slider label={t("settings.quranSize")} value={s.quranSize} {...QURAN_SIZE} onChange={(v) => s.set({ quranSize: v })} dir={lang === "ar" ? "rtl" : "ltr"} />
                <span className="quran-text w-16 shrink-0 text-center text-gold" style={{ fontSize: Math.min(s.quranSize, 40), lineHeight: 1.4 }} lang="ar" aria-hidden="true">
                  ﴿١﴾
                </span>
              </div>
            </ControlRow>
            <ControlRow icon={Rows3} title={t("settings.lineSpacing")}>
              <TextToggle
                stretch
                label={t("settings.lineSpacing")}
                value={s.lineSpacing ?? "normal"}
                onChange={(v) => s.set({ lineSpacing: v })}
                options={[
                  { value: "compact", label: t("settings.spacing_compact") },
                  { value: "normal", label: t("settings.spacing_normal") },
                  { value: "relaxed", label: t("settings.spacing_relaxed") },
                ]}
              />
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
            <ControlRow icon={WholeWord}>
              <Switch checked={s.wordByWord} onChange={(v) => s.set({ wordByWord: v })} label={t("reader.wordByWord")} />
            </ControlRow>
            <ControlRow icon={Navigation}>
              <Switch checked={s.autoFollow} onChange={(v) => s.set({ autoFollow: v })} label={t("reader.autoFollow")} />
            </ControlRow>
            <ControlRow icon={Mic}>
              <SoundsSwitch />
            </ControlRow>
          </Group>

          <Group id="listening" title={groupTitle.listening} section="listen">
            <Row icon={Headphones} title={t("settings.defaultReciter")} trailing={reciterName(getReciter(reciterId), lang)} onClick={() => setPlayer({ pickerOpen: true })} />
            <ControlRow icon={SkipForward}>
              <Switch checked={autoContinue} onChange={(v) => setPlayer({ autoContinue: v })} label={t("player.continue")} />
            </ControlRow>
            <ControlRow icon={Gauge} title={t("player.speed")} inline>
              <TextToggle<number> label={t("player.speed")} value={speed} onChange={setSpeed} options={[0.75, 1, 1.25, 1.5, 2].map((v) => ({ value: v, label: `${n(v)}×` }))} />
            </ControlRow>
          </Group>

          <Group id="prayer" title={groupTitle.prayer} section="prayer">
            <Row icon={MapPin} title={t("prayer.cityTitle")} trailing={place?.name ?? t("prayer.chooseCity")} onClick={() => setCityOpen(true)} />
            <Row icon={Calculator} title={t("settings.prayerCalc")} trailing={methodName(method ?? methodForCountry(place?.countryCode), lang)} to="/prayer-times#calc" />
            <Row icon={Bell} title={t("prayer.adhan")} to="/prayer-times#adhan" />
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
          </Group>

          <Group id="data" title={groupTitle.data} footer={t("settings.dataHint")} section="library">
            <Row icon={Download} title={t("offline.title")} trailing={Object.keys(downloads).length ? formatBytes(total, n) : t("offline.summaryEmpty")} to="/settings/offline" />
            <Row icon={FileDown} title={t("settings.export")} subtitle={t("settings.exportHint")} onClick={exportFile} chevron={false} />
            {canShareFile && <Row icon={Share2} title={t("settings.shareBackup")} subtitle={t("settings.shareBackupHint")} onClick={() => void shareFile()} chevron={false} />}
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
                setIncoming(openBackup(await f.text()));
              } catch {
                toast(t("settings.importFailed"));
              }
              e.target.value = "";
            }}
          />

          <Group id="app" title={groupTitle.app} section="lapis">
            {installed ? <Row icon={Smartphone} title={t("pwa.installed")} /> : <Row icon={Smartphone} title={t("pwa.install")} onClick={startInstall} />}
            <Row
              icon={RefreshCw}
              title={t("settings.checkUpdates")}
              trailing={updateReady ? t("settings.updateAvailable") : t("settings.upToDate")}
              onClick={() => (updateReady && applyUpdate ? applyUpdate() : void navigator.serviceWorker?.getRegistration().then((r) => r?.update()).then(() => toast(t("settings.upToDate"))))}
            />
            <Row icon={Info} title={t("mobile.about")} to="/about" />
            <Row icon={Shield} title={t("footer.privacy")} to="/about#privacy" />
            <Row icon={Mail} title={t("settings.feedback")} onClick={() => (location.href = `mailto:${FEEDBACK}`)} />
            <Row icon={Tag} title={t("settings.version")} trailing={APP_VERSION} chevron={false} />
          </Group>
        </div>
      </div>

      <Sheet variant="center" open={translationsOpen} onOpenChange={setTranslationsOpen} title={t("settings.translations")}>
        <TranslationPicker />
      </Sheet>

      <ConfirmSheet
        open={!!incoming}
        onOpenChange={(o) => !o && setIncoming(null)}
        title={t("settings.import")}
        confirmLabel={t("settings.importYes")}
        onConfirm={() => {
          setIncoming(null);
          if (!restoreBackup(incoming!)) return toast(t("settings.importNoRoom"), { duration: 8000 });
          sessionStorage.setItem(TRANSFER_RESULT, "imported");
          location.reload();
        }}
      >
        {incoming?.at && <p className="mb-2">{t("settings.importFrom", { date: new Intl.DateTimeFormat(dateLang(lang), { day: "numeric", month: "long", year: "numeric", numberingSystem: digits }).format(new Date(incoming.at)) })}</p>}
        {t("settings.importConfirm")}
      </ConfirmSheet>

      <ConfirmSheet
        open={confirmClear}
        onOpenChange={setConfirmClear}
        title={t("settings.clear")}
        confirmLabel={t("settings.clearYes")}
        danger
        onConfirm={async () => {
          await clearAllData();
          location.href = "/";
        }}
      >
        {t("settings.clearConfirm")}
      </ConfirmSheet>
    </section>
  );
}
