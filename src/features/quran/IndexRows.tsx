import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Bookmark } from "lucide-react";
import type { Chapter, Juz } from "@/lib/api/quran";
import { useNumber } from "@/lib/format";

export const ROWS_GRID = "grid gap-x-12 [grid-template-columns:repeat(auto-fill,minmax(min(300px,100%),1fr))]";

function Row({
  to,
  num,
  title,
  sub,
  meta,
  metaAccent,
  saved,
  savedLabel,
}: {
  to: string;
  num: string;
  title: string;
  sub: string;
  meta: string;
  metaAccent?: boolean;
  saved?: boolean;
  savedLabel?: string;
}) {
  return (
    <li>
      <Link to={to} className="group -mx-2 flex items-baseline gap-4 rounded-[6px] border-b border-rule px-2 py-4 hover:bg-ink/[.04]">
        <span className="w-7 shrink-0 text-[14px] text-muted tabular-nums">{num}</span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2 font-display text-[23px] font-bold leading-snug group-hover:text-accent">
            {title}
            {saved && <Bookmark size={14} strokeWidth={1.6} className="text-muted" aria-label={savedLabel} />}
          </span>
          <span className="block truncate text-[13px] text-muted">{sub}</span>
        </span>
        <span className={`shrink-0 text-end text-[13px] ${metaAccent ? "text-accent" : "text-muted"}`}>{meta}</span>
      </Link>
    </li>
  );
}

export function SurahRows({
  chapters,
  progress,
  saved,
}: {
  chapters: Chapter[];
  progress?: Record<number, number>;
  saved?: Set<number>;
}) {
  const { t } = useTranslation();
  const { n, progress: ofTotal } = useNumber();
  return (
    <ul className={ROWS_GRID}>
      {chapters.map((c) => {
        const read = progress?.[c.id];
        const partial = read && read < c.verses_count;
        return (
          <Row
            key={c.id}
            to={partial ? `/surah/${c.id}/${read}` : `/surah/${c.id}`}
            num={n(c.id)}
            title={c.name_arabic}
            sub={c.name_simple}
            saved={saved?.has(c.id)}
            savedLabel={t("index.saved")}
            metaAccent={!!partial}
            meta={
              partial
                ? ofTotal(read, c.verses_count)
                : `${t("index.ayahs", { count: c.verses_count, n: n(c.verses_count) })} · ${t(`index.${c.revelation_place}`)}`
            }
          />
        );
      })}
    </ul>
  );
}

export function JuzRows({ juzs, chapters }: { juzs: Juz[]; chapters: Chapter[] }) {
  const { t } = useTranslation();
  const { n } = useNumber();
  return (
    <ul className={ROWS_GRID}>
      {juzs.map((j) => {
        const [s, range] = Object.entries(j.verse_mapping)[0];
        const ayah = Number(range.split("-")[0]);
        const ch = chapters[Number(s) - 1];
        return (
          <Row
            key={j.juz_number}
            to={`/juz/${j.juz_number}`}
            num={n(j.juz_number)}
            title={t("index.juzName", { n: n(j.juz_number) })}
            sub={t("index.juzFrom", { surah: ch?.name_arabic ?? s, ayah: n(ayah) })}
            meta={t("index.ayahs", { count: j.verses_count, n: n(j.verses_count) })}
          />
        );
      })}
    </ul>
  );
}

export function RowsSkeleton({ count = 12 }: { count?: number }) {
  return (
    <ul className={ROWS_GRID} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="flex items-center gap-4 border-b border-rule py-4">
          <span className="skeleton h-4 w-5" />
          <span className="flex-1 space-y-2">
            <span className="skeleton block h-6 w-24" />
            <span className="skeleton block h-3 w-16" />
          </span>
          <span className="skeleton h-3 w-20" />
        </li>
      ))}
    </ul>
  );
}
