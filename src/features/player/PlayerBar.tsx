import { useTranslation } from "react-i18next";
import { ChevronUp, Loader, Pause, Play, SkipBack, SkipForward, X } from "lucide-react";
import { IconButton, ICON } from "@/components/ui/IconButton";
import { useChapters } from "@/lib/api/quran";
import { useNumber } from "@/lib/format";
import { usePlayer } from "./store";
import { getReciter, nextAyah, prevAyah, stop, toggle } from "./engine";
import { reciterName } from "./reciters";

/** Slim bar, fixed at the bottom, only while something is loaded. */
export function PlayerBar() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const status = usePlayer((s) => s.status);
  const surah = usePlayer((s) => s.surah);
  const ayah = usePlayer((s) => s.ayah);
  const reciterId = usePlayer((s) => s.reciterId);
  const position = usePlayer((s) => s.position);
  const duration = usePlayer((s) => s.duration);
  const set = usePlayer((s) => s.set);
  const { data: chapters } = useChapters();
  if (status === "idle" || !surah) return null;

  const ch = chapters?.[surah - 1];
  const name = ch ? (lang === "ar" ? ch.name_arabic : ch.name_simple) : "";
  const playing = status === "playing";
  const pct = duration ? (position / duration) * 100 : 0;
  const forwardIcon = document.documentElement.dir === "rtl";

  return (
    <div className="border-t border-rule bg-surface" role="region" aria-label={t("player.label")}>
      {/* The top rule doubles as the progress line. */}
      <div className="-mt-px h-[3px] w-full bg-line/40">
        <div className="h-[3px] bg-recite" style={{ width: `${pct}%`, marginInlineStart: 0 }} />
      </div>
      <div className="container-page flex h-16 items-center gap-3">
        <button
          type="button"
          className="min-w-0 flex-1 text-start"
          onClick={() => set({ expanded: true })}
          aria-label={t("player.expand")}
        >
          <span className="block truncate font-display text-[18px] font-bold leading-tight">
            {name}
            {ayah ? <span className="text-recite-text"> · {n(ayah)}</span> : null}
          </span>
          <span className="block truncate text-[13px] text-muted">{reciterName(getReciter(reciterId), lang)}</span>
        </button>
        <div className="flex items-center">
          <IconButton label={t("player.prevAyah")} onClick={() => void prevAyah()}>
            {forwardIcon ? <SkipForward {...ICON} /> : <SkipBack {...ICON} />}
          </IconButton>
          <button
            type="button"
            aria-label={playing ? t("player.pause") : t("player.play")}
            onClick={toggle}
            className="mx-1 inline-flex h-10 w-10 items-center justify-center rounded-full bg-accent text-on-accent hover:bg-accent-hover pointer-coarse:h-11 pointer-coarse:w-11"
          >
            {status === "loading" ? (
              <Loader size={20} strokeWidth={1.8} className="motion-safe:animate-spin" aria-hidden="true" />
            ) : playing ? (
              <Pause size={18} strokeWidth={2} fill="currentColor" aria-hidden="true" />
            ) : (
              <Play size={18} strokeWidth={2} fill="currentColor" aria-hidden="true" />
            )}
          </button>
          <IconButton label={t("player.nextAyah")} onClick={() => void nextAyah()}>
            {forwardIcon ? <SkipBack {...ICON} /> : <SkipForward {...ICON} />}
          </IconButton>
          <IconButton label={t("player.expand")} onClick={() => set({ expanded: true })} className="hidden sm:inline-flex">
            <ChevronUp {...ICON} />
          </IconButton>
          <IconButton label={t("player.close")} onClick={stop} className="-me-2 ms-4">
            <X {...ICON} />
          </IconButton>
        </div>
      </div>
    </div>
  );
}
