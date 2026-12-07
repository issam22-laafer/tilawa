import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { SearchField } from "@/components/ui/SearchField";
import * as Tabs from "@radix-ui/react-tabs";
import { TAB, TAB_LIST } from "@/components/ui/tabStyle";
import { Select, TextToggle } from "@/components/ui/Controls";
import { ROWS_GRID } from "@/features/quran/IndexRows";
import { DEFAULT_COLLECTION, useLibrary } from "@/features/library/store";
import { KhatmaPlanner } from "@/features/library/KhatmaPlanner";
import { getReciter, setReciter } from "@/features/player/engine";
import { reciterName } from "@/features/player/reciters";
import { usePlayer } from "@/features/player/store";
import { useChapters } from "@/lib/api/quran";
import { normalizeArabic } from "@/lib/arabic-normalize";
import { useNumber } from "@/lib/format";
import { buttonClass } from "@/components/ui/Button";
import { Bookmark, EyeOff, Headphones, History as HistoryIcon, NotebookPen, Plus, RotateCcw } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/ui/Page";
import { IconBadge } from "@/components/ui/IconBadge";
import { Fwd } from "@/components/ui/Fwd";

function useSurahName() {
  const { lang } = useNumber();
  const { data } = useChapters();
  return (s: number) => {
    const c = data?.[s - 1];
    return c ? (lang === "ar" ? c.name_arabic : c.name_simple) : String(s);
  };
}

function Bookmarks() {
  const { t } = useTranslation();
  const { n } = useNumber();
  const name = useSurahName();
  const lib = useLibrary();
  const [filter, setFilter] = useState<string>("all");
  const [newName, setNewName] = useState("");
  const label = (c: string) => (c === DEFAULT_COLLECTION ? t("library.general") : c);
  const list = filter === "all" ? lib.bookmarks : lib.bookmarks.filter((b) => b.collection === filter);

  return (
    <div className="py-4">
      {/* Collections only matter once something is saved; the empty state stays uncluttered. */}
      {lib.bookmarks.length > 0 && (
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <TextToggle<string>
          className="text-[14px]"
          label={t("library.collections")}
          value={filter}
          onChange={setFilter}
          options={[{ value: "all", label: t("quran.all") }, ...lib.collections.map((c) => ({ value: c, label: label(c) }))]}
        />
        <form
          className="flex items-baseline gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (newName.trim()) lib.addCollection(newName.trim());
            setNewName("");
          }}
        >
          <input
            className="input h-9 w-40 text-[14px]"
            placeholder={t("library.newCollection")}
            aria-label={t("library.newCollection")}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <button type="submit" className={buttonClass("secondary", "sm")}>
            <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
            {t("library.add")}
          </button>
        </form>
      </div>
      )}
      {list.length === 0 ? (
        <EmptyState icon={Bookmark} title={t("index.savedEmpty")} text={t("index.savedEmptyHint")} action={{ to: "/surah/1", label: t("library.openMushaf") }} />
      ) : (
        <ul className={`mt-4 ${ROWS_GRID}`}>
          {list.map((b) => {
            const [s, a] = b.key.split(":").map(Number);
            return (
              <li key={b.key} className="list-row items-center gap-3">
                <Link to={`/surah/${s}/${a}`} className="min-w-0 flex-1 truncate hover:text-accent">
                  <span className="whitespace-nowrap font-display text-[22px] font-bold">{name(s)}</span>
                  <span className="whitespace-nowrap text-[13px] text-muted"> · {n(a)}</span>
                </Link>
                <Select<string>
                  size="sm"
                  className="!w-32 shrink-0"
                  label={t("library.collections")}
                  value={b.collection}
                  onChange={(v) => lib.setBookmarkCollection(b.key, v)}
                  options={lib.collections.map((c) => ({ value: c, label: label(c) }))}
                />
                <button type="button" className={buttonClass("ghost", "sm", "text-muted")} onClick={() => lib.toggleBookmark(b.key)}>
                  {t("common.remove")}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Notes() {
  const { t } = useTranslation();
  const { n } = useNumber();
  const name = useSurahName();
  const notes = useLibrary((s) => s.notes);
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const nq = normalizeArabic(q);
    return Object.values(notes)
      .filter((x) => !nq || normalizeArabic(x.text).includes(nq))
      .sort((a, b) => b.at - a.at);
  }, [notes, q]);

  return (
    <div className="py-4">
      <SearchField className="max-w-[520px]" label={t("library.searchNotes")} value={q} onValueChange={setQ} />
      {list.length === 0 ? (
        <EmptyState icon={NotebookPen} title={t("library.noNotesTitle")} text={t("library.noNotes")} action={{ to: "/surah/1", label: t("library.openMushaf") }} />
      ) : (
        <ul className="mt-4">
          {list.map((x) => {
            const [s, a] = x.key.split(":").map(Number);
            return (
              <li key={x.key} className="list-row block">
                <Link to={`/surah/${s}/${a}`} className="text-[14px] text-muted hover:text-accent">
                  {name(s)} · {n(a)}
                </Link>
                <p className="mt-1 whitespace-pre-line leading-[1.8]">{x.text}</p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function History() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const name = useSurahName();
  const history = useLibrary((s) => s.history);
  const fmt = new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  if (!history.length) return <EmptyState icon={HistoryIcon} title={t("library.noHistory")} action={{ to: "/quran", label: t("library.openMushaf") }} />;
  return (
    <ul className={`py-4 ${ROWS_GRID}`}>
      {history.map((h) => (
        <li key={h.surah}>
          <Link to={`/surah/${h.surah}/${h.ayah}`} className="group list-row list-row-link justify-between">
            <span>
              <span className="list-title group-hover:text-accent">{name(h.surah)}</span>
              <span className="text-[13px] text-muted"> · {n(h.ayah)}</span>
            </span>
            <span className="text-[13px] text-muted">{fmt.format(h.at)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Ayahs marked "تحتاج مراجعة" in memorization mode, newest first; each opens the reader there in that mode. */
function Review() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const name = useSurahName();
  const review = useLibrary((s) => s.review);
  const setReview = useLibrary((s) => s.setReview);
  const items = Object.entries(review)
    .filter(([, v]) => v.state === "review")
    .sort((a, b) => b[1].at - a[1].at);
  const fmt = new Intl.DateTimeFormat(lang, { day: "numeric", month: "long" });
  if (!items.length)
    return <EmptyState icon={RotateCcw} title={t("memo.reviewEmpty")} text={t("memo.reviewEmptyHint")} action={{ to: "/continue?memo=1", label: t("memo.openMemo") }} />;
  return (
    <ul className={`py-4 ${ROWS_GRID}`}>
      {items.map(([key, v]) => {
        const [s, a] = key.split(":").map(Number);
        return (
          <li key={key} className="list-row items-center justify-between">
            <Link to={`/surah/${s}/${a}?memo=1`} className="group min-w-0 flex-1">
              <span className="list-title group-hover:text-accent">{name(s)}</span>
              <span className="text-[13px] text-muted"> · {n(a)}</span>
              <span className="block text-[13px] text-muted">{fmt.format(v.at)}</span>
            </Link>
            <button type="button" className={buttonClass("ghost", "sm", "text-muted")} onClick={() => setReview(key, "ok")}>
              {t("memo.ok")}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function Reciters() {
  const { t } = useTranslation();
  const { lang } = useNumber();
  const favs = useLibrary((s) => s.favoriteReciters);
  const toggleFav = useLibrary((s) => s.toggleFavoriteReciter);
  const current = usePlayer((s) => s.reciterId);
  if (!favs.length)
    return (
      <EmptyState icon={Headphones} title={t("library.noRecitersTitle")} text={t("library.noReciters")} action={{ to: "/listen", label: t("nav.listen") }} />
    );
  return (
    <ul className={`py-4 ${ROWS_GRID}`}>
      {favs.map((id) => {
        const r = getReciter(id);
        return (
          <li key={id} className="list-row justify-between gap-3">
            <span className={id === current ? "text-accent" : ""}>{reciterName(r, lang)}</span>
            <span className="flex items-center gap-2 text-[13px]">
              {id !== current && (
                <button type="button" className={buttonClass("secondary", "sm")} onClick={() => setReciter(id, r)}>
                  {t("library.useReciter")}
                </button>
              )}
              <button type="button" className={buttonClass("ghost", "sm", "text-muted")} onClick={() => toggleFav(id)}>
                {t("common.remove")}
              </button>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export default function Library() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") ?? "saved";
  const tabsRef = useRef<HTMLDivElement>(null);
  // Keep the selected tab visible when the row scrolls on narrow screens.
  const updateFade = () => {
    const el = tabsRef.current;
    if (el) el.dataset.end = String(Math.abs(el.scrollLeft) + el.clientWidth >= el.scrollWidth - 2);
  };
  useEffect(() => {
    tabsRef.current?.querySelector<HTMLElement>("[data-state=active]")?.scrollIntoView({ block: "nearest", inline: "nearest" });
    updateFade();
  }, [tab]);

  return (
    <section className="page">
      <title>{`${t("nav.library")} | ${t("site.name")}`}</title>
      <PageHeader title={<>{t("nav.library")}</>} subtitle={t("library.localOnly")} />

      <Tabs.Root value={tab} onValueChange={(v) => setParams({ tab: v }, { replace: true })} className="mt-8">
        <Tabs.List ref={tabsRef} onScroll={updateFade} className={TAB_LIST} aria-label={t("nav.library")}>
          {(["saved", "notes", "history", "review", "reciters", "khatma"] as const).map((v) => (
            <Tabs.Trigger key={v} value={v} className={TAB}>
              {t(`library.${v}`)}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        <Tabs.Content value="saved" className="outline-none">
          <Bookmarks />
        </Tabs.Content>
        <Tabs.Content value="notes" className="outline-none">
          <Notes />
        </Tabs.Content>
        <Tabs.Content value="history" className="outline-none">
          <History />
        </Tabs.Content>
        <Tabs.Content value="reciters" className="outline-none">
          <Reciters />
        </Tabs.Content>
        <Tabs.Content value="review" className="outline-none">
          <Review />
        </Tabs.Content>
        <Tabs.Content value="khatma" className="outline-none">
          <KhatmaPlanner />
          {/* Memorization has its own mode now: one card that opens it where you left off. */}
          <Link to="/continue?memo=1" data-section="adhkar" className="card press group mt-12 flex max-w-[640px] items-center gap-4 p-4 hover:bg-ink/[.03]">
            <IconBadge icon={EyeOff} />
            <span className="min-w-0 flex-1">
              <span className="block font-display text-[19px] font-bold group-hover:text-accent">{t("memo.title")}</span>
              <span className="block text-[14px] text-muted">{t("memo.onHint")}</span>
            </span>
            <Fwd />
          </Link>
        </Tabs.Content>
      </Tabs.Root>
    </section>
  );
}
