import { useTranslation } from "react-i18next";
import { useLibrary } from "@/features/library/store";
import { daysUntil, dueAt, gradeBase, nextInterval, type Grade } from "@/features/library/review";
import { gradeAyah, reviewKey, useReviewSession } from "@/features/library/reviewSession";
import { useNumber } from "@/lib/format";

const GRADES: Grade[] = ["missed", "hard", "good"];

/** "tomorrow", "in 3 days", "next month"… in the interface language and the chosen digits. */
export function useWhen() {
  const { lang, s } = useNumber();
  const rel = new Intl.RelativeTimeFormat(lang, { numeric: "auto" });
  return (days: number) => s(days >= 365 ? rel.format(Math.round(days / 365), "year") : days >= 30 ? rel.format(Math.round(days / 30), "month") : rel.format(days, "day"));
}

/**
 * Self-grading of a revealed ayah. Each answer says when the ayah comes back, and once graded the row says when
 * the next review is (grading again replaces it).
 */
export function GradeRow({ verseKey: of, to, onGraded, className = "" }: { verseKey: string; /** Of Warsh: the last Hafs ayah it holds. */ to?: number; onGraded?: (g: Grade) => void; className?: string }) {
  const { t } = useTranslation();
  const when = useWhen();
  const verseKey = useReviewSession((s) => reviewKey(s, of, to));
  const entry = useLibrary((s) => s.review[verseKey]);
  // Graded today: that grade is shown and can be changed (it replaces, it doesn't stack).
  const justGraded = !!entry && entry.at >= dueAt(0);
  const base = gradeBase(entry);
  return (
    <div className={`font-ui ${className}`} role="group" aria-label={t("memo.gradeLabel")}>
      <p className="mb-2 text-[13px] text-muted">{t("memo.gradeLabel")}</p>
      <div className="grid max-w-md grid-cols-3 gap-2">
        {GRADES.map((g) => {
          const on = justGraded && entry.last === g;
          return (
            <button
              key={g}
              type="button"
              aria-pressed={!!on}
              onClick={(e) => {
                e.stopPropagation();
                gradeAyah(verseKey, g);
                onGraded?.(g);
              }}
              className={`flex min-h-12 flex-col items-center justify-center rounded-[var(--r-md)] border px-2 py-1.5 text-center transition-colors ${
                on ? "border-transparent bg-accent-tint text-on-tint" : "border-border hover:bg-surface-2"
              }`}
            >
              <span className="text-[14px] font-medium">{t(`memo.grade_${g}`)}</span>
              <span className={`text-[12px] ${on ? "" : "text-muted"}`}>{when(nextInterval(base, g))}</span>
            </button>
          );
        })}
      </div>
      {justGraded && entry.due != null && (
        <p className="mt-2 text-[13px] text-muted" role="status">
          {t("memo.nextReview", { when: when(daysUntil(entry.due)) })}
        </p>
      )}
    </div>
  );
}
