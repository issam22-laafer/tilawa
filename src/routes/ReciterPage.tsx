import { useState } from "react";
import * as Menu from "@/components/ui/dropdown";
import { Avatar, ProgressRing } from "@/components/ui/Display";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Controls";
import { FilterBar } from "@/components/ui/Filters";
import { ROWS_GRID } from "@/features/quran/IndexRows";
import { MENU, MENU_ITEM_DANGER } from "@/components/ui/menuStyle";
import { normalizeArabic } from "@/lib/arabic-normalize";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";
import { BookOpenText, CircleCheck, Download, Heart, ListPlus, Pause, Play, RotateCw, Share2, Trash2 } from "lucide-react";
import NotFound from "./NotFound";
import { IconButton } from "@/components/ui/IconButton";
import { toast } from "@/components/ui/Toast";
import { RowsSkeleton } from "@/features/quran/IndexRows";
import { useLibrary } from "@/features/library/store";
import { usePlayer } from "@/features/player/store";
import { enqueue, playSurah, toggle, useDefaultReciterId } from "@/features/player/engine";
import { surahFileUrl, type SurahReciter } from "@/features/player/reciters";
import { useReadWith } from "@/features/player/useReadWith";
import { preferredMoshaf } from "@/features/player/choose";
import { useMp3Reciters } from "@/lib/api/mp3quran";
import { useChapters } from "@/lib/api/quran";
import { cancelDownload, formatBytes, remoteSize, removeDownload, useDownloads, progressOf } from "@/lib/offline";
import { audioItemId, downloadSurah, downloadWhole, useWhole } from "@/features/player/downloads";
import { useNumber } from "@/lib/format";
import { BackLink } from "@/components/ui/Page";
import { WholeDownload } from "./OfflineDownloads";
import { ConfirmSheet } from "@/components/ui/Sheet";
import { AppBarActions } from "@/components/mobile/AppBarActions";
import { useIsMobile } from "@/lib/useIsMobile";

/** Make sure the player can resolve this mp3quran reciter by id. */
function ensure(r: SurahReciter) {
  const p = usePlayer.getState();
  if (!p.extraReciters[r.id]) p.set({ extraReciters: { ...p.extraReciters, [r.id]: r } });
}

export default function ReciterPage() {
  const { id } = useParams();
  const { t } = useTranslation();
  const { n, lang, sep } = useNumber();
  const reciters = useMp3Reciters(lang);
  const { data: chapters } = useChapters();
  // The recording picked from the menu; otherwise the one in use, a favourite, or the best (choose.ts).
  const [chosen, setChosen] = useState<string | null>(null);
  const [q, setQ] = useState("");
  /** The size of the whole recording, while asking before downloading it all. */
  const [askAll, setAskAll] = useState<string | null>(null);
  const mobile = useIsMobile();
  const whole = useWhole((s) => s.id);
  const downloads = useDownloads((s) => s.items);
  const active = useDownloads((s) => s.active);
  const favs = useLibrary((s) => s.favoriteReciters);
  const toggleFav = useLibrary((s) => s.toggleFavoriteReciter);
  const playingId = usePlayer((s) => s.playingId);
  const defaultId = useDefaultReciterId();
  const readWith = useReadWith();
  const playing = usePlayer((s) => (s.status !== "idle" ? `${s.playingId}|${s.surah}|${s.status}` : ""));

  if (reciters.isPending)
    return (
      <section className="page mx-auto max-w-[var(--w-grid)]">
        <div className="skeleton h-9 w-64" />
        <RowsSkeleton count={10} />
      </section>
    );
  if (reciters.isError)
    return (
      <div className="page">
        <LoadErrorOrOffline onRetry={() => reciters.refetch()} offlineKey="offline.listenNotSaved" />
      </div>
    );
  const rec = reciters.data.find((r) => String(r.id) === id);
  if (!rec) return <NotFound />;
  const picked = rec.moshaf.findIndex((x) => x.id === chosen);
  const moshafIdx = picked >= 0 ? picked : preferredMoshaf(rec.moshaf, [playingId, defaultId, ...favs]);
  const m = rec.moshaf[moshafIdx];
  const name = lang === "ar" ? rec.name_ar : rec.name_en;
  const fav = favs.includes(m.id);

  async function download(surah: number, title: string) {
    ensure(m);
    // Starts at once, with its size and a way out: the browser's question box looks foreign in the installed app.
    const size = await remoteSize(surahFileUrl(m, surah));
    toast(`${t("listen.downloading")} · ${title}${size ? ` (${formatBytes(size, n)})` : ""}`, { action: { label: t("common.cancel"), run: () => cancelDownload(audioItemId(m.id, surah)) } });
    const ok = await downloadSurah(m, surah, `${name} — ${title}`);
    if (ok) toast(t("listen.downloaded"));
    else if (useDownloads.getState().active[audioItemId(m.id, surah)]?.status === "error") toast(t("listen.downloadFailed"));
  }
  const titleOf = (s: number) => {
    const ch = chapters?.[s - 1];
    return ch ? (lang === "ar" ? `سورة ${ch.name_arabic}` : ch.name_simple) : String(s);
  };
  async function downloadEverything() {
    const one = await remoteSize(surahFileUrl(m, m.surahs[0] ?? 1));
    const estimate = one ? formatBytes(one * m.surahs.length, n) : "?";
    setAskAll(estimate);
  }
  async function startAll() {
    setAskAll(null);
    ensure(m);
    toast(t("offline.downloadStarted"));
    await downloadWhole(m, name, (s) => `${name} — ${titleOf(s)}`);
  }
  async function share() {
    const url = location.href;
    if (navigator.share) await navigator.share({ title: name, url }).catch(() => {});
    else {
      await navigator.clipboard.writeText(url);
      toast(t("common.copied"));
    }
  }
  const favourite = () => {
    ensure(m);
    toggleFav(m.id);
  };
  const otherName = lang === "ar" ? rec.name_en : rec.name_ar;
  const nq = normalizeArabic(q).toLowerCase();
  const surahs = m.surahs.filter((s) => {
    if (!nq) return true;
    const ch = chapters?.[s - 1];
    return String(s) === nq.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))) || (!!ch && (normalizeArabic(ch.name_arabic).includes(nq) || ch.name_simple.toLowerCase().includes(nq)));
  });

  return (
    <section className="page mx-auto max-w-[var(--w-grid)]">
      <title>{`${name} · ${t("listen.titleTail")} · ${t("site.name")}`}</title>
      <meta name="description" content={t("listen.reciterMetaDescription", { name, rewaya: lang === "ar" ? m.rewaya_ar : m.rewaya_en })} />
      <BackLink to="/listen" label={t("nav.listen")} />
      <header className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <Avatar name={name} size={mobile ? 56 : 72} />
        <div className="min-w-0 flex-1 md:basis-80">
          <h1 className="page-title">{name}</h1>
          {otherName !== name && (
            <p className="w-fit text-[15px] text-text-2" lang={lang === "ar" ? "en" : "ar"} dir="auto">
              {otherName}
            </p>
          )}
          <p className="mt-1 text-[14px] text-text-3">
            {[lang === "ar" ? m.rewaya_ar : m.rewaya_en, t(`listen.style_${m.style}`), t("listen.surahCount", { count: m.surahs.length, n: n(m.surahs.length) })].filter(Boolean).join(sep)}
          </p>
        </div>
        {/* Actions sit opposite the title, like every page header. */}
        <div className="flex flex-wrap items-center gap-2 max-md:grid max-md:w-full max-md:grid-cols-2">
          <Button
            variant="primary"
            className="max-md:col-span-2"
            icon={<Play size={18} strokeWidth={1.5} />}
            onClick={() => {
              ensure(m);
              // Every surah of this recording in order, whatever the auto-continue setting; the queue is left alone.
              void playSurah(m.surahs[0] ?? 1, 1, { reciterId: m.id, continuous: true });
            }}
          >
            {t("listen.playAll")}
          </Button>
          <Button variant="secondary" icon={<Download size={18} strokeWidth={1.5} />} onClick={() => void downloadEverything()}>
            {t("listen.downloadAll")}
          </Button>
          {/* Playing here never changes the reader's reciter; this does, on purpose (same as "Follows the ayah"). */}
          <Button
            variant={defaultId === m.id ? "tonal" : "secondary"}
            disabled={defaultId === m.id}
            icon={defaultId === m.id ? <CircleCheck size={18} strokeWidth={1.5} /> : <BookOpenText size={18} strokeWidth={1.5} />}
            onClick={() => {
              readWith(m, name);
            }}
          >
            {defaultId === m.id ? t("listen.inUse") : t("listen.useForReading")}
          </Button>
          {!mobile && (
            <>
              <Button variant="secondary" aria-pressed={fav} icon={<Heart size={18} strokeWidth={1.5} fill={fav ? "currentColor" : "none"} />} onClick={favourite}>
                {t("player.favorite")}
              </Button>
              <IconButton label={t("reader.share")} onClick={() => void share()}>
                <Share2 size={20} strokeWidth={1.5} />
              </IconButton>
            </>
          )}
        </div>
        {whole && <div className="w-full"><WholeDownload /></div>}
      </header>
      <AppBarActions>
        <IconButton label={fav ? t("player.unfavorite") : t("player.favorite")} aria-pressed={fav} onClick={favourite}>
          <Heart size={22} strokeWidth={1.75} fill={fav ? "currentColor" : "none"} />
        </IconButton>
        <IconButton label={t("reader.share")} onClick={() => void share()}>
          <Share2 size={20} strokeWidth={1.75} />
        </IconButton>
      </AppBarActions>
      <ConfirmSheet open={askAll != null} onOpenChange={(o) => !o && setAskAll(null)} title={t("listen.downloadAll")} confirmLabel={t("offline.download")} onConfirm={() => void startAll()}>
        {t("listen.confirmDownloadAll", { n: n(m.surahs.length), size: askAll ?? "" })}
      </ConfirmSheet>
      <FilterBar
        search={{ value: q, onChange: setQ, label: t("listen.findSurah") }}
        view={
          rec.moshaf.length > 1 && (
            <div className="max-w-[560px]">
              <Select<number> label={t("listen.moshaf")} value={moshafIdx} onChange={(i) => setChosen(rec.moshaf[i].id)} options={rec.moshaf.map((x, i) => ({ value: i, label: x.moshafName }))} />
            </div>
          )
        }
        summary={q ? { text: t("listen.surahCount", { count: surahs.length, n: n(surahs.length) }), onReset: () => setQ("") } : null}
      />

      {/* Three buttons per row: two columns until there is room for the surah's name in three. */}
      <ul className={`mt-4 ${ROWS_GRID} lg:max-xl:!grid-cols-2`}>
        {surahs.map((s) => {
          const ch = chapters?.[s - 1];
          const isCurrent = playing.startsWith(`${m.id}|${s}|`);
          const isPlaying = isCurrent && playing.endsWith("|playing");
          const itemId = audioItemId(m.id, s);
          const dl = downloads[itemId];
          const act = active[itemId];
          const pr = act?.status === "running" ? (progressOf(act) ?? 0) : null;
          const failed = act?.status === "error";
          return (
            <li key={s} className={`@container list-row !gap-2 !pe-2 ${isCurrent ? "!bg-accent-tint" : ""}`}>
              {/* The row itself plays the surah; queue and download stay separate icon buttons. */}
              <button
                type="button"
                className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-start hover:text-accent"
                onClick={() => {
                  if (isCurrent) return toggle();
                  ensure(m);
                  void playSurah(s, 1, { reciterId: m.id });
                }}
                aria-label={`${isPlaying ? t("player.pause") : t("player.play")}: ${ch ? (lang === "ar" ? ch.name_arabic : ch.name_simple) : s}`}
              >
                <span className="list-num">{isPlaying ? <Equalizer /> : n(s)}</span>
                <span className="min-w-0 flex-1">
                  <span className="list-title block break-words">{ch ? (lang === "ar" ? ch.name_arabic : ch.name_simple) : s}</span>
                  {failed && <span className="block font-ui text-[13px] text-danger">{t("listen.failedRetry")}</span>}
                  {dl && !failed && <span className="block font-ui text-[13px] font-normal text-text-3">✓ {t("offline.availableOffline")}</span>}
                </span>
              </button>
              {lang !== "ar" && ch && (
                <span className="shrink-0 font-surah text-[20px] leading-none text-text-2 @max-[330px]:hidden" lang="ar" dir="rtl">
                  {ch.name_arabic}
                </span>
              )}
              {pr != null ? (
                <span className="inline-flex h-11 w-11 items-center justify-center" title={t("listen.downloading")}>
                  <ProgressRing value={pr * 100} size={28} stroke={3} label={t("listen.downloading")} />
                </span>
              ) : dl ? (
                <Menu.Root>
                  <Menu.Trigger asChild>
                    <IconButton label={t("listen.downloadedState")} className="!text-success">
                      <CircleCheck size={20} strokeWidth={1.5} />
                    </IconButton>
                  </Menu.Trigger>
                  <Menu.Portal>
                    <Menu.Content align="end" sideOffset={4} className={MENU}>
                      <Menu.Item className={MENU_ITEM_DANGER} onSelect={() => void removeDownload(itemId)}>
                        <Trash2 size={20} strokeWidth={1.5} aria-hidden="true" />
                        {t("listen.removeDownload", { size: formatBytes(dl.size, n) })}
                      </Menu.Item>
                    </Menu.Content>
                  </Menu.Portal>
                </Menu.Root>
              ) : (
                <IconButton label={failed ? t("common.retry") : t("listen.download")} onClick={() => void download(s, titleOf(s))}>
                  {failed ? <RotateCw size={20} strokeWidth={1.5} /> : <Download size={20} strokeWidth={1.5} />}
                </IconButton>
              )}
              <IconButton
                label={t("listen.addToQueue")}
                className="@max-[300px]:hidden"
                onClick={() => {
                  ensure(m);
                  enqueue({ surah: s, reciterId: m.id });
                }}
              >
                <ListPlus size={20} strokeWidth={1.5} />
              </IconButton>
              <IconButton
                label={isPlaying ? t("player.pause") : t("player.play")}
                className="!text-accent"
                onClick={() => {
                  if (isCurrent) return toggle();
                  ensure(m);
                  void playSurah(s, 1, { reciterId: m.id });
                }}
              >
                {isPlaying ? <Pause size={20} strokeWidth={1.5} fill="currentColor" /> : <Play size={20} strokeWidth={1.5} fill="currentColor" />}
              </IconButton>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Three bars for the playing row (still under reduced motion). */
function Equalizer() {
  return (
    <span className="flex h-4 items-end gap-[3px]" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <span key={i} className="eq-bar w-[3px] rounded-full bg-accent" style={{ animationDelay: `${i * 0.15}s` }} />
      ))}
    </span>
  );
}
