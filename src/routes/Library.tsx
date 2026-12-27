import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import * as Menu from "@/components/ui/dropdown";
import { Bookmark, Headphones, ScrollText, History as HistoryIcon, ListTodo, MoreHorizontal, NotebookPen, RotateCcw, Target, Trash2, type LucideIcon } from "lucide-react";
import { SegmentedControl } from "@/components/ui/Controls";
import { Badge } from "@/components/ui/Display";
import { Button, buttonClass } from "@/components/ui/Button";
import { ConfirmSheet, Sheet } from "@/components/ui/Sheet";
import { MENU, MENU_ITEM_DANGER } from "@/components/ui/menuStyle";
import { ChipAction, FilterBar, SortMenu } from "@/components/ui/Filters";
import { SMALL_GRID, StatCard, TileCard } from "@/components/ui/Card";
import { EmptyState, GroupCaption, PageHeader, SectionHeader } from "@/components/ui/Page";
import { reviewState, useLibrary, type ReviewState } from "@/features/library/store";
import { useReviewSession } from "@/features/library/reviewSession";
import { HabitTracker } from "@/features/habits/HabitTracker";
import { habitsOn, isDone } from "@/features/habits/logic";
import { useHabits, useToday } from "@/features/habits/store";
import { KhatmaPlanner } from "@/features/library/KhatmaPlanner";
import { khatmaPercent, useKhatma } from "@/features/library/khatma";
import { useAyahNumbers } from "@/features/quran/reading";
import { ROWS_GRID } from "@/features/quran/IndexRows";
import { SavedEmpty, SavedList, collectionLabel, keyOrder, sortSaved, type SavedSort } from "@/features/quran/SavedRows";
import { useReaderUi } from "@/features/quran/reader/readerUi";
import { getReciter, setReciter, useDefaultReciterId } from "@/features/player/engine";
import { reciterName } from "@/features/player/reciters";
import { ReciterCard } from "@/features/player/ReciterCard";
import { useMp3Reciters } from "@/lib/api/mp3quran";
import { useChapters } from "@/lib/api/quran";
import { normalizeArabic } from "@/lib/arabic-normalize";
import { useNumber } from "@/lib/format";
import { Note } from "@/components/ui/Display";
import { useHadithBooks } from "@/features/hadith/api";
import { bookName } from "@/features/hadith/meta";
import { cleanText, hadithLead } from "@/features/hadith/parse";

/*
 * The Library uses the parts of every other page: PageHeader, an overview of tile cards (as on Adhkar) that
 * switches the part shown, a SectionHeader, FilterBar (search · chips · sort · summary), rows in ROWS_GRID,
 * GroupCaption for groups, and EmptyState. Each part keeps one colour, on its tile and through its content.
 */

function useSurahName() {
  const { lang } = useNumber();
  const { data } = useChapters();
  return (s: number) => {
    const c = data?.[s - 1];
    return c ? (lang === "ar" ? c.name_arabic : c.name_simple) : String(s);
  };
}

/** Saved hadiths, newest first: book · number, the start of the text, and a remove button. */
function SavedHadiths() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const saved = useLibrary((s) => s.savedHadith);
  const toggle = useLibrary((s) => s.toggleHadith);
  const books = useHadithBooks().data;
  if (!saved.length) return null;
  const title = (key: string) => {
    const b = books?.find((x) => x.key === key);
    return b ? bookName(b, lang) : key;
  };
  return (
    <section aria-labelledby="saved-hadith-h" data-section="hadith" className="mt-10">
      <h3 id="saved-hadith-h" className="mb-3 flex items-center gap-2 font-semibold text-text">
        <ScrollText size={18} strokeWidth={1.6} className="text-accent" aria-hidden="true" />
        {t("library.savedHadith")}
        <span className="text-[13px] font-normal text-text-2">({n(saved.length)})</span>
      </h3>
      <ul className="overflow-hidden rounded-[var(--r-lg)] border border-border bg-surface">
        {saved.map((h) => (
          <li key={h.key} className="flex items-start gap-1 border-b border-border last:border-b-0">
            <Link to={`/hadith/${h.book}/${h.number}`} className="min-w-0 flex-1 px-4 py-3 hover:bg-surface-2">
              <span className="block text-[13px] font-medium text-accent">
                {title(h.book)} {n(h.number)}
              </span>
              <span className="mt-1 line-clamp-2 block font-naskh text-[16px] leading-[1.9] text-text" lang="ar" dir="rtl">
                {hadithLead(cleanText(h.text))}
              </span>
            </Link>
            <button type="button" onClick={() => toggle(h)} aria-label={t("hadith.unsave")} className="m-1 grid size-11 shrink-0 place-items-center rounded-full text-text-3 hover:bg-surface-2 hover:text-danger">
              <Trash2 size={18} strokeWidth={1.6} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Saved() {
  const { t } = useTranslation();
  const { n } = useNumber();
  const lib = useLibrary();
  const name = useSurahName();
  const [collection, setCollection] = useState("all");
  const [sort, setSort] = useState<SavedSort>("newest");
  const [q, setQ] = useState("");
  const [newOpen, setNewOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [error, setError] = useState("");
  const label = (c: string) => collectionLabel(c, t("library.general"));
  const nq = normalizeArabic(q).toLowerCase();
  const list = sortSaved(
    lib.bookmarks
      .filter((b) => collection === "all" || b.collection === collection)
      .filter((b) => {
        if (!nq) return true;
        const s = Number(b.key.split(":")[0]);
        return b.key.includes(nq) || normalizeArabic(name(s)).toLowerCase().includes(nq) || normalizeArabic(lib.notes[b.key]?.text ?? "").toLowerCase().includes(nq);
      }),
    sort,
  );
  const create = () => {
    const v = newName.trim();
    if (!v) return setError(t("library.nameRequired"));
    if (v.length > 40) return setError(t("library.nameTooLong"));
    lib.addCollection(v);
    setCollection(v);
    setNewName("");
    setError("");
    setNewOpen(false);
  };
  const reset = () => {
    setQ("");
    setCollection("all");
    setSort("newest");
  };

  if (!lib.bookmarks.length) return lib.savedHadith.length ? null : <SavedEmpty />;
  return (
    <>
      <FilterBar
        search={{ value: q, onChange: setQ, label: t("library.searchSaved") }}
        summary={q || collection !== "all" || sort !== "newest" ? { text: [t("library.itemCount", { count: list.length, n: n(list.length) }), collection !== "all" ? label(collection) : null].filter(Boolean).join(" · "), onReset: reset } : null}
      >
        <SegmentedControl label={t("library.collections")} value={collection} onChange={setCollection} options={[{ value: "all", label: t("quran.all") }, ...lib.collections.map((c) => ({ value: c, label: label(c) }))]} />
        <ChipAction onClick={() => setNewOpen(true)}>{t("library.newCollection")}</ChipAction>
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
      <div className="mt-4">{list.length ? <SavedList items={list} /> : <p className="py-10 text-center text-text-2">{t("palette.noResults")}</p>}</div>

      <Sheet
        open={newOpen}
        onOpenChange={setNewOpen}
        variant="center"
        title={t("library.newCollection")}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setNewOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button variant="primary" onClick={create}>
              {t("common.save")}
            </Button>
          </div>
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            create();
          }}
        >
          <label htmlFor="col-name" className="block text-[14px] font-medium text-text-2">
            {t("library.collectionName")}
          </label>
          <input
            id="col-name"
            data-autofocus
            dir="auto"
            maxLength={60}
            className="input mt-2 w-full"
            value={newName}
            aria-invalid={!!error}
            aria-describedby="col-help"
            onChange={(e) => {
              setNewName(e.target.value);
              if (error && e.target.value.trim() && e.target.value.trim().length <= 40) setError("");
            }}
            onBlur={() => newName && newName.trim().length > 40 && setError(t("library.nameTooLong"))}
          />
          <p id="col-help" className={`mt-2 text-[14px] ${error ? "text-danger" : "text-text-3"}`}>
            {error || t("library.collectionHelp")}
          </p>
        </form>
      </Sheet>
    </>
  );
}

function Notes() {
  const { t } = useTranslation();
  const { n, lang, digits } = useNumber();
  const numbers = useAyahNumbers();
  const name = useSurahName();
  const navigate = useNavigate();
  const notes = useLibrary((s) => s.notes);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<"recent" | "mushaf">("recent");
  const all = Object.values(notes).filter((x) => x.text.trim());
  const list = useMemo(() => {
    const nq = normalizeArabic(q).toLowerCase();
    return all.filter((x) => !nq || normalizeArabic(x.text).toLowerCase().includes(nq)).sort((a, b) => (sort === "recent" ? b.at - a.at : keyOrder(a.key) - keyOrder(b.key)));
  }, [all, q, sort]);
  const fmt = new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", numberingSystem: digits });

  if (!all.length) return <EmptyState icon={NotebookPen} title={t("library.noNotesTitle")} text={t("library.noNotesHint")} action={{ to: "/quran", label: t("library.openQuran") }} />;
  return (
    <>
      <FilterBar search={{ value: q, onChange: setQ, label: t("library.searchNotes") }} summary={q ? { text: t("library.itemCount", { count: list.length, n: n(list.length) }), onReset: () => setQ("") } : null}>
        <SortMenu
          label={t("quran.sort")}
          value={sort}
          onChange={setSort}
          options={[
            { value: "recent", label: t("library.recentlyEdited") },
            { value: "mushaf", label: t("index.mushafOrder") },
          ]}
        />
      </FilterBar>
      <ul className={`mt-4 ${ROWS_GRID}`}>
        {list.map((x) => {
          const [s, a] = x.key.split(":").map(Number);
          return (
            <li key={x.key}>
              <button
                type="button"
                className="list-row list-row-link w-full items-start text-start"
                onClick={() => {
                  useReaderUi.getState().set({ noteKey: x.key });
                  navigate(`/surah/${s}/${a}`);
                }}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-medium text-text-2">
                    <bdi>
                      {name(s)}: {n(numbers.at(s, a))}
                    </bdi>
                  </span>
                  <span className="mt-1 line-clamp-2 text-[16px] leading-[1.6] text-text" dir="auto">
                    {x.text}
                  </span>
                  <span className="mt-1 block text-[13px] text-text-3">{fmt.format(x.at)}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function History() {
  const { t } = useTranslation();
  const { n, lang, digits, sep } = useNumber();
  const numbers = useAyahNumbers();
  const name = useSurahName();
  const history = useLibrary((s) => s.history);
  const [confirm, setConfirm] = useState(false);
  const time = new Intl.DateTimeFormat(lang, { hour: "2-digit", minute: "2-digit", numberingSystem: digits });
  const dayFmt = new Intl.DateTimeFormat(lang, { weekday: "long", day: "numeric", month: "long", numberingSystem: digits });
  const dayKey = (at: number) => new Date(at).toDateString();
  const today = new Date().toDateString();
  const yesterday = new Date(Date.now() - 86_400_000).toDateString();
  const groups = new Map<string, typeof history>();
  for (const h of history) groups.set(dayKey(h.at), [...(groups.get(dayKey(h.at)) ?? []), h]);

  if (!history.length) return <EmptyState icon={HistoryIcon} title={t("library.noHistory")} action={{ to: "/quran", label: t("library.openQuran") }} />;
  return (
    <>
      <FilterBar
        summary={{
          text: t("library.historyCount", { count: history.length, n: n(history.length) }),
          action: (
            <Button variant="danger" size="sm" icon={<Trash2 size={16} strokeWidth={1.5} />} onClick={() => setConfirm(true)}>
              {t("library.clearHistory")}
            </Button>
          ),
        }}
      />
      <div className="mt-4">
        {[...groups].map(([day, items]) => (
          <section key={day}>
            <GroupCaption>{day === today ? t("library.today") : day === yesterday ? t("library.yesterday") : dayFmt.format(items[0].at)}</GroupCaption>
            <ul className={ROWS_GRID}>
              {items.map((h) => (
                <li key={`${h.surah}-${h.at}`}>
                  <Link to={`/surah/${h.surah}/${h.ayah}`} className="list-row list-row-link">
                    <span className="list-num">{n(h.surah)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="list-title block truncate">{name(h.surah)}</span>
                      <span className="block text-[14px] text-text-2">
                        {t("quran.ayahN", { n: n(numbers.at(h.surah, h.ayah)) })}
                        {sep}
                        {time.format(h.at)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <ConfirmSheet
        open={confirm}
        onOpenChange={setConfirm}
        danger
        title={t("library.clearHistory")}
        confirmLabel={t("library.clearHistory")}
        onConfirm={() => {
          useLibrary.setState({ history: [] });
          setConfirm(false);
        }}
      >
        {t("library.clearHistoryConfirm")}
      </ConfirmSheet>
    </>
  );
}

/** Memorization review queue: counts, Start review, then the ayahs grouped by surah. */
function Review() {
  const { t } = useTranslation();
  const { n, lang, digits } = useNumber();
  const numbers = useAyahNumbers();
  const name = useSurahName();
  const review = useLibrary((s) => s.review);
  const setReview = useLibrary((s) => s.setReview);
  const startSession = useReviewSession((s) => s.start);
  const [filter, setFilter] = useState<"due" | "all" | "mastered">("due");
  const entries = Object.entries(review).map(([key, v]) => ({ key, v, state: reviewState(v) }));
  const count = (s: ReviewState) => entries.filter((e) => e.state === s).length;
  const due = entries.filter((e) => e.state === "due").sort((a, b) => keyOrder(a.key) - keyOrder(b.key));
  const shown = entries.filter((e) => filter === "all" || e.state === filter).sort((a, b) => keyOrder(a.key) - keyOrder(b.key));
  const fmt = new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", numberingSystem: digits });
  const bySurah = new Map<number, typeof shown>();
  for (const e of shown) {
    const s = Number(e.key.split(":")[0]);
    bySurah.set(s, [...(bySurah.get(s) ?? []), e]);
  }

  if (!entries.length) return <EmptyState icon={RotateCcw} title={t("memo.reviewEmpty")} text={t("memo.reviewEmptyHint")} action={{ to: "/continue?memo=1", label: t("memo.openMemo") }} />;
  const first = due[0]?.key.split(":");
  return (
    <>
      <div className="mt-6 grid grid-cols-3 gap-3">
        {(["due", "learning", "mastered"] as const).map((s) => (
          <StatCard key={s} value={n(count(s))} label={t(`memo.state_${s}`)} />
        ))}
      </div>
      {first && (
        <Link to={`/surah/${first[0]}/${first[1]}`} onClick={() => startSession(due.map((e) => e.key))} className={buttonClass("primary", "md", "mt-4")}>
          {t("memo.startReview", { count: due.length, n: n(due.length) })}
        </Link>
      )}
      <FilterBar summary={filter !== "due" ? { text: t("library.itemCount", { count: shown.length, n: n(shown.length) }), onReset: () => setFilter("due") } : null}>
        <SegmentedControl label={t("quran.filter")} value={filter} onChange={setFilter} options={(["all", "due", "mastered"] as const).map((f) => ({ value: f, label: t(`memo.filter_${f}`) }))} />
      </FilterBar>
      <div className="mt-4">
        {shown.length === 0 && <p className="py-10 text-center text-text-2">{t("memo.nothingHere")}</p>}
        {[...bySurah].map(([s, items]) => (
          <section key={s}>
            <GroupCaption>{name(s)}</GroupCaption>
            <ul className={ROWS_GRID}>
              {items.map(({ key, v, state }) => {
                const a = Number(key.split(":")[1]);
                return (
                  <li key={key} className="relative">
                    {/* One ayah: a session of one, so it is hidden, graded, and you come back here. */}
                    <Link to={`/surah/${s}/${a}`} onClick={() => startSession([key])} className="list-row list-row-link pe-14">
                      <span className="list-num">{n(numbers.at(s, a))}</span>
                      <span className="min-w-0 flex-1">
                        <span className="list-title block">
                          <bdi>
                            {name(s)}: {n(numbers.at(s, a))}
                          </bdi>
                        </span>
                        <span className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-text-3">
                          <Badge tone={state === "due" ? "accent" : "neutral"}>{t(`memo.state_${state}`)}</Badge>
                          {v.due && state !== "due" && <span className="tabular-nums">{fmt.format(v.due)}</span>}
                        </span>
                      </span>
                    </Link>
                    <Menu.Root>
                      <Menu.Trigger asChild>
                        <button type="button" aria-label={t("reader.actions")} className="absolute end-2 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-text-2 hover:bg-surface-2">
                          <MoreHorizontal size={20} strokeWidth={1.5} aria-hidden="true" />
                        </button>
                      </Menu.Trigger>
                      <Menu.Portal>
                        <Menu.Content align="end" sideOffset={4} className={MENU}>
                          <Menu.Item className={MENU_ITEM_DANGER} onSelect={() => setReview(key, null)}>
                            <Trash2 size={20} strokeWidth={1.5} aria-hidden="true" />
                            {t("memo.removeFromReview")}
                          </Menu.Item>
                        </Menu.Content>
                      </Menu.Portal>
                    </Menu.Root>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}

/** Favourite reciters: the same tile cards as Listen. */
function Reciters() {
  const { t } = useTranslation();
  const { lang } = useNumber();
  const favs = useLibrary((s) => s.favoriteReciters);
  const current = useDefaultReciterId();
  const library = useMp3Reciters(lang);
  if (!favs.length) return <EmptyState icon={Headphones} title={t("library.noRecitersTitle")} text={t("library.noReciters")} action={{ to: "/listen", label: t("library.browseReciters") }} />;
  // Library reciters (mp3quran) get the Listen card; curated ones a tile with "Use".
  const known = new Map((library.data ?? []).flatMap((r) => r.moshaf.map((m) => [m.id, r] as const)));
  const shownMp3 = new Set<number>();
  return (
    <ul className={`mt-6 ${ROWS_GRID}`}>
      {favs.map((id) => {
        const r = known.get(id);
        if (r) {
          if (shownMp3.has(r.id)) return null;
          shownMp3.add(r.id);
          return <ReciterCard key={id} r={r} />;
        }
        const rec = getReciter(id);
        const name = reciterName(rec, lang);
        return (
          <li key={id}>
            <button type="button" className="list-row list-row-link w-full text-start" onClick={() => id !== current && setReciter(id, rec)}>
              <span className="min-w-0 flex-1">
                <span className="list-title block truncate">{name}</span>
                <span className={`block text-[14px] ${id === current ? "text-accent" : "text-text-2"}`}>{id === current ? t("library.inUse") : t("library.useReciter")}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

const TAB_KEYS = ["saved", "notes", "history", "review", "khatma", "reciters", "habits"] as const;
type TabKey = (typeof TAB_KEYS)[number];
/** Each part's icon and colour: on its tile, its heading bar, its number circles and buttons. */
const PART: Record<TabKey, { icon: LucideIcon; hue: string }> = {
  saved: { icon: Bookmark, hue: "terra" },
  notes: { icon: NotebookPen, hue: "lapis" },
  history: { icon: HistoryIcon, hue: "teal" },
  review: { icon: RotateCcw, hue: "plum" },
  khatma: { icon: Target, hue: "green" },
  reciters: { icon: Headphones, hue: "honey" },
  habits: { icon: ListTodo, hue: "green" },
};

export default function Library() {
  const { t } = useTranslation();
  const { n } = useNumber();
  const [params, setParams] = useSearchParams();
  const tab = (TAB_KEYS as readonly string[]).includes(params.get("tab") ?? "") ? (params.get("tab") as TabKey) : "saved";
  const lib = useLibrary();
  const plan = useKhatma((s) => s.plan);
  const items = (count: number) => t("library.itemCount", { count, n: n(count) });
  const due = Object.values(lib.review).filter((v) => reviewState(v) === "due").length;
  const notes = Object.values(lib.notes).filter((x) => x.text.trim()).length;
  const { habits, log } = useHabits();
  const today = useToday();
  const habitsDue = habitsOn(habits, log, today);
  const habitsLeft = habitsDue.filter((h) => !isDone(log, today, h.id)).length;
  // What each tile says under its name: how much is in it, or what to do next.
  const meta: Record<TabKey, string> = {
    saved: items(lib.bookmarks.length + lib.savedHadith.length),
    notes: items(notes),
    history: t("library.historyCount", { count: lib.history.length, n: n(lib.history.length) }),
    review: due ? `${n(due)} ${t("memo.state_due")}` : items(Object.keys(lib.review).length),
    khatma: plan ? t("home.khatma", { p: n(khatmaPercent(plan)) }) : t("khatma.start"),
    reciters: items(lib.favoriteReciters.length),
    habits: !habits.length ? t("habits.homeStartHint") : habitsLeft ? t("habits.left", { count: habitsLeft, n: n(habitsLeft) }) : t(habitsDue.length ? "habits.allDone" : "habits.noneToday"),
  };

  const title = (k: TabKey) => t(k === "habits" ? "habits.title" : `library.${k}`);

  return (
    <section className="page mx-auto max-w-[var(--w-grid)]">
      <title>{`${t("nav.library")} · ${t("site.name")}`}</title>
      <meta name="robots" content="noindex" />
      <PageHeader title={t("nav.library")} subtitle={t("library.subtitle")} />

      {/* The overview: one tile per part, in its colour, with what is in it. Picks the part shown below
          (?tab= in the URL). They fit on a phone in two short rows of three and the habits across, so what is chosen shows below without scrolling. */}
      <nav aria-label={t("nav.library")} className="mt-4 md:mt-6">
        <ul className={`${SMALL_GRID} lg:grid-cols-7 max-md:[&_.ledger-cell]:min-h-[88px] max-lg:[&>:last-child]:col-span-full max-lg:[&>:last-child_.ledger-cell]:!min-h-0 max-lg:[&>:last-child_.ledger-cell]:!flex-row max-lg:[&>:last-child_.ledger-cell]:!items-center max-lg:[&>:last-child_.ledger-cell]:!justify-start`}>
          {TAB_KEYS.map((k) => (
            <TileCard
              key={k}
              compact
              icon={PART[k].icon}
              section={PART[k].hue}
              title={title(k)}
              meta={meta[k]}
              now={k === "review" && due > 0 && tab !== k}
              current={tab === k}
              onClick={() => setParams(k === "saved" ? {} : { tab: k }, { replace: true })}
            />
          ))}
        </ul>
      </nav>

      <div data-section={PART[tab].hue} className="mt-7 md:mt-12">
        <SectionHeader title={title(tab)} />
        <div role="region" aria-label={title(tab)} className="[&>*:first-child]:!mt-4">
        {tab === "saved" && (
          <>
            <Saved />
            <SavedHadiths />
          </>
        )}
        {tab === "notes" && <Notes />}
        {tab === "history" && <History />}
        {tab === "reciters" && <Reciters />}
        {tab === "review" && <Review />}
        {tab === "khatma" && (
          <div className="mt-3">
            <KhatmaPlanner />
          </div>
        )}
        {tab === "habits" && (
          <div>
            <HabitTracker />
          </div>
        )}
        </div>
      </div>

      {/* Privacy and the one way not to lose it all: worth a note, not fine print. */}
      <Note className="mt-12">
        {t("library.footnote")}{" "}
        <Link to="/settings#data" className="link">
          {t("library.backupLink")}
        </Link>
      </Note>
    </section>
  );
}
