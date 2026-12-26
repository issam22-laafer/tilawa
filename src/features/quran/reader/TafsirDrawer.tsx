import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Copy, Link2 } from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Controls";
import { toast } from "@/components/ui/Toast";
import { BackArrow, Fwd } from "@/components/ui/Fwd";
import { defaultTafsir, useSettings, type TafsirId } from "@/features/settings/store";
import { TAFSIRS, useTafsir, type Chapter, type Verse } from "@/lib/api/quran";
import { useNumber, ayahNumber } from "@/lib/format";
import { WARSH_FONT, warshGroup, type WarshAyah } from "@/lib/warsh";
import { useReaderUi } from "./readerUi";

/**
 * Tafsir drawer, driven by the URL (/surah/:n/:ayah?tafsir=…): Back closes it, links reopen it.
 * ≥1280px it is a non-blocking split view; below, a drawer; on phones a bottom sheet.
 */
export default function TafsirDrawer({ chapter, verses, warsh, pushed, split }: { chapter: Chapter; verses: Verse[]; /** The surah in Warsh, when that is what is read. */ warsh?: WarshAyah[]; pushed: boolean; split: boolean }) {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const navigate = useNavigate();
  const key = useReaderUi((s) => s.tafsirKey);
  const saved = useSettings((s) => s.tafsirId);
  const setSettings = useSettings((s) => s.set);
  const tafsirId: TafsirId = saved ?? defaultTafsir(lang);
  const ayah = key ? Number(key.split(":")[1]) : 0;
  // Reading Warsh: its text and numbers, with the tafsir of all of the ayah (the books go by the Hafs numbers).
  const group = warsh && ayah ? warshGroup(warsh, ayah) : null;
  const [from, to] = group ? [group.from, group.to] : [ayah, ayah];
  const q = useTafsir(tafsirId, key ? Array.from({ length: to - from + 1 }, (_, i) => `${chapter.id}:${from + i}`) : []);
  const range = (a: number, b: number) => (a === b ? n(a) : `${n(a)}–${n(b)}`);
  const number = group ? range(group.list[0].ayah, group.list[group.list.length - 1].ayah) : n(ayah);
  const hafsNumber = range(from, to);
  const verse = verses[ayah - 1];
  const meta = TAFSIRS.find((x) => x.id === tafsirId);
  const rtl = meta?.lang !== "en";
  const name = lang === "ar" ? chapter.name_arabic : chapter.name_simple;
  const dir = document.documentElement.dir;

  const close = () => {
    if (pushed) navigate(-1);
    else navigate(`/surah/${chapter.id}/${ayah}`, { replace: true, state: { keepScroll: true } });
  };
  const go = (a: number) => {
    if (a < 1 || a > chapter.verses_count) return;
    navigate(`/surah/${chapter.id}/${a}?tafsir=1`, { replace: true, state: { tafsirPushed: pushed, keepScroll: true } });
  };

  // ←/→ move between ayahs inside the drawer (RTL: → previous, ← next).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "SELECT") return;
      const prevKey = dir === "rtl" ? "ArrowRight" : "ArrowLeft";
      const nextKey = dir === "rtl" ? "ArrowLeft" : "ArrowRight";
      if (e.key === prevKey) go(from - 1);
      else if (e.key === nextKey) go(to + 1);
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  });

  const copy = async () => {
    await navigator.clipboard.writeText(`${(q.data ?? []).join("\n\n")}\n\n[${name}: ${number}] — ${meta ? (lang === "ar" ? meta.ar : meta.en) : ""}`);
    toast(t("reader.copied"));
  };
  const share = async () => {
    const url = `${location.origin}/surah/${chapter.id}/${ayah}?tafsir=${typeof tafsirId === "number" ? tafsirId : 1}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: `${t("hero.tafsir")} · ${name} ${number}`, url });
      } catch {
        /* cancelled */
      }
    } else {
      await navigator.clipboard.writeText(url);
      toast(t("hero.copied"));
    }
  };

  return (
    <Sheet
      open={!!key}
      modal={!split}
      onOpenChange={(o) => !o && close()}
      backCloses={false}
      title={`${t("hero.tafsir")} · ${name} ${number}`}
      footer={
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <Button size="sm" className="justify-self-start" aria-label={t("reader.prevAyah")} disabled={from <= 1 || group?.list[0].ayah === 1} onClick={() => go(from - 1)}>
            <BackArrow />
            <span className="max-[400px]:hidden">{t("reader.prevShort")}</span>
          </Button>
          <div className="flex gap-1">
            <Button size="sm" variant="ghost" icon={<Copy size={16} strokeWidth={1.6} />} disabled={!q.data} onClick={() => void copy()} aria-label={t("reader.copy")}>
              {/* Labels only in the wide bottom sheet (640–767px); phones and the 440px side panel get icons. */}
              <span className="max-sm:sr-only md:sr-only">{t("reader.copy")}</span>
            </Button>
            <Button size="sm" variant="ghost" icon={<Link2 size={16} strokeWidth={1.6} />} onClick={() => void share()} aria-label={t("reader.share")}>
              <span className="max-sm:sr-only md:sr-only">{t("reader.share")}</span>
            </Button>
          </div>
          <Button size="sm" className="justify-self-end" aria-label={t("reader.nextAyah")} disabled={to >= chapter.verses_count} onClick={() => go(to + 1)}>
            <span className="max-[400px]:hidden">{t("reader.nextShort")}</span>
            <Fwd />
          </Button>
        </div>
      }
    >
      <label className="block">
        <span className="mb-1.5 block text-[13px] text-muted">{t("reader.tafsirSourceLabel")}</span>
        <Select
          label={t("reader.tafsirSourceLabel")}
          value={tafsirId}
          onChange={(v) => setSettings({ tafsirId: v })}
          options={TAFSIRS.map((x) => ({ value: x.id, label: lang === "ar" ? x.ar : x.en }))}
        />
      </label>

      {group && (
        <>
          <p className="quran-text mt-5 text-[24px] leading-[2]" style={{ fontFamily: WARSH_FONT }} lang="ar" dir="rtl">
            {group.list.map((v) => (
              <span key={v.ayah}>
                {v.text} <span className="text-accent">{ayahNumber(v.ayah)}</span>{" "}
              </span>
            ))}
          </p>
          {hafsNumber !== number && <p className="mt-2 text-[13px] text-text-2">{t("reader.hafsNumber", { n: hafsNumber })}</p>}
        </>
      )}
      {!group && verse && (
        <p className="quran-text mt-5 text-[24px] leading-[2]" lang="ar" dir="rtl">
          {verse.text_uthmani} <span className="text-accent">﴿{ayahNumber(ayah)}﴾</span>
        </p>
      )}

      <div className="mt-5 border-t border-rule pt-5" aria-live="polite" aria-busy={q.isPending}>
        {q.isPending && (
          <div className="space-y-3" aria-hidden="true">
            {[100, 92, 96, 70, 88].map((w, i) => (
              <div key={i} className="skeleton h-4" style={{ width: `${w}%` }} />
            ))}
          </div>
        )}
        {q.isError && !navigator.onLine && (
          <p className="text-muted">
            {t("offline.tafsirMissing")}{" "}
            {tafsirId === 16 ? (
              <Link to="/settings/offline" className="link">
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
            <Button size="sm" className="ms-2" onClick={() => q.refetch()}>
              {t("common.retry")}
            </Button>
          </p>
        )}
        {q.data?.length === 0 && <p className="text-muted">{t("reader.noTafsir")}</p>}
        {q.data && (
          <div dir={rtl ? "rtl" : "ltr"} lang={rtl ? "ar" : "en"} className={rtl ? "font-naskh text-[18px] leading-[1.9]" : "text-[16px] leading-[1.8]"}>
            {q.data.map((p, i) => (
              <p key={i} className="mb-4">
                {p}
              </p>
            ))}
          </div>
        )}
      </div>
    </Sheet>
  );
}
