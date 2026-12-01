import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Search } from "lucide-react";
import heroKeys from "@/data/hero-ayah-keys.json";
import { useChapters, useVerse } from "@/lib/api/quran";
import { usePlayer } from "@/features/player/store";
import { playSurah, toggle } from "@/features/player/engine";
import { useNumber, ayahNumber } from "@/lib/format";
import { useUi } from "@/components/ui/uiStore";
import { buttonClass } from "@/components/ui/Button";
import { BookOpenText, Pause, Play, Share2 } from "lucide-react";

/** Same ayah for everyone on a given calendar day; a coprime stride spreads days across the whole Quran. */
function ayahOfTheDay(d = new Date()): string {
  const day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
  return heroKeys[(day * 7919) % heroKeys.length];
}

export function Hero() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const openPalette = useUi((s) => s.openPalette);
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
    <section className="pt-16 text-center sm:pt-[104px]" aria-labelledby="hero-label">
      <p id="hero-label" className="text-[14px] font-medium text-accent">
        {t("hero.label")}
      </p>

      <div className="mx-auto mt-6 max-w-[780px]" lang="ar" dir="rtl">
        {verse.isPending && (
          <div className="flex flex-col items-center gap-5 py-3" aria-hidden="true">
            <div className="skeleton h-8 w-[90%] sm:h-10" />
            <div className="skeleton h-8 w-[60%] sm:h-10" />
          </div>
        )}
        {verse.isError && (
          <p className="text-error">
            {t("common.loadError")}{" "}
            <button type="button" className="link" onClick={() => verse.refetch()}>
              {t("common.retry")}
            </button>
          </p>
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

      <div className="mx-auto mt-10 max-w-[520px]">
        {/* A button, not a read-only input: tapping it on phones must not flash the keyboard twice. */}
        <button
          type="button"
          className="flex w-full cursor-text items-center gap-3 border-b border-ink py-2.5 text-[16px] text-faint transition-colors hover:border-accent focus-visible:border-accent"
          onClick={() => openPalette()}
          onKeyDown={(e) => {
            if (e.key.length === 1 && !e.metaKey && !e.ctrlKey) {
              e.preventDefault();
              openPalette(e.key);
            }
          }}
        >
          <Search size={18} strokeWidth={1.6} className="shrink-0 text-muted" aria-hidden="true" />
          <span className="flex-1 text-center">{t("hero.search")}</span>
          {/* balances the icon so the placeholder stays centred */}
          <span className="w-[18px] shrink-0" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
