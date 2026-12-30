import { useCallback, useEffect, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Check, Eye, RotateCcw, SkipForward, X } from "lucide-react";
import { currentKey, useReviewSession } from "@/features/library/reviewSession";
import { useNumber } from "@/lib/format";
import { useAyahNumbers } from "@/features/quran/reading";
import { useChapters } from "@/lib/api/quran";
import { useSettings } from "@/features/settings/store";
import { useGoToAyah } from "./place";

/**
 * The review session, at the bottom of the reader: where you are in it, skip, end. A grade moves on to the next
 * ayah by itself (after a moment, so the grade is seen), across surahs; the last one ends on a short summary.
 */
export function ReviewBar({
  grade,
  onShow,
  shown = false,
}: {
  /** In the mushaf: the self-check of the ayah that has just been shown, in place of where it is. */
  grade?: ReactNode;
  /** In the mushaf, whose ayahs have no buttons of their own: shows the ayah under review. */
  onShow?: () => void;
  /** It is shown already (its self-check was closed): the button brings that back. */
  shown?: boolean;
}) {
  const { t } = useTranslation();
  const { progress, n, lang } = useNumber();
  const chapters = useChapters();
  const goToAyah = useGoToAyah();
  const go = useCallback(
    (key: string) => {
      const [s, a] = key.split(":").map(Number);
      void goToAyah(s, a, useSettings.getState().riwaya);
    },
    [goToAyah],
  );
  const numbers = useAyahNumbers();
  const queue = useReviewSession((s) => s.queue);
  const done = useReviewSession((s) => s.done);
  const tick = useReviewSession((s) => s.tick);
  const skip = useReviewSession((s) => s.skip);
  const end = useReviewSession((s) => s.end);
  const cur = currentKey({ queue, done });
  const count = queue.filter((k) => done[k]).length;

  useEffect(() => {
    if (!tick) return;
    const id = setTimeout(() => {
      const next = currentKey(useReviewSession.getState());
      if (next) go(next);
    }, 900);
    return () => clearTimeout(id);
  }, [tick, go]);

  if (!queue.length) return null;
  const btn = "inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full px-3 text-[14px] text-text-2 hover:bg-text/[.07] hover:text-text";
  // "البقرة: ٢٥٥": which ayah is under review.
  const where = (key: string) => {
    const [s, a] = key.split(":").map(Number);
    const c = chapters.data?.[s - 1];
    return `${c ? (lang === "ar" ? c.name_arabic : c.name_simple) : n(s)}: ${n(numbers.at(s, a))}`;
  };
  const counter = (
    <span className="whitespace-nowrap text-[13px] tabular-nums text-muted" aria-live="polite">
      {progress(Math.min(count + 1, queue.length), queue.length)}
    </span>
  );
  const close = (
    <button type="button" className={`${btn} w-11 !px-0`} onClick={end} aria-label={t("memo.endSession")} title={t("memo.endSession")}>
      <X size={18} strokeWidth={1.75} aria-hidden="true" />
    </button>
  );
  return (
    <div className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-3" style={{ bottom: "calc(var(--dock-h, 0px) + 12px)" }} data-section="adhkar">
      <div className="surface pointer-events-auto w-full max-w-md overflow-hidden rounded-[var(--r-lg)] !border-border-strong !bg-surface-3 font-ui shadow-lg" role="region" aria-label={t("memo.session")}>
        <div className="flex items-center gap-1 p-1.5">
          {grade ? (
            grade
          ) : cur ? (
            <>
              {/* The label takes you back to the ayah under review if you scrolled away. */}
              <button type="button" className="flex min-h-12 min-w-0 flex-1 items-center gap-2.5 rounded-[var(--r-md)] px-2.5 text-start hover:bg-text/[.07]" onClick={() => go(cur)}>
                <RotateCcw size={18} strokeWidth={1.75} className="shrink-0 text-accent" aria-hidden="true" />
                <span className="min-w-0 leading-tight">
                  <span className="flex items-baseline gap-2">
                    {/* Beside "Show" there is room for the ayah's name alone. */}
                    <span className="truncate text-[14px] font-medium">{onShow ? where(cur) : t("memo.session")}</span>
                    {!onShow && counter}
                  </span>
                  <span className="block truncate text-[13px] text-muted">{onShow ? counter : where(cur)}</span>
                </span>
              </button>
              {onShow && (
                <button type="button" className={`${btn} !bg-accent-tint font-medium !text-on-tint`} onClick={onShow}>
                  {!shown && <Eye size={18} strokeWidth={1.75} aria-hidden="true" />}
                  {t(shown ? "memo.rate" : "memo.show")}
                </button>
              )}
              {queue.length - count > 1 && (
                <button
                  type="button"
                  className={`${btn} ${onShow ? "w-11 !px-0" : ""}`}
                  aria-label={t("memo.skip")}
                  title={t("memo.skip")}
                  onClick={() => {
                    skip();
                    const next = currentKey(useReviewSession.getState());
                    if (next) go(next);
                  }}
                >
                  <SkipForward size={16} strokeWidth={1.75} aria-hidden="true" className="rtl:-scale-x-100" />
                  {!onShow && t("memo.skip")}
                </button>
              )}
              {close}
            </>
          ) : (
            <>
              <span className="flex min-w-0 flex-1 items-center gap-2 px-2 text-[14px] font-medium" role="status">
                <Check size={18} strokeWidth={2} className="shrink-0 text-accent" aria-hidden="true" />
                <span className="leading-tight text-balance">{t("memo.sessionDone", { n: progress(count, queue.length) })}</span>
              </span>
              <Link to="/library?tab=review" className={`${btn} font-medium text-accent`} onClick={end}>
                {t("memo.backToReview")}
              </Link>
              {close}
            </>
          )}
        </div>
        <div className="h-1 bg-border-strong" aria-hidden="true">
          <div className="h-full bg-accent transition-[width] duration-300" style={{ width: `${(count / queue.length) * 100}%` }} />
        </div>
      </div>
    </div>
  );
}
