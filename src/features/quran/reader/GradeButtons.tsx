import { useTranslation } from "react-i18next";
import { X } from "lucide-react";
import { dueAt, type Grade } from "@/features/library/review";
import { gradeAyah, reviewKey, useReviewSession } from "@/features/library/reviewSession";
import { useLibrary } from "@/features/library/store";

const GRADES: Grade[] = ["missed", "hard", "good"];

/** The self-check in one line, for the mushaf: asked once the last hidden word of an ayah has been shown. */
export function GradeButtons({ verseKey: of, to, label, onDone }: { verseKey: string; /** Of Warsh: the last Hafs ayah it holds. */ to?: number; /** Which ayah, as it is numbered on the page. */ label: string; onDone: () => void }) {
  const { t } = useTranslation();
  const verseKey = useReviewSession((s) => reviewKey(s, of, to));
  const last = useLibrary((s) => {
    const e = s.review[verseKey];
    return e && e.at >= dueAt(0) ? e.last : null;
  });
  return (
    <div className="flex w-full items-center gap-1 font-ui" role="group" aria-label={`${t("memo.gradeLabel")} ${label}`}>
      <span className="shrink-0 px-1 text-[14px] font-medium tabular-nums text-text-2">{label}</span>
      <div className="grid min-w-0 flex-1 grid-cols-3 gap-[2px]">
        {GRADES.map((g) => (
          <button
            key={g}
            type="button"
            aria-pressed={last === g}
            onClick={() => {
              gradeAyah(verseKey, g);
              onDone();
            }}
            className={`press flex h-11 min-w-0 items-center justify-center rounded-[var(--r-sm)] px-1 text-[14px] font-medium first:rounded-s-full last:rounded-e-full ${last === g ? "bg-accent text-on-accent" : "bg-accent-tint text-on-tint"}`}
          >
            <span className="truncate">{t(`memo.grade_${g}`)}</span>
          </button>
        ))}
      </div>
      <button type="button" onClick={onDone} aria-label={t("common.close")} className="press inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-text-2">
        <X size={20} />
      </button>
    </div>
  );
}
