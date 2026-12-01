import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useLibrary } from "@/features/library/store";
import { useChapters } from "@/lib/api/quran";
import { useNumber } from "@/lib/format";
import { ROWS_GRID } from "./IndexRows";
import { EmptyState } from "@/components/ui/Page";
import { Bookmark } from "lucide-react";

export function SavedRows({ collection }: { collection?: string }) {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const bookmarks = useLibrary((s) => s.bookmarks);
  const notes = useLibrary((s) => s.notes);
  const { data: chapters } = useChapters();
  const list = collection ? bookmarks.filter((b) => b.collection === collection) : bookmarks;

  if (list.length === 0)
    return (
      <EmptyState icon={Bookmark} title={t("index.savedEmpty")} text={t("index.savedEmptyHint")} action={{ to: "/surah/1", label: t("library.openMushaf") }} />
    );

  return (
    <ul className={ROWS_GRID}>
      {list.map((b) => {
        const [s, a] = b.key.split(":").map(Number);
        const ch = chapters?.[s - 1];
        return (
          <li key={b.key}>
            <Link to={`/surah/${s}/${a}`} className="group flex items-baseline gap-4 border-b border-rule py-4">
              <span className="min-w-0 flex-1">
                <span className="block font-display text-[23px] font-bold group-hover:text-accent">
                  {ch ? (lang === "ar" ? ch.name_arabic : ch.name_simple) : n(s)}
                </span>
                {notes[b.key] && <span className="block truncate text-[13px] text-muted">{notes[b.key].text}</span>}
              </span>
              <span className="text-[13px] text-muted">{t("reader.ayahN", { n: n(a) })}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
