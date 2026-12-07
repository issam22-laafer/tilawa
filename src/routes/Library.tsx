import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { ChevronLeft, ChevronRight, Headphones, History as HistoryIcon, MoreHorizontal, NotebookPen, RotateCcw, Trash2 } from "lucide-react";
import { SegmentedControl } from "@/components/ui/Controls";
import { Chip, ChipRow } from "@/components/ui/Chip";
import { Avatar, Badge } from "@/components/ui/Display";
import { Button, buttonClass } from "@/components/ui/Button";
import { ConfirmSheet, Sheet } from "@/components/ui/Sheet";
import { MENU, MENU_ITEM_DANGER } from "@/components/ui/menuStyle";
import { ChipAction, FilterBar, SortMenu } from "@/components/ui/Filters";
import { StatCard, TILE_GRID, TileCard } from "@/components/ui/Card";
import { EmptyState, GroupCaption, PageHeader } from "@/components/ui/Page";
import { useLibrary, type ReviewEntry } from "@/features/library/store";
import { KhatmaPlanner } from "@/features/library/KhatmaPlanner";
import { ROWS_GRID } from "@/features/quran/IndexRows";
import { SavedEmpty, SavedList, collectionLabel, keyOrder, sortSaved, type SavedSort } from "@/features/quran/SavedRows";
import { useReaderUi } from "@/features/quran/reader/readerUi";
import { getReciter, setReciter } from "@/features/player/engine";
import { reciterName } from "@/features/player/reciters";
import { usePlayer } from "@/features/player/store";
import { ReciterCard } from "@/features/player/ReciterCard";
import { useMp3Reciters } from "@/lib/api/mp3quran";
import { useChapters } from "@/lib/api/quran";
import { normalizeArabic } from "@/lib/arabic-normalize";
import { useNumber } from "@/lib/format";

/*
 * The Library uses exactly the parts of every other list page: PageHeader, the view switch
 * (SegmentedControl), FilterBar (search · chips · sort · summary), row cards in ROWS_GRID, tile cards in
 * TILE_GRID, GroupCaption for groups, and EmptyState.
 */

function useSurahName() {
  const { lang } = useNumber();
  const { data } = useChapters();
  return (s: number) => {
    const c = data?.[s - 1];
    return c ? (lang === "ar" ? c.name_arabic : c.name_simple) : String(s);
  };
}

function useChevron() {
  const { lang } = useNumber();
  return lang === "ar" ? ChevronLeft : ChevronRight;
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

  if (!lib.bookmarks.length) return <SavedEmpty />;
  return (
    <>
      <FilterBar
        search={{ value: q, onChange: setQ, label: t("library.searchSaved") }}
        summary={q || collection !== "all" || sort !== "newest" ? { text: [t("library.itemCount", { count: list.length, n: n(list.length) }), collection !== "all" ? label(collection) : null].filter(Boolean).join(" · "), onReset: reset } : null}
      >
        <ChipRow label={t("library.collections")}>
          <Chip role="radio" selected={collection === "all"} onClick={() => setCollection("all")} check={false}>
            {t("quran.all")}
          </Chip>
          {lib.collections.map((c) => (
            <Chip key={c} role="radio" selected={collection === c} onClick={() => setCollection(c)}>
              {label(c)}
            </Chip>
          ))}
        </ChipRow>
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
  const { n, lang } = useNumber();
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
  const fmt = new Intl.DateTimeFormat(lang, { day: "numeric", month: "short" });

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
                      {name(s)} · {n(s)}:{n(a)}
                    </bdi>
                  </span>
                  <span className="mt-1 line-clamp-2 text-[16px] leading-[1.6] text-text" dir="auto">
                    {x.text}
                  </span>
                  <span className="mt-1 block text-[12px] text-text-3">{fmt.format(x.at)}</span>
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
  const { n, lang } = useNumber();
  const name = useSurahName();
  const Chevron = useChevron();
  const history = useLibrary((s) => s.history);
  const [confirm, setConfirm] = useState(false);
  const time = new Intl.DateTimeFormat(lang, { hour: "2-digit", minute: "2-digit" });
  const dayFmt = new Intl.DateTimeFormat(lang, { weekday: "long", day: "numeric", month: "long" });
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
                        {t("quran.ayahN", { n: n(h.ayah) })} · {time.format(h.at)}
                      </span>
                    </span>
                    <Chevron size={20} strokeWidth={1.5} className="shrink-0 text-text-3" aria-hidden="true" />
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

type ReviewState = "due" | "learning" | "mastered";
function reviewState(v: ReviewEntry, now = Date.now()): ReviewState {
  if (v.state === "review" && (v.due == null || v.due <= now)) return "due";
  if (v.due != null && v.due <= now) return "due";
  if (v.state === "ok" && (v.interval ?? 0) >= 28) return "mastered";
  return "learning";
}

/** Memorization review queue: counts, Start review, then the ayahs grouped by surah. */
function Review() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const name = useSurahName();
  const review = useLibrary((s) => s.review);
  const setReview = useLibrary((s) => s.setReview);
  const [filter, setFilter] = useState<"due" | "all" | "mastered">("due");
  const entries = Object.entries(review).map(([key, v]) => ({ key, v, state: reviewState(v) }));
  const count = (s: ReviewState) => entries.filter((e) => e.state === s).length;
  const due = entries.filter((e) => e.state === "due").sort((a, b) => keyOrder(a.key) - keyOrder(b.key));
  const shown = entries.filter((e) => filter === "all" || e.state === filter).sort((a, b) => keyOrder(a.key) - keyOrder(b.key));
  const fmt = new Intl.DateTimeFormat(lang, { day: "numeric", month: "short" });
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
        <Link to={`/surah/${first[0]}/${first[1]}?memo=1`} className={buttonClass("primary", "md", "mt-4")}>
          {t("memo.startReview", { n: n(due.length) })}
        </Link>
      )}
      <FilterBar summary={filter !== "due" ? { text: t("library.itemCount", { count: shown.length, n: n(shown.length) }), onReset: () => setFilter("due") } : null}>
        <ChipRow label={t("quran.filter")}>
          {(["all", "due", "mastered"] as const).map((f) => (
            <Chip key={f} role="radio" selected={filter === f} onClick={() => setFilter(f)} check={f !== "all"}>
              {t(`memo.filter_${f}`)}
            </Chip>
          ))}
        </ChipRow>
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
                    <Link to={`/surah/${s}/${a}?memo=1`} className="list-row list-row-link pe-14">
                      <span className="list-num">{n(a)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="list-title block">
                          <bdi>
                            {name(s)} · {n(s)}:{n(a)}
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
  const current = usePlayer((s) => s.reciterId);
  const library = useMp3Reciters(lang);
  if (!favs.length) return <EmptyState icon={Headphones} title={t("library.noRecitersTitle")} text={t("library.noReciters")} action={{ to: "/listen", label: t("library.browseReciters") }} />;
  // Library reciters (mp3quran) get the Listen card; curated ones a tile with "Use".
  const known = new Map((library.data ?? []).flatMap((r) => r.moshaf.map((m) => [m.id, r] as const)));
  const shownMp3 = new Set<number>();
  return (
    <ul className={`mt-6 ${TILE_GRID}`}>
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
          <TileCard
            key={id}
            visual={<Avatar name={name} />}
            title={name}
            badge={id === current ? <Badge>{t("library.inUse")}</Badge> : null}
            meta={id === current ? undefined : t("library.useReciter")}
            onClick={() => id !== current && setReciter(id, rec)}
          />
        );
      })}
    </ul>
  );
}

const TAB_KEYS = ["saved", "notes", "history", "reciters", "review", "khatma"] as const;

export default function Library() {
  const { t } = useTranslation();
  const { n } = useNumber();
  const [params, setParams] = useSearchParams();
  const tab = (TAB_KEYS as readonly string[]).includes(params.get("tab") ?? "") ? (params.get("tab") as (typeof TAB_KEYS)[number]) : "saved";
  const lib = useLibrary();
  const counts: Partial<Record<(typeof TAB_KEYS)[number], number>> = {
    saved: lib.bookmarks.length,
    notes: Object.values(lib.notes).filter((x) => x.text.trim()).length,
    review: Object.values(lib.review).filter((v) => reviewState(v) === "due").length,
  };

  return (
    <section className="page mx-auto max-w-[var(--w-grid)]">
      <title>{`${t("nav.library")} | ${t("site.name")}`}</title>
      <PageHeader title={t("nav.library")} subtitle={t("library.subtitle")} />

      {/* The same view switch as the Quran index; it scrolls sideways on narrow screens. */}
      <div className="mt-6">
        <SegmentedControl
          label={t("nav.library")}
          value={tab}
          onChange={(v) => setParams(v === "saved" ? {} : { tab: v }, { replace: true })}
          options={TAB_KEYS.map((v) => ({ value: v, label: counts[v] ? `${t(`library.${v}`)} · ${n(counts[v]!)}` : t(`library.${v}`) }))}
        />
      </div>

      {/* Each section starts right under the view switch, as on the Quran index. */}
      <div role="region" aria-label={t(`library.${tab}`)} className="[&>*:first-child]:!mt-3">
        {tab === "saved" && <Saved />}
        {tab === "notes" && <Notes />}
        {tab === "history" && <History />}
        {tab === "reciters" && <Reciters />}
        {tab === "review" && <Review />}
        {tab === "khatma" && (
          <div className="mt-3">
            <KhatmaPlanner />
          </div>
        )}
      </div>

      <p className="mt-12 text-[13px] text-text-3">
        {t("library.footnote")}{" "}
        <Link to="/settings#data" className="link">
          {t("library.backupLink")}
        </Link>
      </p>
    </section>
  );
}
