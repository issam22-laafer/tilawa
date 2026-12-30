import { useMemo, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { BookOpen, BookOpenText, ChevronLeft, ChevronRight, TextSearch } from "lucide-react";
import { FilterBar, SortMenu } from "@/components/ui/Filters";
import * as Tabs from "@radix-ui/react-tabs";
import { TAB, TAB_LIST } from "@/components/ui/tabStyle";
import { SegmentedControl } from "@/components/ui/Controls";
import { PageHeader } from "@/components/ui/Page";
import { Button, buttonClass } from "@/components/ui/Button";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";
import { useLibrary } from "@/features/library/store";
import { JuzRows, RowsSkeleton, SurahRows } from "@/features/quran/IndexRows";
import { useAyahNumbers, useJuzParts } from "@/features/quran/reading";
import { SavedRows } from "@/features/quran/SavedRows";
import { useChapters, type Chapter } from "@/lib/api/quran";
import { normalizeArabic } from "@/lib/arabic-normalize";
import { useSearchItems } from "@/features/search/useSearchItems";
import { useNumber } from "@/lib/format";
import { useDebounced } from "@/lib/useDebounced";

type Order = "mushaf" | "revelation" | "length" | "length-asc";
const ORDERS: Order[] = ["mushaf", "revelation", "length", "length-asc"];

/** Latin surah-name key: "Al-Baqarah", "al baqarah", "baqara" all reduce to a comparable stem. */
const latinKey = (s: string) =>
  s
    .toLowerCase()
    .replace(/^(al|an|ar|as|at|ad|adh|az|ash)[\s-]+/, "")
    .replace(/[\s'’-]/g, "");

function matches(c: Chapter, raw: string) {
  const nq = normalizeArabic(raw).trim();
  if (!nq) return true;
  const digits = nq.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  if (/^\d+$/.test(digits)) return String(c.id) === digits;
  if (/[ء-ي]/.test(nq)) return normalizeArabic(c.name_arabic).includes(nq.replace(/^سورة\s*/, ""));
  const k = latinKey(nq);
  return k.length > 0 && latinKey(c.name_simple).includes(k);
}

export default function QuranIndex() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  // ?tab=juz is accepted as an alias of juzs.
  const tab = ({ juz: "juzs" } as Record<string, string>)[params.get("tab") ?? ""] ?? params.get("tab") ?? "surahs";
  const chapters = useChapters();
  const juzs = useJuzParts();
  const numbers = useAyahNumbers();
  const progress = useLibrary((s) => s.progress);
  const bookmarks = useLibrary((s) => s.bookmarks);
  const lastRead = useLibrary((s) => s.readingMark ?? s.lastRead);
  const { n, lang } = useNumber();
  const [q, type] = useState(params.get("q") ?? "");
  // In the address, so that Back from a surah finds the same list.
  const setQ = (v: string) => {
    type(v);
    setParam("q", v || null);
  };
  const dq = useDebounced(q, 150);
  // Filters live in the URL (?type=meccan|medinan, ?order=revelation|length|length-asc): they survive Back and can be shared.
  const place = ({ meccan: "makkah", medinan: "madinah" } as Record<string, "makkah" | "madinah" | undefined>)[params.get("type") ?? ""] ?? "all";
  const order: Order = (ORDERS as string[]).includes(params.get("order") ?? "") ? (params.get("order") as Order) : "mushaf";
  const setParam = (key: string, value: string | null) => {
    const p = new URLSearchParams(params);
    if (value) p.set(key, value);
    else p.delete(key);
    setParams(p, { replace: true, state: { keepScroll: true } });
  };
  const setPlace = (v: "all" | "makkah" | "madinah") => setParam("type", v === "all" ? null : v === "makkah" ? "meccan" : "medinan");
  const setOrder = (v: Order) => setParam("order", v === "mushaf" ? null : v);
  const reset = () => {
    const p = new URLSearchParams(params);
    p.delete("type");
    p.delete("order");
    p.delete("q");
    setParams(p, { replace: true });
    type("");
  };

  const saved = useMemo(() => new Set(bookmarks.map((b) => Number(b.key.split(":")[0]))), [bookmarks]);

  const list = useMemo(() => {
    const sorters: Record<Order, (a: Chapter, b: Chapter) => number> = {
      mushaf: (a, b) => a.id - b.id,
      revelation: (a, b) => a.revelation_order - b.revelation_order,
      length: (a, b) => numbers.count(b.id, b.verses_count) - numbers.count(a.id, a.verses_count),
      "length-asc": (a, b) => numbers.count(a.id, a.verses_count) - numbers.count(b.id, b.verses_count),
    };
    return (chapters.data ?? [])
      .filter((c) => place === "all" || c.revelation_place === place)
      .filter((c) => matches(c, dq))
      .sort(sorters[order]);
  }, [chapters.data, dq, place, order, numbers]);

  // "2:255", "البقرة 255" or "جزء 3": that place, before the list.
  const found = useSearchItems(dq, "").find((x) => x.group === "ayah" || ((x.group === "juzs" || x.id.startsWith("m-")) && !/^[\d٠-٩]+$/.test(dq.trim())));

  const textQuery = !found && dq.trim() && !/^[\d٠-٩]+$/.test(dq.trim()) ? dq.trim() : "";
  const orderLabel = (o: Order) => t(`index.order_${o}`);
  const filtered = place !== "all" || order !== "mushaf";
  const lastCh = lastRead ? chapters.data?.[lastRead.surah - 1] : undefined;
  const Chevron = lang === "ar" ? ChevronLeft : ChevronRight;

  // Old links (?mode=text&q=…) open the search page, which owns the Quran text search.
  if (params.get("mode") === "text") return <Navigate to={`/search?q=${encodeURIComponent(params.get("q") ?? "")}`} replace />;

  return (
    <section className="page mx-auto max-w-[var(--w-grid)]">
      <title>{`${t("nav.quranFull")} · ${t("quran.titleTail")} · ${t("site.name")}`}</title>
      <meta name="description" content={t("quran.metaDescription")} />
      <PageHeader
        title={t("nav.quranFull")}
        subtitle={t("quran.subtitle", { s: n(114), j: n(30), p: n(604) })}
        actions={
          lastRead &&
          lastCh && (
            <Link to="/continue" className="press group flex items-center gap-4 border-s-2 border-accent ps-4 sm:min-w-[260px]">
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold text-accent">{t("home.continueShort")}</span>
                <span className="block truncate font-display text-[20px] font-bold leading-snug text-text group-hover:text-accent">
                  {t("quran.continueAt", { surah: lang === "ar" ? lastCh.name_arabic : lastCh.name_simple, ayah: n(numbers.at(lastRead.surah, lastRead.ayah)) })}
                </span>
              </span>
              <Chevron size={20} strokeWidth={1.5} className="shrink-0 text-text-2 group-hover:text-accent" aria-hidden="true" />
            </Link>
          )
        }
      />

      {/* The same text as a book: opens where the reader stopped. */}
      <Link to="/mushaf" className="press group mb-6 flex min-h-16 items-center gap-4 rounded-[var(--r-lg)] border border-border bg-surface px-4 py-3 hover:border-accent">
        <BookOpenText size={24} strokeWidth={1.5} className="shrink-0 text-accent" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block text-[16px] font-semibold text-text group-hover:text-accent">{t("mushaf.title")}</span>
          <span className="block text-[14px] leading-snug text-text-2">{t("mushaf.subtitle")}</span>
        </span>
        <Chevron size={20} strokeWidth={1.5} className="shrink-0 text-text-2 group-hover:text-accent" aria-hidden="true" />
      </Link>

      <FilterBar
        view={
          <Tabs.Root value={tab} onValueChange={(v) => setParam("tab", v === "surahs" ? null : v)}>
            <Tabs.List className={TAB_LIST} aria-label={t("nav.quran")}>
              <Tabs.Trigger value="surahs" className={TAB}>
                {t("index.surahs")}
              </Tabs.Trigger>
              <Tabs.Trigger value="juzs" className={TAB}>
                {t("index.juzs")}
              </Tabs.Trigger>
              <Tabs.Trigger value="saved" className={TAB}>
                {t("index.saved")}
                {bookmarks.length > 0 && <span className="font-ui text-[14px] font-normal text-text-2">{n(bookmarks.length)}</span>}
              </Tabs.Trigger>
            </Tabs.List>
          </Tabs.Root>
        }
        search={{ value: q, onChange: setQ, label: t("quran.searchSurah"), onFocus: () => tab !== "surahs" && setParam("tab", null), onRecite: () => {} }}
        summary={tab === "surahs" && chapters.data && !found && (filtered || dq) ? { text: t("quran.surahCount", { count: list.length, n: n(list.length) }), onReset: reset } : null}
      >
        {tab === "surahs" && (
          <>
            <SegmentedControl
              label={t("quran.filter")}
              value={place}
              onChange={setPlace}
              options={[
                { value: "all", label: t("quran.all") },
                { value: "makkah", label: t("index.makkah") },
                { value: "madinah", label: t("index.madinah") },
              ]}
            />
            <SortMenu label={t("quran.sort")} value={order} onChange={setOrder} options={ORDERS.map((o) => ({ value: o, label: orderLabel(o) }))} />
          </>
        )}
      </FilterBar>

      {tab === "surahs" && (
        <div className="pt-3">
          {chapters.isPending && <RowsSkeleton count={12} />}
          {chapters.isError && <LoadErrorOrOffline onRetry={() => chapters.refetch()} />}
          {found && (
            <Link to={found.to} className="press mb-3 flex min-h-14 items-center gap-4 rounded-[var(--r-lg)] bg-accent-tint px-4 text-[17px] font-medium text-on-tint">
              <BookOpen size={20} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
              <span className="min-w-0 flex-1">{found.title}</span>
            </Link>
          )}
          {chapters.data && list.length === 0 && !found && (
            <div className="py-10 text-center">
              <p className="text-text">{t("quran.noMatch", { q: dq })}</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {textQuery && (
                  <Link to={`/search?q=${encodeURIComponent(textQuery)}`} className={buttonClass("primary", "sm")}>
                    {t("quran.searchTextInstead")}
                  </Link>
                )}
                <Button variant="ghost" size="sm" onClick={() => setQ("")}>
                  {t("quran.clearFilter")}
                </Button>
              </div>
            </div>
          )}
          {chapters.data && <SurahRows chapters={list} progress={progress} saved={saved} order={order} />}
          {textQuery && list.length > 0 && (
            <Link to={`/search?q=${encodeURIComponent(textQuery)}`} className="press flex min-h-14 items-center gap-3 border-b border-border px-1 text-[15px] text-accent hover:bg-surface-2/70">
              <TextSearch size={20} strokeWidth={1.5} aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate">{t("quran.searchInText", { q: textQuery })}</span>
              <Chevron size={18} strokeWidth={1.5} aria-hidden="true" />
            </Link>
          )}
        </div>
      )}
      {tab === "juzs" && (
        <div className="pt-3">
          {(juzs.isPending || chapters.isPending) && <RowsSkeleton count={12} />}
          {(juzs.isError || chapters.isError) && (
            <LoadErrorOrOffline
              onRetry={() => {
                void juzs.refetch();
                void chapters.refetch();
              }}
            />
          )}
          {juzs.data && chapters.data && <JuzRows juzs={juzs.data} chapters={chapters.data} progress={progress} />}
        </div>
      )}
      {tab === "saved" && (
        <div className="pt-3">
          <SavedRows />
        </div>
      )}
    </section>
  );
}
