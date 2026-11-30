import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import heroKeys from "@/data/hero-ayah-keys.json";
import { ayahAudioUrl, useChapters, useVerse } from "@/lib/api/quran";
import { useNumber } from "@/lib/format";
import { useUi } from "@/components/ui/uiStore";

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

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => () => audioRef.current?.pause(), []);

  function toggleAudio() {
    if (!verse.data) return;
    let el = audioRef.current;
    if (!el) {
      el = new Audio(ayahAudioUrl(verse.data.id));
      el.preload = "none";
      // UI state is driven only by the element's own events.
      el.addEventListener("play", () => setPlaying(true));
      el.addEventListener("pause", () => setPlaying(false));
      el.addEventListener("ended", () => setPlaying(false));
      audioRef.current = el;
    }
    if (el.paused) void el.play();
    else el.pause();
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
            <span className="text-accent">﴿{n(a)}﴾</span>
          </p>
        )}
      </div>

      <p className="mt-5 flex flex-wrap items-baseline justify-center gap-x-5 gap-y-2 text-[15px]">
        <span className="text-muted">{surahName ? `${surahName} · ${n(a)}` : " "}</span>
        <button type="button" className="link" onClick={toggleAudio} aria-pressed={playing} disabled={!verse.data}>
          {playing ? t("hero.pause") : t("hero.listen")}
        </button>
        <Link to={`/surah/${s}/${a}?tafsir=1`} className="link">
          {t("hero.tafsir")}
        </Link>
        <button type="button" className="link" onClick={share}>
          {copied ? t("hero.copied") : t("hero.share")}
        </button>
      </p>

      <div className="mx-auto mt-10 max-w-[520px]">
        <input
          type="search"
          readOnly
          className="field cursor-text text-center text-[16px]"
          placeholder={t("hero.search")}
          aria-label={t("hero.search")}
          onClick={() => openPalette()}
          onKeyDown={(e) => {
            if (e.key.length === 1) {
              e.preventDefault();
              openPalette(e.key);
            } else if (e.key === "Enter") openPalette();
          }}
        />
      </div>
    </section>
  );
}
