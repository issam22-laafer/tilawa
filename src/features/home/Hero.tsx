import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import heroKeys from "@/data/hero-ayah-keys.json";
import { useChapters, useVerse } from "@/lib/api/quran";
import { usePlayer } from "@/features/player/store";
import { playSurah, toggle } from "@/features/player/engine";
import { useNumber, ayahNumber } from "@/lib/format";
import { buttonClass } from "@/components/ui/Button";
import { BookOpenText, Pause, Play, Share2 } from "lucide-react";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";

/** Same ayah for everyone on a given calendar day; a coprime stride spreads days across the whole Quran. */
function ayahOfTheDay(d = new Date()): string {
  const day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
  return heroKeys[(day * 7919) % heroKeys.length];
}

export function Hero() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const [key] = useState(ayahOfTheDay);
  const [s, a] = key.split(":").map(Number);
  const verse = useVerse(key);
  const { data: chapters } = useChapters();
  const ch = chapters?.[s - 1];
  const surahName = ch && (lang === "ar" ? ch.name_arabic : ch.name_simple);

  // The global player drives this state — its bar appears while the ayah plays.
  const playing = usePlayer((p) => p.status === "playing" && p.surah === s && p.ayah === a);
  const loaded = usePlayer((p) => p.surah === s && p.ayah === a && p.status !== "idle");
  const [copied, setCopied] = useState(false);

  function toggleAudio() {
    if (loaded) toggle();
    else void playSurah(s, a);
  }

  async function share() {
    const url = `${location.origin}/surah/${s}/${a}`;
    const text = verse.data ? `${verse.data.text_uthmani} [${surahName}: ${a}]` : url;
    if (navigator.share) {
      try {
        await navigator.share({ title: t("site.name"), text, url });
      } catch {
        /* user cancelled */
      }
      return;
    }
    await navigator.clipboard.writeText(`${text}\n${url}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <section className="card mt-12 overflow-hidden rounded-[28px] pb-8 text-center" aria-labelledby="hero-label">
      {/* A gold zellige band (the mushaf ornament colour) carrying the label. */}
      <div className="ornament-band flex items-center justify-center py-4">
        <p id="hero-label" className="rounded-full bg-surface px-4 py-1.5 text-[13px] font-semibold text-ink shadow-[0_2px_8px_-4px_rgb(0_0_0/0.3)]">
          {t("hero.label")}
        </p>
      </div>
      <div className="px-5 sm:px-10">

      <div className="mx-auto mt-8 max-w-[780px]" lang="ar" dir="rtl">
        {verse.isPending && (
          <div className="flex flex-col items-center gap-5 py-3" aria-hidden="true">
            <div className="skeleton h-8 w-[90%] sm:h-10" />
            <div className="skeleton h-8 w-[60%] sm:h-10" />
          </div>
        )}
        {verse.isError && (
          <LoadErrorOrOffline onRetry={() => verse.refetch()} />
        )}
        {verse.data && (
          <p className="quran-text text-[30px] text-ink sm:text-[44px]">
            {/* Keep the marker glued to the last word so it never wraps alone. */}
            {verse.data.text_uthmani.replace(/\s+(\S+)$/, " $1")}
            {" "}
            <span className="text-accent">﴿{ayahNumber(a)}﴾</span>
          </p>
        )}
      </div>

      <p className="mt-2 text-center text-[14px] text-muted">{surahName ? `${surahName} · ${n(a)}` : "\u00a0"}</p>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-1">
        <button type="button" className={buttonClass("ghost", "sm")} onClick={toggleAudio} aria-pressed={playing} disabled={!verse.data}>
          {playing ? <Pause size={16} strokeWidth={1.75} aria-hidden="true" /> : <Play size={16} strokeWidth={1.75} aria-hidden="true" />}
          {playing ? t("hero.pause") : t("hero.listen")}
        </button>
        <Link to={`/surah/${s}/${a}?tafsir=1`} className={buttonClass("ghost", "sm")}>
          <BookOpenText size={16} strokeWidth={1.75} aria-hidden="true" />
          {t("hero.tafsir")}
        </Link>
        <button type="button" className={buttonClass("ghost", "sm")} onClick={share}>
          <Share2 size={16} strokeWidth={1.75} aria-hidden="true" />
          {copied ? t("hero.copied") : t("hero.share")}
        </button>
      </div>
      </div>

    </section>
  );
}
