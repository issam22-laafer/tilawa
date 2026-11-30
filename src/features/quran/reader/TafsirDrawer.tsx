import { useTranslation } from "react-i18next";
import { Sheet } from "@/components/ui/Sheet";
import { Select } from "@/components/ui/Controls";
import { toast } from "@/components/ui/Toast";
import { defaultTafsir, useSettings, type TafsirId } from "@/features/settings/store";
import { TAFSIRS, useTafsir, type Chapter, type Verse } from "@/lib/api/quran";
import { useNumber } from "@/lib/format";
import { useReaderUi } from "./readerUi";
import { Link } from "react-router-dom";

export default function TafsirDrawer({ chapter, verses }: { chapter: Chapter; verses: Verse[] }) {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const key = useReaderUi((s) => s.tafsirKey);
  const setUi = useReaderUi((s) => s.set);
  const saved = useSettings((s) => s.tafsirId);
  const setSettings = useSettings((s) => s.set);
  const tafsirId: TafsirId = saved ?? defaultTafsir(lang);
  const q = useTafsir(tafsirId, key);
  const ayah = key ? Number(key.split(":")[1]) : 0;
  const verse = verses[ayah - 1];
  const meta = TAFSIRS.find((x) => x.id === tafsirId);
  const rtl = meta?.lang !== "en";
  const name = lang === "ar" ? chapter.name_arabic : chapter.name_simple;

  const go = (a: number) => setUi({ tafsirKey: `${chapter.id}:${a}` });

  return (
    <Sheet
      open={!!key}
      onOpenChange={(o) => !o && setUi({ tafsirKey: null })}
      title={`${t("hero.tafsir")} · ${name} ${n(ayah)}`}
    >
      <Select
        label={t("reader.tafsirSource")}
        value={tafsirId}
        onChange={(v) => setSettings({ tafsirId: v })}
        options={TAFSIRS.map((x) => ({ value: x.id, label: lang === "ar" ? x.ar : x.en }))}
      />

      {verse && (
        <p className="quran-text mt-6 text-[24px] leading-[2]" lang="ar" dir="rtl">
          {verse.text_uthmani} <span className="text-accent">﴿{n(ayah)}﴾</span>
        </p>
      )}

      <div className="mt-6 border-t border-rule pt-6" aria-live="polite" aria-busy={q.isPending}>
        {q.isPending && (
          <div className="space-y-3" aria-hidden="true">
            {[100, 92, 96, 70].map((w, i) => (
              <div key={i} className="skeleton h-4" style={{ width: `${w}%` }} />
            ))}
          </div>
        )}
        {q.isError && !navigator.onLine && (
          <p className="text-muted">
            {t("offline.tafsirMissing")}{" "}
            {tafsirId === 16 ? (
              <Link to="/settings/offline" className="link" onClick={() => setUi({ tafsirKey: null })}>
                {t("offline.downloadForOffline")}
              </Link>
            ) : (
              t("offline.tafsirOnline")
            )}
          </p>
        )}
        {q.isError && navigator.onLine && (
          <p className="text-error">
            {t("common.loadError")}{" "}
            <button type="button" className="link" onClick={() => q.refetch()}>
              {t("common.retry")}
            </button>
          </p>
        )}
        {q.data?.length === 0 && <p className="text-muted">{t("reader.noTafsir")}</p>}
        {q.data && (
          <div
            dir={rtl ? "rtl" : "ltr"}
            lang={rtl ? "ar" : "en"}
            className={rtl ? "font-naskh text-[18px] leading-[1.9]" : "text-[16px] leading-[1.8]"}
          >
            {q.data.map((p, i) => (
              <p key={i} className="mb-4">
                {p}
              </p>
            ))}
          </div>
        )}
      </div>

      <div className="sticky bottom-0 -mx-6 mt-4 flex flex-wrap justify-between gap-4 border-t border-rule bg-bg px-6 py-3 text-[15px] [&_button]:min-h-9">
        <button type="button" className="link disabled:opacity-40" disabled={ayah <= 1} onClick={() => go(ayah - 1)}>
          {t("reader.prevAyah")}
        </button>
        <button
          type="button"
          className="link"
          disabled={!q.data}
          onClick={async () => {
            await navigator.clipboard.writeText(`${(q.data ?? []).join("\n\n")}\n\n[${name}: ${ayah}] — ${meta ? (lang === "ar" ? meta.ar : meta.en) : ""}`);
            toast(t("reader.copied"));
          }}
        >
          {t("reader.copy")}
        </button>
        <button
          type="button"
          className="link disabled:opacity-40"
          disabled={ayah >= chapter.verses_count}
          onClick={() => go(ayah + 1)}
        >
          {t("reader.nextAyah")}
        </button>
      </div>
    </Sheet>
  );
}
