import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Check, Download, ListChecks, Mic, MicOff, RotateCcw, Square, X } from "lucide-react";
import { useChapters, useChapterVerses, type Verse } from "@/lib/api/quran";
import { RECITE_BYTES } from "@/config/recite";
import { Button } from "@/components/ui/Button";
import { Note, ProgressRing } from "@/components/ui/Display";
import { Sheet, afterClose } from "@/components/ui/Sheet";
import { toast } from "@/components/ui/Toast";
import { QURAN_FONT_FAMILY, useSettings } from "@/features/settings/store";
import { gradeAyah } from "@/features/library/reviewSession";
import { formatBytes } from "@/lib/offline";
import { useNumber } from "@/lib/format";
import { useOnline } from "@/lib/useOnline";
import { SoundsSwitch } from "./SoundsSwitch";
import { inOrder, type Mistake } from "./logic";
import { begin, cancel, download, finish, isReciting, level, useRecite } from "./store";

/**
 * Tasmee' by voice, on every page: the introduction, the bar while it listens, and the result. It opens the surah that
 * is recited, and shows each mistake as it is made.
 */
export function ReciteBar() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const online = useOnline();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const s = useRecite();
  const [showing, setShowing] = useState(false);
  const sounds = useSettings((st) => st.reciteSounds);
  const what = useWhat();
  const surah = s.range?.surah ?? null;
  const verses = useChapterVerses(surah).data;
  const chapter = useChapters().data?.[(surah ?? 1) - 1];
  const name = (chapter && (lang === "ar" ? chapter.name_arabic : chapter.name_simple)) ?? "";

  // Leaving the surah ends it.
  const was = useRef(pathname);
  useEffect(() => {
    if (was.current === pathname) return;
    was.current = pathname;
    const { range, goTo } = useRecite.getState();
    if (range && !goTo && !new RegExp(`^/surah/${range.surah}(/|$)`).test(pathname)) cancel();
  }, [pathname]);
  // Recognised: its page opens. From one surah to another, Back doesn't go through each.
  useEffect(() => {
    if (!s.goTo) return;
    useRecite.setState({ goTo: null });
    if (pathname.split("/")[2] !== String(surah) || !pathname.startsWith("/surah/")) navigate(s.goTo, { replace: pathname.startsWith("/surah/") });
  }, [s.goTo, navigate, pathname, surah]);
  useKeepAwake(isReciting(s));
  useFollow(surah);

  const found = useMemo(() => inOrder(s.mistakes), [s.mistakes]);
  useEffect(() => {
    // What went wrong is shown at once, without having to ask.
    setShowing(s.status === "done" && useRecite.getState().mistakes.length > 0);
  }, [s.status]);

  if (s.status === "off") return null;
  const at = s.range ? `${name}: ${n(s.cursor?.ayah ?? s.range.from)}` : t("recite.anySurah");
  const last = s.mistakes.at(-1);

  if (s.status === "intro")
    return (
      <Sheet
        open
        onOpenChange={(o) => !o && cancel()}
        variant="center"
        title={t("recite.title")}
        footer={
          <div data-section="adhkar" className="grid gap-2 sm:flex sm:justify-end">
            <Button variant="primary" icon={<Download />} disabled={!online} onClick={() => void download()}>
              {t("recite.download", { size: formatBytes(RECITE_BYTES, n) })}
            </Button>
          </div>
        }
      >
        <div data-section="adhkar" className="space-y-4">
          <p className="leading-[1.8] text-text">{t("recite.intro")}</p>
          <ul className="space-y-3 text-[15px] text-text">
            {(["introDownload", "introPrivate", "introHafs"] as const).map((k) => (
              <li key={k} className="flex gap-3">
                <Check size={20} strokeWidth={1.5} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
                {t(`recite.${k}`)}
              </li>
            ))}
          </ul>
          <div className="border-y border-border">
            <SoundsSwitch />
          </div>
          <Note>{online ? t(sounds ? "recite.cautionSounds" : "recite.caution") : t("offline.needsInternet")}</Note>
        </div>
      </Sheet>
    );

  const bar = (icon: ReactNode, title: ReactNode, sub: ReactNode, actions?: ReactNode) => (
    <div className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-3" style={{ bottom: "calc(var(--dock-h, 0px) + 12px)" }} data-section="adhkar" data-recite-bar="">
      <div className="surface pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-[var(--r-lg)] !border-border-strong !bg-surface-3 p-2 ps-3 font-ui shadow-lg" role="region" aria-label={t("recite.title")}>
        {icon}
        <span className="min-w-0 flex-1 leading-snug" role="status">
          <span className="block text-[14px] font-medium text-text">{title}</span>
          {sub && <span className="block text-[13px] text-text-2">{sub}</span>}
        </span>
        {actions}
        {s.status !== "listening" && s.status !== "finishing" && (
          <button type="button" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-text-2 hover:bg-text/[.07] hover:text-text" onClick={cancel} aria-label={t("common.close")} title={t("common.close")}>
            <X size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );

  if (s.status === "download" || s.status === "loading")
    return bar(
      <ProgressRing value={s.fraction * 100} size={36} stroke={3} label={t("recite.preparing")} />,
      t("recite.preparing"),
      s.fraction > 0 ? t("recite.downloading", { done: formatBytes(s.fraction * RECITE_BYTES, n), size: formatBytes(RECITE_BYTES, n) }) : null,
    );
  if (s.status === "ready")
    return bar(
      <Mic size={20} strokeWidth={1.75} className="shrink-0 text-accent" aria-hidden="true" />,
      t("recite.ready"),
      at,
      <Button variant="primary" size="sm" icon={<Mic />} onClick={() => void begin()}>
        {t("recite.start")}
      </Button>,
    );
  if (s.status === "error")
    return bar(
      <MicOff size={20} strokeWidth={1.75} className="shrink-0 text-danger" aria-hidden="true" />,
      t(`recite.error_${s.error}`),
      s.error === "denied" ? t("recite.deniedHint") : null,
      <Button variant="tonal" size="sm" onClick={() => (s.saved || s.error === "denied" || s.error === "noMic" ? void begin() : void download())}>
        {t("common.retry")}
      </Button>,
    );
  if (s.status === "listening" || s.status === "finishing") {
    const count = found.length ? t("recite.mistakes", { count: found.length, n: n(found.length) }) : null;
    const searching = s.place === "searching" && !s.cursor;
    const hint = s.quiet
      ? t("recite.quiet")
      : s.place === "lost"
        ? t("recite.lost")
        : searching
          ? s.range
            ? t("recite.beginAt", { n: n(s.range.from) })
            : t("recite.beginAny")
          : last && (
              // The last mistake by name; with more than one, their number too.
              <span className={`flex min-w-0 items-baseline gap-1.5 ${last.sure ? "text-danger" : "text-warning"}`}>
                <span className="shrink-0">{what(last)}</span>
                <MistakeWord mistake={last} verses={verses} className="truncate text-[17px] leading-[1.5]" />
                {found.length > 1 && <span className="shrink-0 text-text-2">({count})</span>}
              </span>
            );
    return bar(
      <Meter />,
      s.status === "finishing" ? t("recite.finishing") : searching ? t("recite.listening") : at,
      s.status === "finishing" ? null : hint,
      <Button variant="secondary" size="sm" icon={<Square fill="currentColor" className="!size-3.5" />} loading={s.status === "finishing"} onClick={() => void finish()}>
        {t("recite.stop")}
      </Button>,
    );
  }

  // Done.
  // An ayah that was jumped over wasn't recited, even if the place passed through it.
  const recited = s.ayahs.filter((a) => !found.some((m) => m.kind === "skipped" && a <= (m.to ?? 0) && (a > m.ayah || (a === m.ayah && m.word === 1)))).length;
  const nothing = !recited;
  const again = (
    <Button variant={found.length ? "ghost" : "tonal"} size="sm" icon={<RotateCcw />} onClick={() => void begin()}>
      {t("recite.again")}
    </Button>
  );
  return (
    <>
      {bar(
        nothing ? <MicOff size={20} strokeWidth={1.75} className="shrink-0 text-text-2" aria-hidden="true" /> : <Check size={20} strokeWidth={2} className="shrink-0 text-accent" aria-hidden="true" />,
        nothing ? t("recite.nothing") : found.length ? t("recite.mistakes", { count: found.length, n: n(found.length) }) : t("recite.clean"),
        nothing ? t(s.range ? "recite.nothingHint" : "recite.nothingHintAny") : t("recite.recited", { count: recited, n: n(recited) }),
        found.length ? (
          <Button variant="primary" size="sm" icon={<ListChecks />} onClick={() => setShowing(true)}>
            {t("recite.show")}
          </Button>
        ) : (
          again
        ),
      )}
      {surah && <Result open={showing} onOpenChange={setShowing} surah={surah} name={name} verses={verses} again={again} />}
    </>
  );
}

/** Every mistake with its word; a tap goes to the ayah. Their ayahs go to the review list as "missed", once and by choice. */
function Result({ open, onOpenChange, surah, name, verses, again }: { open: boolean; onOpenChange: (o: boolean) => void; surah: number; name: string; verses: Verse[] | undefined; again: ReactNode }) {
  const { t } = useTranslation();
  const { n } = useNumber();
  const navigate = useNavigate();
  const mistakes = useRecite((s) => s.mistakes);
  const sounds = useSettings((s) => s.reciteSounds);
  const what = useWhat();
  const found = useMemo(() => inOrder(mistakes), [mistakes]);
  // Memorized well but pronounced otherwise: not for the review of what was forgotten.
  const ayahs = [...new Set(found.filter((m) => m.kind !== "sound").flatMap((m) => Array.from({ length: (m.to ?? m.ayah) - m.ayah + 1 }, (_, i) => m.ayah + i)))];
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      variant="center"
      title={t("recite.resultTitle")}
      footer={
        <div data-section="adhkar" className="flex flex-wrap items-center justify-end gap-2">
          {again}
          {ayahs.length > 0 && (
            <Button
              variant="primary"
              icon={<ListChecks />}
              onClick={() => {
                ayahs.forEach((a) => gradeAyah(`${surah}:${a}`, "missed"));
                onOpenChange(false);
                toast(t("recite.added", { count: ayahs.length, n: n(ayahs.length) }), { action: { label: t("memo.backToReview"), run: () => void navigate("/library?tab=review") } });
              }}
            >
              {t("recite.addToReview")}
            </Button>
          )}
        </div>
      }
    >
      <div data-section="adhkar">
        <ul className="border-y border-border">
          {found.map((m) => (
            <li key={m.id} className="border-b border-border last:border-b-0">
              <button
                type="button"
                className="flex min-h-14 w-full items-center justify-between gap-4 px-2 py-2 text-start hover:bg-surface-2"
                onClick={() => {
                  afterClose(() => navigate(`/surah/${surah}/${m.ayah}`, { replace: true }));
                  onOpenChange(false);
                }}
              >
                <span>
                  <span className="block text-[15px] text-text">{what(m)}</span>
                  <span className="block text-[13px] text-text-2">{`${name}: ${n(m.ayah)}${m.to && m.to > m.ayah ? `–${n(m.to)}` : ""}`}</span>
                </span>
                <MistakeWord mistake={m} verses={verses} className={`text-end text-[24px] leading-[1.9] ${m.sure ? "text-danger" : "text-warning"}`} />
              </button>
            </li>
          ))}
        </ul>
        <Note className="mt-4">{t(sounds ? "recite.cautionSounds" : "recite.caution")}</Note>
      </div>
    </Sheet>
  );
}

/** What a mark means, in words. */
function useWhat() {
  const { t } = useTranslation();
  return (m: Mistake) => (m.kind === "sound" ? `${t(`recite.sound_${m.sound!}`)}${m.letters ? ` (${m.letters})` : ""}` : t(m.sure ? `recite.kind_${m.kind}` : "recite.kind_unsure"));
}

/** The word of a mistake, as it is written; for a passage that was skipped, its first words. */
function MistakeWord({ mistake: m, verses, className }: { mistake: Mistake; verses: Verse[] | undefined; className: string }) {
  const font = useSettings((s) => s.quranFont);
  const words = verses?.[m.ayah - 1]?.words.filter((w) => w.char_type_name === "word" && w.position >= m.word) ?? [];
  const shown = words.slice(0, m.kind === "skipped" ? 3 : 1).map((w) => w.text_uthmani);
  return (
    <span lang="ar" dir="rtl" className={className} style={{ fontFamily: QURAN_FONT_FAMILY[font] }}>
      {shown.join(" ")}
      {m.kind === "skipped" && (words.length > 3 || (m.to ?? m.ayah) > m.ayah) && " …"}
    </span>
  );
}

/** The microphone in a ring that swells with the voice, so it shows that it hears. */
function Meter() {
  const ring = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let raf = requestAnimationFrame(function draw() {
      if (ring.current) ring.current.style.transform = `scale(${1 + level.value * 0.45})`;
      raf = requestAnimationFrame(draw);
    });
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <span className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center" aria-hidden="true">
      <span ref={ring} className="absolute inset-1.5 rounded-full bg-accent-tint" />
      <Mic size={19} strokeWidth={1.75} className="relative text-accent" />
    </span>
  );
}

/** The screen stays on: nobody touches it while reciting from memory. */
function useKeepAwake(on: boolean) {
  useEffect(() => {
    if (!on || !("wakeLock" in navigator)) return;
    let lock: { release: () => Promise<void> } | undefined;
    let over = false;
    const ask = () => {
      if (document.visibilityState === "visible")
        navigator.wakeLock
          .request("screen")
          .then((l) => (over ? void l.release() : (lock = l)))
          .catch(() => {});
    };
    ask();
    // The system takes it back whenever the page is hidden.
    document.addEventListener("visibilitychange", ask);
    return () => {
      over = true;
      document.removeEventListener("visibilitychange", ask);
      void lock?.release().catch(() => {});
    };
  }, [on]);
}

/** Keeps the word being said in the upper part of the screen, unless the reader has just scrolled by hand. */
function useFollow(surah: number | null) {
  const cursor = useRecite((s) => (isReciting(s) && s.range?.surah === surah ? s.cursor : null));
  const follow = useSettings((s) => s.autoFollow);
  const byHand = useRef(-Infinity);
  useEffect(() => {
    const manual = () => (byHand.current = performance.now());
    addEventListener("wheel", manual, { passive: true });
    addEventListener("touchmove", manual, { passive: true });
    return () => {
      removeEventListener("wheel", manual);
      removeEventListener("touchmove", manual);
    };
  }, []);
  useEffect(() => {
    if (!cursor || !follow || performance.now() - byHand.current < 5000) return;
    const key = `[data-key="${surah}:${cursor.ayah}"]`;
    // In the mushaf view the words carry the key themselves.
    const el = document.querySelector(`${key} [data-w="${cursor.word}"], ${key}[data-w="${cursor.word}"]`) ?? document.querySelector(key);
    if (!el) return;
    const css = getComputedStyle(document.documentElement);
    const bars = (Number.parseFloat(css.getPropertyValue("--header-h")) || 0) + (Number.parseFloat(css.getPropertyValue("--toolbar-h")) || 0);
    const { top, bottom } = el.getBoundingClientRect();
    if (top > bars + 8 && bottom < innerHeight * 0.65) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("reduce-motion");
    scrollTo({ top: top + scrollY - Math.max(bars + 24, innerHeight * 0.3), behavior: still ? "auto" : "smooth" });
  }, [cursor, follow, surah]);
}
