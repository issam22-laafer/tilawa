import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Copy, Download, Link2 } from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Controls";
import { toast } from "@/components/ui/Toast";
import { BackArrow, Fwd } from "@/components/ui/Fwd";
import { defaultTafsir, useSettings, type TafsirId } from "@/features/settings/store";
import { useTafsir, type Chapter, type Verse } from "@/lib/api/quran";
import { cancelDownload, formatBytes, useDownloads } from "@/lib/offline";
import { TAFSIRS, downloadTafsir, tafsirItemId } from "@/lib/tafsir";
import { useOnline } from "@/lib/useOnline";
import { ProgressRing } from "@/components/ui/Display";
import { useNumber, ayahNumber } from "@/lib/format";
import { WARSH_FONT, warshGroup, type WarshAyah } from "@/lib/warsh";
import { useReaderUi } from "./readerUi";

/** Keeps the chosen book on the device, to read it without internet. */
function KeepTafsir({ id, name }: { id: TafsirId; name: string }) {
  const { t } = useTranslation();
  const { n } = useNumber();
  const online = useOnline();
  const item = useDownloads((s) => s.items[tafsirItemId(id)]);
  const active = useDownloads((s) => s.active[tafsirItemId(id)]);
  const book = TAFSIRS.find((x) => x.id === id);
  if (!active && (item || !online)) return null;
  const pct = active?.total ? Math.min(99, Math.round((active.received / active.total) * 100)) : null;
  return (
    <div className="mt-1 flex min-h-11 flex-wrap items-center gap-x-3 text-[14px] text-text-2">
      {active?.status === "running" ? (
        <>
          <ProgressRing value={pct ?? 0} size={24} stroke={3} label={t("listen.downloading")} />
          <span className="flex-1 tabular-nums">
            {t("listen.downloading")} {pct != null && t("khatma.percent", { n: n(pct) })}
          </span>
          <Button size="sm" variant="ghost" onClick={() => cancelDownload(tafsirItemId(id))}>
            {t("common.cancel")}
          </Button>
        </>
      ) : active ? (
        <>
          <span className="flex-1 text-error">{t("offline.failed")}</span>
          <Button size="sm" variant="ghost" disabled={!online} onClick={active.retry}>
            {t("common.retry")}
          </Button>
        </>
      ) : (
        <Button size="sm" variant="ghost" className="-ms-3" icon={<Download size={16} strokeWidth={1.5} />} onClick={() => void downloadTafsir(id, name)}>
          {t("offline.keepTafsir", { size: formatBytes(book?.bytes ?? 0, n) })}
        </Button>
      )}
    </div>
  );
}

/**
 * Tafsir drawer, driven by the URL (/surah/:n/:ayah?tafsir=…): Back closes it, links reopen it.
 * ≥1280px it is a non-blocking split view; below, a drawer; on phones a bottom sheet.
 */
export default function TafsirDrawer({ chapter, verses, warsh, pushed, split, linkTo = (a, open) => `/surah/${chapter.id}/${a}${open ? "?tafsir=1" : ""}` }: { chapter: Chapter; verses: Verse[]; /** The surah in Warsh, when that is what is read. */ warsh?: WarshAyah[]; pushed: boolean; split: boolean; /** The address of an ayah, with or without its tafsir: the page of the mushaf has its own. */ linkTo?: (ayah: number, open: boolean) => string }) {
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
  const downloads = useDownloads((s) => s.items);
  const online = useOnline();
  const bookName = (x: (typeof TAFSIRS)[number]) => (lang === "ar" ? x.ar : x.en);
  const kept = TAFSIRS.filter((x) => downloads[tafsirItemId(x.id)]);
  // Its download just finished: read it from there.
  const here = kept.some((x) => x.id === tafsirId);
  const { isError, refetch } = q;
  useEffect(() => {
    if (here && isError) void refetch();
  }, [here, isError, refetch]);
  const rtl = meta?.lang !== "en";
  const name = lang === "ar" ? chapter.name_arabic : chapter.name_simple;
  const dir = document.documentElement.dir;

  const close = () => {
    if (pushed) navigate(-1);
    else navigate(linkTo(ayah, false), { replace: true, state: { keepScroll: true } });
  };
  const go = (a: number) => {
    if (a < 1 || a > chapter.verses_count) return;
    navigate(linkTo(a, true), { replace: true, state: { tafsirPushed: pushed, keepScroll: true } });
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
          options={TAFSIRS.map((x) => ({ value: x.id, label: kept.includes(x) ? `${bookName(x)} (${t("offline.downloadedBadge")})` : bookName(x) }))}
        />
      </label>
      {meta && <KeepTafsir id={tafsirId} name={bookName(meta)} />}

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
        {q.isError && !online && (
          <div className="text-muted">
            <p>{t("offline.tafsirMissing")}</p>
            {kept.length > 0 ? (
              <>
                <p className="mt-3">{t("offline.readFrom")}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {kept.map((x) => (
                    <Button key={x.id} size="sm" onClick={() => setSettings({ tafsirId: x.id })}>
                      {bookName(x)}
                    </Button>
                  ))}
                </div>
              </>
            ) : (
              <p className="mt-1">{t("offline.tafsirOnline")}</p>
            )}
          </div>
        )}
        {q.isError && online && (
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
