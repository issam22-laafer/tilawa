import { useMemo, useState } from "react";
import { EyeOff } from "lucide-react";
import { useTranslation } from "react-i18next";
import { SearchField } from "@/components/ui/SearchField";
import { afterClose, Sheet } from "@/components/ui/Sheet";
import { Field, Slider, Switch, TextToggle } from "@/components/ui/Controls";
import { QURAN_SIZE, READER_DEFAULTS, useSettings, type DigitPref, type QuranFont, type ReaderMode } from "@/features/settings/store";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { useTranslationResources } from "@/lib/api/quran";
import { normalizeArabic } from "@/lib/arabic-normalize";
import { useNumber } from "@/lib/format";
import { useReaderUi } from "./readerUi";
import { useDownloads } from "@/lib/offline";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { Link } from "react-router-dom";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";
import { TAJWEED_LEGEND } from "./tajweed";
import { RiwayaToggle } from "./RiwayaToggle";

/** One translation, the whole line a touch target. */
function TranslationRow({ on, onChange, name, note }: { on: boolean; onChange: () => void; name: string; note: string }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 border-b border-rule py-1.5 pe-1 text-[15px] leading-snug">
      <input type="checkbox" checked={on} onChange={onChange} className="size-5 shrink-0 accent-[var(--accent)]" />
      <span className={`min-w-0 flex-1 ${on ? "font-medium text-accent" : ""}`}>{name}</span>
      <span className="shrink-0 text-[13px] capitalize text-muted">{note}</span>
    </label>
  );
}

export function TranslationPicker() {
  const { t } = useTranslation();
  const { lang } = useNumber();
  const selected = useSettings((s) => s.translations);
  const set = useSettings((s) => s.set);
  const q = useTranslationResources();
  const [filter, setFilter] = useState("");

  const preferred = lang === "fr" ? "french" : lang === "en" ? "english" : "arabic";
  const list = useMemo(() => {
    const f = normalizeArabic(filter);
    return (q.data ?? [])
      .filter((r) => !f || normalizeArabic(`${r.name} ${r.author_name} ${r.language_name}`).includes(f))
      .sort((a, b) => {
        const rank = (x: string) => (x === preferred ? 0 : x === "english" ? 1 : x === "french" ? 2 : 3);
        return rank(a.language_name) - rank(b.language_name) || a.language_name.localeCompare(b.language_name);
      });
  }, [q.data, filter, preferred]);

  // Select the stable items object, derive the list in a memo (a fresh array from the selector would loop).
  const dlItems = useDownloads((x) => x.items);
  const downloaded = useMemo(() => Object.values(dlItems).filter((i) => i.kind === "text" && i.id !== "text:ar.muyassar"), [dlItems]);
  const toggle = (id: number | string) =>
    set({
      translations: selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id].slice(-2),
      showTranslation: true,
    });

  return (
    <div>
      <SearchField label={t("reader.findTranslation")} value={filter} onValueChange={setFilter} />
      <p className="mt-2 text-[13px] text-muted">{t("reader.translationLimit")}</p>
      <div className="mt-3">
        <p className="text-[13px] text-muted">{t("offline.downloadedTranslations")}</p>
        {downloaded.length === 0 ? (
          <p className="text-[13px] text-muted">
            <Link to="/settings/offline" className="link">
              {t("offline.downloadForOffline")}
            </Link>
          </p>
        ) : (
          <ul>
            {downloaded.map((d) => {
              const id = `aq:${d.id.replace(/^text:/, "")}`;
              const on = selected.includes(id);
              return (
                <li key={d.id}>
                  <TranslationRow on={on} onChange={() => toggle(id)} name={d.title} note={t("offline.ready")} />
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <p className="mt-3 text-[13px] text-muted">{t("offline.onlineTranslations")}</p>
      {q.isPending && <div className="skeleton mt-4 h-24" />}
      {q.isError && (
        <LoadErrorOrOffline onRetry={() => q.refetch()} />
      )}
      <ul className="mt-2 max-h-72 overflow-y-auto">
        {list.map((r) => {
          const on = selected.includes(r.id);
          return (
            <li key={r.id}>
              <TranslationRow on={on} onChange={() => toggle(r.id)} name={r.name} note={r.language_name} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** The translations by themselves, opened from an ayah. */
export function TranslationsSheet() {
  const { t } = useTranslation();
  const open = useReaderUi((u) => u.translationsOpen);
  return (
    <Sheet variant="center" open={open} onOpenChange={(o) => useReaderUi.getState().set({ translationsOpen: o })} title={t("settings.translations")}>
      <TranslationPicker />
    </Sheet>
  );
}

/** How the text shows: over a surah, or (with `onAyahs`, the way to its ayahs) over the mushaf, whose text fits its page. */
export function ReaderSettings({ onAyahs }: { onAyahs?: (mode: ReaderMode) => void }) {
  const { t } = useTranslation();
  const { n } = useNumber();
  const open = useReaderUi((s) => s.settingsOpen);
  const setUi = useReaderUi((s) => s.set);
  const s = useSettings();
  // Word meanings, tajweed colours and the choice of font exist for the Hafs text.
  const hafs = s.riwaya === "hafs";
  const book = !!onAyahs;
  const facing = useMediaQuery("(min-width: 768px)");
  const pick = (v: ReaderMode) => {
    if (!book) return s.set({ readerMode: v });
    if (v === "book") return;
    // Once this sheet has given its place in the history back.
    setUi({ settingsOpen: false });
    afterClose(() => onAyahs?.(v));
  };
  const size = (by: 1 | -1) => s.set({ quranSize: Math.min(QURAN_SIZE.max, Math.max(QURAN_SIZE.min, s.quranSize + by * QURAN_SIZE.step)) });

  return (
    <Sheet open={open} onOpenChange={(o) => setUi({ settingsOpen: o })} title={t("reader.settings")}>
      {/* What is changed most often comes first: the size, then the layout, then the text itself. */}
      {!book && (
      <Field label={`${t("settings.quranSize")} (${n(s.quranSize)})`}>
        <div className="flex items-center gap-2">
          <IconButton label={t("common.decrease")} disabled={s.quranSize <= QURAN_SIZE.min} onClick={() => size(-1)} className="bg-surface-2">
            <span className="font-display text-[15px] leading-none" aria-hidden="true">{t("reader.sizeLetter")}</span>
          </IconButton>
          <div className="min-w-0 flex-1">
            <Slider label={t("settings.quranSize")} value={s.quranSize} {...QURAN_SIZE} onChange={(v) => s.set({ quranSize: v })} dir={document.documentElement.dir as "rtl" | "ltr"} />
          </div>
          <IconButton label={t("common.increase")} disabled={s.quranSize >= QURAN_SIZE.max} onClick={() => size(1)} className="bg-surface-2">
            <span className="font-display text-[25px] leading-none" aria-hidden="true">{t("reader.sizeLetter")}</span>
          </IconButton>
        </div>
      </Field>
      )}
      <Field label={t("reader.mode")}>
        <TextToggle<ReaderMode>
          label={t("reader.mode")}
          value={book ? "book" : s.readerMode}
          onChange={pick}
          options={[
            { value: "ayah", label: t("reader.ayahMode") },
            { value: "mushaf", label: t("reader.mushafMode") },
            { value: "book", label: t("mushaf.title") },
          ]}
        />
        {book && <p className="mt-2 text-[13px] text-muted">{t("mushaf.sizeNote")}</p>}
      </Field>
      {book && facing && (
        <Field label={t("mushaf.pages")}>
          <TextToggle<1 | 2>
            label={t("mushaf.pages")}
            value={s.bookPages}
            onChange={(v) => s.set({ bookPages: v })}
            options={[
              { value: 2, label: t("mushaf.twoPages") },
              { value: 1, label: t("mushaf.onePage") },
            ]}
          />
        </Field>
      )}
      {!book && (
      <Field label={t("settings.lineSpacing")}>
        <TextToggle<"compact" | "normal" | "relaxed">
          label={t("settings.lineSpacing")}
          value={s.lineSpacing ?? "normal"}
          onChange={(v) => s.set({ lineSpacing: v })}
          options={(["compact", "normal", "relaxed"] as const).map((v) => ({ value: v, label: t(`settings.spacing_${v}`) }))}
        />
      </Field>
      )}
      <Field label={t("reader.riwaya")}>
        <RiwayaToggle />
        {!hafs && <p className="mt-2 text-[13px] text-muted">{t(book ? "mushaf.warshNote" : "reader.riwayaHint")}</p>}
      </Field>
      {hafs && !book && (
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
      )}
      {!book && (
      <div className="border-b border-rule">
        <Switch checked={s.showTranslation} onChange={(v) => s.set({ showTranslation: v })} label={t("reader.showTranslation")} />
        {s.showTranslation && (
          <div className="pb-4">
            <TranslationPicker />
          </div>
        )}
      </div>
      )}
      {hafs && !book && (
        <div className="border-b border-rule">
          <Switch
            checked={s.wordByWord}
            onChange={(v) => s.set({ wordByWord: v })}
            label={t("reader.wordByWord")}
            hint={t("reader.wordByWordHint")}
          />
        </div>
      )}
      {hafs && (
        <div className="border-b border-rule">
          <Switch checked={s.tajweed} onChange={(v) => s.set({ tajweed: v })} label={t("reader.tajweed")} hint={t("reader.tajweedHint")} />
          {s.tajweed && (
            <ul className="flex flex-wrap gap-x-4 gap-y-1.5 pb-4 text-[13px]" aria-label={t("reader.tajweedLegend")}>
              {TAJWEED_LEGEND.map((l) => (
                <li key={l.cls} className="flex items-center gap-1.5 text-text-2">
                  <span className={`tj-${l.cls} font-quran text-[20px] leading-none`} aria-hidden="true">
                    ●
                  </span>
                  {t(`reader.tj_${l.key}`)}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {hafs && (
        <div className="border-b border-rule">
          <Switch checked={s.wordTap} onChange={(v) => s.set({ wordTap: v })} label={t("reader.wordTap")} hint={t("reader.wordTapHint")} />
        </div>
      )}
      {/* Memorization has its own panel (hide styles, tasmee', repeat, self-check); this row opens it. */}
      <div className="border-b border-rule py-3">
        <Button
          variant="ghost"
          icon={<EyeOff size={18} strokeWidth={1.6} />}
          onClick={() => useReaderUi.getState().set({ settingsOpen: false, memoOpen: true })}
        >
          {t("memo.title")}
        </Button>
      </div>
      <div className="border-b border-rule">
        <Switch checked={s.autoFollow} onChange={(v) => s.set({ autoFollow: v })} label={t(book ? "mushaf.follow" : "reader.autoFollow")} />
      </div>
      <Field label={t("settings.digits")}>
        <TextToggle<DigitPref>
          label={t("settings.digits")}
          value={s.digits}
          onChange={s.setDigits}
          options={[
            { value: "auto", label: t("settings.digitsAuto") },
            { value: "arab", label: t("settings.digitsEastern") },
            { value: "latn", label: t("settings.digitsWestern") },
          ]}
        />
      </Field>
      {!book && (
      <Field label={t("reader.autoScroll")}>
        <TextToggle<number>
          label={t("reader.autoScroll")}
          value={s.autoScrollSpeed}
          onChange={(v) => s.set({ autoScrollSpeed: v })}
          options={[
            { value: 0, label: t("reader.off") },
            { value: 15, label: t("reader.slow") },
            { value: 30, label: t("reader.medium") },
            { value: 60, label: t("reader.fast") },
          ]}
        />
      </Field>
      )}
      <Button variant="ghost" size="sm" className="mt-6" onClick={() => s.set(READER_DEFAULTS)}>
        {t("reader.resetDefaults")}
      </Button>
    </Sheet>
  );
}
