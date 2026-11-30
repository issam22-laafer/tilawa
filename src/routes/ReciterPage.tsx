import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Check, Download, ListPlus, Pause, Play, Star, Trash2 } from "lucide-react";
import NotFound from "./NotFound";
import { IconButton } from "@/components/ui/IconButton";
import { TextToggle } from "@/components/ui/Controls";
import { toast } from "@/components/ui/Toast";
import { RowsSkeleton } from "@/features/quran/IndexRows";
import { useLibrary } from "@/features/library/store";
import { usePlayer } from "@/features/player/store";
import { enqueue, playSurah, toggle } from "@/features/player/engine";
import { surahFileUrl, type SurahReciter } from "@/features/player/reciters";
import { useMp3Reciters } from "@/lib/api/mp3quran";
import { useChapters } from "@/lib/api/quran";
import { formatBytes, remoteSize, removeDownload, useDownloads } from "@/lib/offline";
import { audioItemId, downloadSurah } from "@/features/player/downloads";
import { useNumber } from "@/lib/format";

const I = { size: 18, strokeWidth: 1.6 };

/** Make sure the player can resolve this mp3quran reciter by id. */
function ensure(r: SurahReciter) {
  const p = usePlayer.getState();
  if (!p.extraReciters[r.id]) p.set({ extraReciters: { ...p.extraReciters, [r.id]: r } });
}

export default function ReciterPage() {
  const { id } = useParams();
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const reciters = useMp3Reciters(lang);
  const { data: chapters } = useChapters();
  const [moshafIdx, setMoshafIdx] = useState(0);
  const downloads = useDownloads((s) => s.items);
  const active = useDownloads((s) => s.active);
  const favs = useLibrary((s) => s.favoriteReciters);
  const toggleFav = useLibrary((s) => s.toggleFavoriteReciter);
  const playing = usePlayer((s) => (s.status !== "idle" ? `${s.reciterId}|${s.surah}|${s.status}` : ""));

  if (reciters.isPending)
    return (
      <section className="pt-[72px]">
        <div className="skeleton h-9 w-64" />
        <RowsSkeleton count={10} />
      </section>
    );
  if (reciters.isError)
    return (
      <p className="pt-[104px] text-error">
        {t("common.loadError")}{" "}
        <button type="button" className="link" onClick={() => reciters.refetch()}>
          {t("common.retry")}
        </button>
      </p>
    );
  const rec = reciters.data.find((r) => String(r.id) === id);
  if (!rec) return <NotFound />;
  const m = rec.moshaf[Math.min(moshafIdx, rec.moshaf.length - 1)];
  const name = lang === "ar" ? rec.name_ar : rec.name_en;
  const fav = favs.includes(m.id);

  async function download(surah: number, title: string) {
    const size = await remoteSize(surahFileUrl(m, surah));
    if (size && !confirm(t("listen.confirmDownload", { title, size: formatBytes(size, n) }))) return;
    ensure(m);
    const ok = await downloadSurah(m, surah, `${name} — ${title}`);
    toast(ok ? t("listen.downloaded") : t("listen.downloadFailed"));
  }


  return (
    <section className="pt-14 sm:pt-[72px]">
      <title>{`${name} | ${t("site.name")}`}</title>
      <p className="text-[14px]">
        <Link to="/listen" className="link text-muted">
          {t("nav.listen")}
        </Link>
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <h1 className="font-display text-[30px] font-bold">{name}</h1>
        <IconButton
          label={fav ? t("player.unfavorite") : t("player.favorite")}
          aria-pressed={fav}
          className={fav ? "text-accent" : ""}
          onClick={() => {
            ensure(m);
            toggleFav(m.id);
          }}
        >
          <Star {...I} fill={fav ? "currentColor" : "none"} />
        </IconButton>
      </div>
      {rec.moshaf.length > 1 ? (
        <TextToggle<number>
          className="mt-3 text-[14px]"
          label={t("listen.moshaf")}
          value={moshafIdx}
          onChange={setMoshafIdx}
          options={rec.moshaf.map((x, i) => ({ value: i, label: x.moshafName }))}
        />
      ) : (
        <p className="mt-1 text-[14px] text-muted">{m.moshafName}</p>
      )}
      <p className="mt-2 text-[13px] text-muted">{t("listen.available", { count: m.surahs.length, n: n(m.surahs.length) })}</p>

      <ul className="mt-8 grid gap-x-12 [grid-template-columns:repeat(auto-fill,minmax(min(320px,100%),1fr))]">
        {m.surahs.map((s) => {
          const ch = chapters?.[s - 1];
          const title = ch ? (lang === "ar" ? `سورة ${ch.name_arabic}` : ch.name_simple) : String(s);
          const isCurrent = playing.startsWith(`${m.id}|${s}|`);
          const isPlaying = isCurrent && playing.endsWith("|playing");
          const itemId = audioItemId(m.id, s);
          const dl = downloads[itemId];
          const act = active[itemId];
          const pr = act?.status === "running" ? (act.total ? act.received / act.total : 0) : null;
          return (
            <li key={s} className="flex items-center gap-3 border-b border-rule py-2">
              <span className="w-7 shrink-0 text-[13px] text-muted tabular-nums">{n(s)}</span>
              <span className={`min-w-0 flex-1 truncate font-display text-[20px] font-bold ${isCurrent ? "text-accent" : ""}`}>
                {ch ? (lang === "ar" ? ch.name_arabic : ch.name_simple) : s}
              </span>
              {pr != null && <span className="text-[12px] text-muted tabular-nums">{t("khatma.percent", { n: n(Math.round(pr * 100)) })}</span>}
              <div className="-me-2 flex items-center">
                <IconButton
                  label={isPlaying ? t("player.pause") : t("player.play")}
                  onClick={() => {
                    if (isCurrent) return toggle();
                    ensure(m);
                    void playSurah(s, 1, { reciterId: m.id });
                  }}
                >
                  {isPlaying ? <Pause {...I} /> : <Play {...I} />}
                </IconButton>
                <IconButton
                  label={t("listen.addToQueue")}
                  onClick={() => {
                    ensure(m);
                    enqueue({ surah: s, reciterId: m.id });
                  }}
                >
                  <ListPlus {...I} />
                </IconButton>
                {dl ? (
                  <IconButton label={t("listen.removeDownload", { size: formatBytes(dl.size, n) })} onClick={() => void removeDownload(itemId)} className="text-accent">
                    <span className="group relative inline-flex">
                      <Check {...I} className="group-hover:hidden" />
                      <Trash2 {...I} className="hidden group-hover:block" />
                    </span>
                  </IconButton>
                ) : (
                  <IconButton label={t("listen.download")} onClick={() => void download(s, title)} disabled={pr != null}>
                    <Download {...I} />
                  </IconButton>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
