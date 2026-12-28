import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Loader, Pause, Play, SkipBack, SkipForward, X } from "lucide-react";
import { IconButton, ICON } from "@/components/ui/IconButton";
import { useChapters } from "@/lib/api/quran";
import { useNumber } from "@/lib/format";
import { usePlayer } from "./store";
import { getReciter, nextAyah, playingReciterId, stop, toggle } from "./engine";
import { reciterName } from "./reciters";

/**
 * Mini player, only while something is loaded: play/pause, the surah over the reciter, next, close, and a
 * 2px progress line along the top edge. Tap the text to open the full player; on phones swipe sideways to stop.
 * Phones: a 64px card docked above the tab bar (MobileShell). Desktop: a 72px bar beside the rail.
 */
export function PlayerBar() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const status = usePlayer((s) => s.status);
  const surah = usePlayer((s) => s.surah);
  const ayah = usePlayer((s) => s.warshAyah ?? s.ayah);
  const reciterId = usePlayer((s) => playingReciterId(s));
  const position = usePlayer((s) => s.position);
  const duration = usePlayer((s) => s.duration);
  const set = usePlayer((s) => s.set);
  const { data: chapters } = useChapters();
  const swipe = useRef<{ x: number; dx: number } | null>(null);
  const el = useRef<HTMLDivElement>(null);
  if (status === "idle" || !surah) return null;

  const ch = chapters?.[surah - 1];
  const name = ch ? (lang === "ar" ? ch.name_arabic : ch.name_simple) : "";
  const playing = status === "playing";
  const pct = duration ? (position / duration) * 100 : 0;
  const rtl = document.documentElement.dir === "rtl";

  return (
    <div
      ref={el}
      className="relative touch-pan-y bg-surface md:border-t md:border-border"
      role="region"
      aria-label={t("player.label")}
      onPointerDown={(e) => {
        if (e.pointerType !== "touch" || (e.target as HTMLElement).closest("button:not([data-open])")) return;
        swipe.current = { x: e.clientX, dx: 0 };
      }}
      onPointerMove={(e) => {
        if (!swipe.current || !el.current) return;
        swipe.current.dx = e.clientX - swipe.current.x;
        el.current.style.transform = `translateX(${swipe.current.dx}px)`;
        el.current.style.opacity = String(Math.max(0.3, 1 - Math.abs(swipe.current.dx) / 240));
      }}
      onPointerUp={() => {
        if (!swipe.current || !el.current) return;
        const gone = Math.abs(swipe.current.dx) > 110;
        el.current.style.transform = "";
        el.current.style.opacity = "";
        swipe.current = null;
        if (gone) stop();
      }}
      onPointerCancel={() => {
        swipe.current = null;
        if (el.current) el.current.style.transform = el.current.style.opacity = "";
      }}
    >
      {/* 2px progress line along the top edge, filling in the reading direction. */}
      <div className="absolute inset-x-0 top-0 h-0.5 bg-surface-3" aria-hidden="true">
        <div className="h-full bg-accent" style={{ width: `${pct}%` }} />
      </div>
      <div className="flex h-16 items-center gap-2 px-2 md:mx-auto md:h-[72px] md:max-w-[var(--w-page)] md:px-6">
        <button
          type="button"
          aria-label={playing ? t("player.pause") : t("player.play")}
          onClick={toggle}
          className="press inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent hover:bg-accent-hover"
        >
          {status === "loading" ? (
            <Loader size={20} strokeWidth={1.8} className="motion-safe:animate-spin" aria-hidden="true" />
          ) : playing ? (
            <Pause size={18} strokeWidth={2} fill="currentColor" aria-hidden="true" />
          ) : (
            <Play size={18} strokeWidth={2} fill="currentColor" aria-hidden="true" />
          )}
        </button>
        <button type="button" data-open className="min-w-0 flex-1 px-1 text-start" onClick={() => set({ expanded: true })} aria-label={`${t("player.expand")}: ${name}`}>
          <span className="block truncate text-[15px] font-medium leading-tight text-text">
            {name}
            {ayah ? <span className="text-text-2"> {n(ayah)}</span> : null}
          </span>
          <span className="block truncate text-[13px] text-text-2">{reciterName(getReciter(reciterId), lang)}</span>
        </button>
        <IconButton label={t(ayah ? "player.nextAyah" : "player.nextSurah")} onClick={() => void nextAyah()}>
          {rtl ? <SkipBack {...ICON} /> : <SkipForward {...ICON} />}
        </IconButton>
        <IconButton label={t("player.close")} onClick={stop}>
          <X {...ICON} />
        </IconButton>
      </div>
    </div>
  );
}
