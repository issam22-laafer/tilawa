import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { SearchField } from "@/components/ui/SearchField";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Download, Play, Trash2 } from "lucide-react";
import { ConfirmSheet, Sheet } from "@/components/ui/Sheet";
import { getJson } from "@/lib/api/http";
import { useNumber } from "@/lib/format";
import {
  cancelDownload,
  downloadText,
  formatBytes,
  removeAllDownloads,
  removeDownload,
  storageEstimate,
  progressOf,
  useDownloads,
} from "@/lib/offline";
import { TAFSIRS, downloadTafsir, tafsirItemId } from "@/lib/tafsir";
import { getReciter, playSurah, useDefaultReciterId } from "@/features/player/engine";
import { downloadWhole, fullMushafSize, reciterDownloadable, stopWhole, useWhole } from "@/features/player/downloads";
import { reciterName } from "@/features/player/reciters";
import { usePlayer } from "@/features/player/store";
import { useChapters } from "@/lib/api/quran";
import { BackLink, PageHeader, SectionHeader } from "@/components/ui/Page";
import { ProgressBar, ProgressRing } from "@/components/ui/Display";
import { Switch } from "@/components/ui/Controls";
import { Button } from "@/components/ui/Button";
import { ICON, IconButton } from "@/components/ui/IconButton";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";
import { AUDIO_NOTE } from "@/lib/storage";
import { Note } from "@/components/ui/Display";
import { useOnline } from "@/lib/useOnline";
import { RECITE_BYTES } from "@/config/recite";
import { checkSaved, removeModels, useRecite } from "@/features/recite/store";
import { ADHANS, adhanItemId, adhanName } from "@/features/prayer/adhans";
import { AdhanPicker } from "@/features/prayer/AdhanPicker";

/** After the move from the old site: audio files stay behind (per-origin caches), so say once to download again. */
function AudioMovedNote() {
  const { t } = useTranslation();
  const [show, setShow] = useState(() => !!localStorage.getItem(AUDIO_NOTE));
  if (!show) return null;
  return (
    <div className="mt-6 flex items-center gap-3 border-y border-border py-3 text-[15px] text-text" role="status">
      <Download size={18} strokeWidth={1.5} className="shrink-0 text-accent" aria-hidden="true" />
      <p className="min-w-0 flex-1">{t("offline.reDownloadAudio")}</p>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => {
          localStorage.removeItem(AUDIO_NOTE);
          setShow(false);
        }}
      >
        {t("common.dismiss")}
      </Button>
    </div>
  );
}

/** The whole recitation on its way: how many surahs are here, and the way to stop it. */
export function WholeDownload() {
  const { t } = useTranslation();
  const { n } = useNumber();
  const { name, done, total } = useWhole();
  return (
    <div className="mt-3 flex items-center gap-4 rounded-[var(--r-lg)] bg-surface-2 py-2 ps-4 pe-2">
      <ProgressRing value={(done / Math.max(1, total)) * 100} size={32} stroke={4} label={t("listen.downloading")} />
      <span className="min-w-0 flex-1">
        <span className="block break-words text-[15px] font-medium text-text">{name}</span>
        <span className="block text-[14px] tabular-nums text-text-2" aria-live="polite">
          {t("offline.surahsDone", { n: n(done), total: n(total) })}
        </span>
      </span>
      <Button variant="ghost" onClick={stopWhole}>
        {t("offline.stopAll")}
      </Button>
    </div>
  );
}

/** Plays a downloaded recitation, when the app still knows who its reciter is. */
function playerOf(id: string) {
  const [, reciterId, surah] = id.split(":");
  return getReciter(reciterId).id === reciterId ? () => void playSurah(Number(surah), 1, { reciterId }) : undefined;
}

/** One row: name · size/status · play · download / cancel / retry / delete. */
export function DownloadRow({ id, title, sub, onDownload, onPlay }: { id: string; title: ReactNode; sub?: ReactNode; onDownload: () => void; onPlay?: () => void }) {
  const { t } = useTranslation();
  const { n } = useNumber();
  const online = useOnline();
  const item = useDownloads((s) => s.items[id]);
  const active = useDownloads((s) => s.active[id]);
  const share = progressOf(active);
  const pct = share === null ? null : Math.round(share * 100);

  return (
    <li className="flex min-h-16 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-border px-4 py-2 last:border-b-0">
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 text-[16px] leading-snug text-text">
          {title}
          {item && !active && (
            <span className="text-[13px] text-text-3">
              <span className="text-accent">✓</span> {t("offline.availableOffline")}
            </span>
          )}
        </span>
        {sub && <span className="block text-[14px] text-text-2">{sub}</span>}
        {item && !active && <span className="block text-[13px] text-text-3">{formatBytes(item.size, n)}</span>}
      </span>
      <span className="flex items-center gap-1 text-[14px]">
        {item && !active && onPlay && (
          <IconButton label={t("player.play")} onClick={onPlay}>
            <Play {...ICON} />
          </IconButton>
        )}
        {item && !active && (
          <Button variant="danger" size="sm" onClick={() => void removeDownload(id)}>
            {t("common.remove")}
          </Button>
        )}
        {active?.status === "running" && (
          <>
            <ProgressRing value={pct ?? 0} size={28} stroke={3} label={t("listen.downloading")} />
            <span className="text-[13px] tabular-nums text-accent" aria-live="polite">
              {pct != null ? t("khatma.percent", { n: n(pct) }) : active.received ? formatBytes(active.received, n) : t("offline.starting")}
            </span>
            <Button variant="ghost" size="sm" onClick={() => cancelDownload(id)}>
              {t("common.cancel")}
            </Button>
          </>
        )}
        {active?.status === "error" && (
          <>
            <span className="text-[13px] text-danger">{t("offline.failed")}</span>
            <Button size="sm" variant="secondary" disabled={!online} onClick={active.retry}>
              {t("common.retry")}
            </Button>
          </>
        )}
        {!item && !active && (
          <Button variant="tonal" size="sm" icon={<Download size={16} strokeWidth={1.5} />} disabled={!online} onClick={onDownload} title={online ? undefined : t("offline.needsInternet")}>
            {t("offline.download")}
          </Button>
        )}
      </span>
    </li>
  );
}

const TEXT_PACKS = [
  { edition: "en.sahih", label: "Saheeh International (English)" },
  { edition: "fr.hamidullah", label: "Muhammad Hamidullah (Français)" },
];

function MoreTranslations() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("");
  const q = useQuery({
    queryKey: ["aq-editions"],
    enabled: open,
    queryFn: () =>
      getJson<{ data: { identifier: string; language: string; englishName: string; name: string }[] }>(
        "https://api.alquran.cloud/v1/edition?format=text&type=translation",
      ).then((d) => d.data),
    staleTime: 7 * 24 * 60 * 60 * 1000,
  });
  const list = (q.data ?? []).filter((e) => !TEXT_PACKS.some((p) => p.edition === e.identifier)).filter((e) => !filter || `${e.englishName} ${e.language} ${e.name}`.toLowerCase().includes(filter.toLowerCase()));
  return (
    <>
      <Button variant="ghost" size="sm" className="mt-3" disabled={!navigator.onLine} onClick={() => setOpen(true)}>
        {t("offline.moreTranslations")}
      </Button>
      <Sheet variant="center" open={open} onOpenChange={setOpen} title={t("offline.moreTranslations")}>
        <SearchField data-autofocus label={t("reader.findTranslation")} value={filter} onValueChange={setFilter} />
        {q.isPending && <div className="skeleton mt-4 h-24" />}
        {q.isError && <LoadErrorOrOffline onRetry={() => q.refetch()} />}
        {q.data && list.length === 0 && <p className="mt-6 text-center text-text-2">{t("search.noResults", { q: filter })}</p>}
        <ul className="mt-2">
          {list.map((e) => (
            <DownloadRow key={e.identifier} id={`text:${e.identifier}`} title={e.englishName} sub={e.language} onDownload={() => downloadText(e.identifier, `${e.englishName} (${e.language})`)} />
          ))}
        </ul>
      </Sheet>
    </>
  );
}

/** Every book of tafsir, one by one or all of them. */
function TafsirDownloads() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const online = useOnline();
  const items = useDownloads((s) => s.items);
  const [all, setAll] = useState(false);
  const name = (x: (typeof TAFSIRS)[number]) => (lang === "ar" ? x.ar : x.en);
  const left = TAFSIRS.filter((x) => !items[tafsirItemId(x.id)]);
  // One after the other; cancelling one, or losing the connection, stops there.
  const downloadAllBooks = async () => {
    setAll(true);
    for (const x of left) if (!(await downloadTafsir(x.id, name(x)))) break;
    setAll(false);
  };
  return (
    <>
      <ul className="border-y border-border">
        {TAFSIRS.map((x) => (
          <DownloadRow
            key={x.id}
            id={tafsirItemId(x.id)}
            title={name(x)}
            sub={items[tafsirItemId(x.id)] ? undefined : t("offline.about", { size: formatBytes(x.bytes, n) })}
            onDownload={() => void downloadTafsir(x.id, name(x))}
          />
        ))}
      </ul>
      {left.length > 1 && (
        <Button variant="secondary" className="mt-3" icon={<Download size={18} strokeWidth={1.5} />} disabled={!online || all} onClick={() => void downloadAllBooks()}>
          {t(left.length === TAFSIRS.length ? "offline.allTafsirs" : "offline.restOfTafsirs", { size: formatBytes(left.reduce((sum, x) => sum + x.bytes, 0), n) })}
        </Button>
      )}
      <Note className="mt-3">{t("offline.tafsirsHint")}</Note>
    </>
  );
}

/** What tasmee' by voice downloaded, removable here; it is downloaded from the reader, where it is used. */
function ReciteDownload() {
  const { t } = useTranslation();
  const { n } = useNumber();
  const saved = useRecite((s) => s.saved);
  useEffect(() => void checkSaved(), []);
  if (!saved) return <p className="text-[14px] text-text-2">{t("recite.modelHint")}</p>;
  return (
    <div className="flex min-h-16 items-center justify-between gap-3 border-y border-border px-4 py-2">
      <span>
        <span className="block text-[13px] text-text-3">
          <span className="text-accent">✓</span> {t("offline.availableOffline")}
        </span>
        <span className="block text-[13px] text-text-3">{formatBytes(RECITE_BYTES, n)}</span>
      </span>
      <Button variant="danger" size="sm" onClick={() => void removeModels()}>
        {t("common.remove")}
      </Button>
    </div>
  );
}

/** Downloaded adhans (removable here), and the picker to add more: nothing is downloaded by default. */
function AdhanDownloads() {
  const { t } = useTranslation();
  const { lang } = useNumber();
  const [open, setOpen] = useState(false);
  const items = useDownloads((s) => s.items);
  const active = useDownloads((s) => s.active);
  const ids = ADHANS.filter((a) => !a.bundled && (items[adhanItemId(a.id)] || active[adhanItemId(a.id)]));
  return (
    <>
      {ids.length > 0 && (
        <ul className="border-y border-border">
          {ids.map((a) => (
            <DownloadRow key={a.id} id={adhanItemId(a.id)} title={adhanName(a, lang)} onDownload={() => {}} />
          ))}
        </ul>
      )}
      <p className="mt-3 text-[14px] text-text-2">{t("offline.adhanHint")}</p>
      <Button variant="tonal" className="mt-3" icon={<Download />} onClick={() => setOpen(true)}>
        {t("adhan.chooseSound")}
      </Button>
      <AdhanPicker open={open} onOpenChange={setOpen} />
    </>
  );
}

export default function OfflineDownloads() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const online = useOnline();
  const items = useDownloads((s) => s.items);
  const reciterId = useDefaultReciterId();
  const reciter = getReciter(reciterId);
  const { data: chapters } = useChapters();
  const [est, setEst] = useState<{ usage: number; quota: number } | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [confirmAll, setConfirmAll] = useState<{ size: number | null } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const whole = useWhole();
  const active = useDownloads((s) => s.active);
  const reciteSaved = useRecite((s) => s.saved);

  useEffect(() => {
    void storageEstimate().then(setEst);
    void navigator.storage?.persisted?.().then(setPersisted);
  }, [items]);

  const audioItems = Object.values(items).filter((i) => i.kind === "audio" && i.id.startsWith("audio:"));
  const surahTitle = (s: number) => {
    const c = chapters?.[s - 1];
    return `${reciterName(reciter, lang)} — ${c ? (lang === "ar" ? `سورة ${c.name_arabic}` : c.name_simple) : s}`;
  };
  const downloadable = reciterDownloadable(reciter);

  return (
    <section className="page mx-auto max-w-[var(--w-reading)]">
      <title>{`${t("offline.title")} · ${t("site.name")}`}</title>
      <meta name="robots" content="noindex" />
      <BackLink to="/settings" label={t("nav.settings")} />
      <PageHeader title={t("offline.title")} subtitle={t("offline.intro")} />
      <AudioMovedNote />

      {/* Storage: space used against what the browser allows; ask it to keep downloads. */}
      <div className="card mt-6 p-4 md:p-5">
        <p className="text-[15px] text-text">
          {est
            ? t("offline.usage", {
                used: formatBytes(est.usage, n),
                quota: formatBytes(est.quota, n),
              })
            : "—"}
        </p>
        {est && est.quota > 0 && <ProgressBar value={(est.usage / est.quota) * 100} label={t("offline.storage")} className="mt-3" />}
        {est && est.quota > 0 && est.usage / est.quota > 0.85 && (
          <p className="mt-3 flex items-center gap-2 text-[14px] text-warning" role="status">
            <AlertTriangle size={16} strokeWidth={1.5} aria-hidden="true" />
            {t("offline.almostFull")}
          </p>
        )}
        {"storage" in navigator && "persist" in navigator.storage && (
          <div className="mt-2 border-t border-border">
            <Switch
              checked={!!persisted}
              disabled={!!persisted}
              onChange={async (v) => v && setPersisted(await navigator.storage.persist())}
              label={t("offline.protect")}
              hint={t("offline.protectHint")}
            />
          </div>
        )}
      </div>

      <SectionHeader className="mt-10 md:mt-20" title={t("offline.tafsirs")} />
      <TafsirDownloads />

      <SectionHeader className="mt-10 md:mt-20" title={t("offline.texts")} />
      <ul className="border-y border-border">
        {TEXT_PACKS.map((p) => (
          <DownloadRow key={p.edition} id={`text:${p.edition}`} title={p.label} onDownload={() => downloadText(p.edition, p.label)} />
        ))}
        {Object.values(items)
          .filter((i) => i.kind === "text" && !TAFSIRS.some((x) => tafsirItemId(x.id) === i.id) && !TEXT_PACKS.some((p) => `text:${p.edition}` === i.id))
          .map((i) => (
            <DownloadRow key={i.id} id={i.id} title={i.title} onDownload={() => {}} />
          ))}
      </ul>
      <MoreTranslations />

      <SectionHeader className="mt-10 md:mt-20" title={t("offline.audio")} />
      <div className="card p-4 md:p-5 text-[15px]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>{reciterName(reciter, lang)}</span>
          <Button variant="ghost" size="sm" onClick={() => usePlayer.getState().set({ pickerOpen: true })}>
            {t("player.changeReciter")}
          </Button>
        </div>
        {whole.id ? (
          <WholeDownload />
        ) : downloadable ? (
          <Button
            className="mt-3"
            disabled={!online}
            onClick={async () =>
              setConfirmAll({
                size: await fullMushafSize(reciter).catch(() => null),
              })
            }
          >
            {t("offline.downloadMushaf")}
          </Button>
        ) : (
          <p className="mt-2 text-[14px] text-text-2">{t("offline.notDownloadable")}</p>
        )}
        <Note className="mt-3">{t("offline.perSurahHint")}</Note>
      </div>
      <ul className="mt-3 border-y border-border empty:hidden">
        {Object.entries(active)
          .filter(([id]) => id.startsWith("audio:") && !items[id])
          .map(([id, a]) => (
            <DownloadRow key={id} id={id} title={a.title} onDownload={a.retry} />
          ))}
        {audioItems.map((i) => (
          <DownloadRow key={i.id} id={i.id} title={i.title} onDownload={() => {}} onPlay={playerOf(i.id)} />
        ))}
      </ul>

      <SectionHeader className="mt-10 md:mt-20" title={t("offline.adhan")} />
      <AdhanDownloads />

      <SectionHeader className="mt-10 md:mt-20" title={t("recite.model")} />
      <ReciteDownload />

      <div className="mt-10 border-t border-border pt-6">
        <Button variant="danger" className="h-auto min-h-11 max-w-full !whitespace-normal py-2 text-start" icon={<Trash2 size={18} strokeWidth={1.5} />} onClick={() => setConfirmClear(true)} disabled={!Object.keys(items).length && !reciteSaved}>
          {t("offline.clearDownloads")}
        </Button>
      </div>

      <ConfirmSheet
        open={!!confirmAll}
        onOpenChange={(o) => !o && setConfirmAll(null)}
        title={t("offline.downloadMushaf")}
        confirmLabel={t("listen.download")}
        onConfirm={() => {
          setConfirmAll(null);
          void downloadWhole(reciter, reciterName(reciter, lang), surahTitle);
        }}
      >
        {t("offline.mushafWarning", {
          reciter: reciterName(reciter, lang),
          size: confirmAll?.size ? formatBytes(confirmAll.size, n) : t("offline.sizeUnknown"),
        })}
      </ConfirmSheet>

      <ConfirmSheet
        open={confirmClear}
        onOpenChange={setConfirmClear}
        title={t("offline.clearDownloads")}
        confirmLabel={t("settings.clearYes")}
        danger
        onConfirm={async () => {
          stopWhole();
          await Promise.all([removeAllDownloads(), removeModels()]);
          setConfirmClear(false);
        }}
      >
        {t("offline.clearConfirmSize", {
          size: est ? formatBytes(est.usage, n) : "",
        })}
      </ConfirmSheet>
    </section>
  );
}
