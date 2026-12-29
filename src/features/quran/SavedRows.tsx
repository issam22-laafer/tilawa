import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import * as Menu from "@/components/ui/dropdown";
import { Bookmark, Check, FolderInput, MoreHorizontal, StickyNote, Trash2 } from "lucide-react";
import { DEFAULT_COLLECTION, useLibrary, type Bookmark as BM } from "@/features/library/store";
import { useChapters } from "@/lib/api/quran";
import { dateLang, useNumber } from "@/lib/format";
import { EmptyState } from "@/components/ui/Page";
import { Badge } from "@/components/ui/Display";
import { FilterBar, SortMenu } from "@/components/ui/Filters";
import { MENU, MENU_ITEM, MENU_ITEM_DANGER, MENU_SEPARATOR } from "@/components/ui/menuStyle";
import { toast } from "@/components/ui/Toast";
import { useMore } from "@/components/ui/useMore";
import { ROWS_GRID } from "./IndexRows";
import { useReadingAyah } from "./reading";
import { withSigns } from "./Signs";

export const keyOrder = (k: string) => k.split(":").map(Number).reduce((s, a) => s * 1000 + a);
export type SavedSort = "newest" | "mushaf";
export const sortSaved = (list: BM[], sort: SavedSort) => [...list].sort((x, y) => (sort === "newest" ? y.at - x.at : keyOrder(x.key) - keyOrder(y.key)));

/** The ayah's opening words, ending at a whole word with "…" (list previews only). */
function opening(text: string, max = 60) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" "))} …`;
}

export const collectionLabel = (c: string, general: string) => (c === DEFAULT_COLLECTION ? general : c);

/** One saved ayah as a row card: reference, opening words in the Quran font, note line, date, ⋯ (move, remove). */
function SavedRow({ b }: { b: BM }) {
  const { t } = useTranslation();
  const { n, lang, digits } = useNumber();
  const { data: chapters } = useChapters();
  const lib = useLibrary();
  const verse = useReadingAyah(b.key);
  const note = lib.notes[b.key];
  const [s, a] = b.key.split(":").map(Number);
  const ch = chapters?.[s - 1];
  const date = new Intl.DateTimeFormat(dateLang(lang), { day: "numeric", month: "short", numberingSystem: digits }).format(b.at);
  const label = (c: string) => collectionLabel(c, t("library.general"));
  const remove = () => {
    lib.toggleBookmark(b.key);
    toast(t("library.removed"), { action: { label: t("common.undo"), run: () => lib.putBack({ bookmark: b }) } });
  };
  return (
    <li className="relative">
      <Link to={`/surah/${s}/${a}`} className="list-row list-row-link items-start pe-14">
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2 text-[14px] font-medium text-text-2">
            <bdi>
              {ch ? (lang === "ar" ? ch.name_arabic : ch.name_simple) : n(s)}: {n(verse.data?.ayah ?? a)}
            </bdi>
            {b.collection !== DEFAULT_COLLECTION && <Badge tone="neutral" className="max-w-full !shrink"><span className="truncate">{label(b.collection)}</span></Badge>}
            {note && <StickyNote size={14} strokeWidth={1.5} className="text-text-3" aria-label={t("reader.note")} />}
          </span>
          <span className="mt-1 block font-quran text-[20px] leading-[1.9] text-text" style={{ fontFamily: verse.data?.family }} lang="ar" dir="rtl">
            {verse.data ? withSigns(opening(verse.data.text)) : " "}
          </span>
          {note && (
            <span className="block truncate text-[14px] text-text-2" dir="auto">
              {note.text}
            </span>
          )}
          <span className="block text-[13px] text-text-3">{date}</span>
        </span>
      </Link>
      <Menu.Root>
        <Menu.Trigger asChild>
          <button type="button" aria-label={t("reader.actions")} className="absolute end-2 top-2 inline-flex h-11 w-11 items-center justify-center rounded-full text-text-2 hover:bg-surface-2">
            <MoreHorizontal size={20} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Content align="end" sideOffset={4} className={MENU}>
            {lib.collections.length > 1 && (
              <>
                <p className="flex items-center gap-2 px-3 pt-2 pb-1 text-[13px] font-medium text-text-3">
                  <FolderInput size={14} strokeWidth={1.5} aria-hidden="true" />
                  {t("library.moveTo")}
                </p>
                <Menu.RadioGroup value={b.collection} onValueChange={(v) => lib.setBookmarkCollection(b.key, v)}>
                  {lib.collections.map((c) => (
                    <Menu.RadioItem key={c} value={c} className={MENU_ITEM}>
                      <span className="flex-1">{label(c)}</span>
                      <Menu.ItemIndicator>
                        <Check size={18} strokeWidth={2} className="!text-accent" aria-hidden="true" />
                      </Menu.ItemIndicator>
                    </Menu.RadioItem>
                  ))}
                </Menu.RadioGroup>
                <Menu.Separator className={MENU_SEPARATOR} />
              </>
            )}
            <Menu.Item className={MENU_ITEM_DANGER} onSelect={remove}>
              <Trash2 size={20} strokeWidth={1.5} aria-hidden="true" />
              {t("common.remove")}
            </Menu.Item>
          </Menu.Content>
        </Menu.Portal>
      </Menu.Root>
    </li>
  );
}

/** The saved-ayah list (row cards), shared by the Quran index and the Library. */
export function SavedList({ items, view = "" }: { items: BM[]; /** Which list it is: another one starts from its beginning. */ view?: string }) {
  const { count, more } = useMore(items.length, view);
  return (
    <>
      <ul className={ROWS_GRID}>
        {items.slice(0, count).map((b) => (
          <SavedRow key={b.key} b={b} />
        ))}
      </ul>
      {more}
    </>
  );
}

export function SavedEmpty() {
  const { t } = useTranslation();
  return <EmptyState icon={Bookmark} title={t("library.savedEmptyTitle")} text={t("library.savedEmptyHint")} action={{ to: "/surah/1", label: t("index.openFatiha") }} />;
}

/** Quran index › Saved: the same filter bar (sort) and the same rows as the Library. */
export function SavedRows() {
  const { t } = useTranslation();
  const bookmarks = useLibrary((s) => s.bookmarks);
  const [sort, setSort] = useState<SavedSort>("newest");
  if (!bookmarks.length) return <SavedEmpty />;
  return (
    <>
      <FilterBar className="!mt-1 mb-4">
        <SortMenu
          label={t("quran.sort")}
          value={sort}
          onChange={setSort}
          options={[
            { value: "newest", label: t("library.newest") },
            { value: "mushaf", label: t("index.mushafOrder") },
          ]}
        />
      </FilterBar>
      <SavedList items={sortSaved(bookmarks, sort)} />
    </>
  );
}
