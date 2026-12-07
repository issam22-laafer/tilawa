import { useMemo, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight, TextSearch } from "lucide-react";
import { FilterBar, SortMenu } from "@/components/ui/Filters";
import { Chip, ChipRow } from "@/components/ui/Chip";
import { SegmentedControl } from "@/components/ui/Controls";
import { PageHeader } from "@/components/ui/Page";
import { Button, buttonClass } from "@/components/ui/Button";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";
import { useLibrary } from "@/features/library/store";
import { JuzRows, RowsSkeleton, SurahRows } from "@/features/quran/IndexRows";
import { SavedRows } from "@/features/quran/SavedRows";
import { useChapters, useJuzs, type Chapter } from "@/lib/api/quran";
import { normalizeArabic } from "@/lib/arabic-normalize";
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
  const juzs = useJuzs();
  const progress = useLibrary((s) => s.progress);
  const bookmarks = useLibrary((s) => s.bookmarks);
  const lastRead = useLibrary((s) => s.lastRead);
  const { n, lang } = useNumber();
  const [q, setQ] = useState(params.get("q") ?? "");
  const dq = useDebounced(q, 150);
  // Filters live in the URL (?type=meccan|medinan, ?order=revelation|length|length-asc): they survive Back and can be shared.
  const place = ({ meccan: "makkah", medinan: "madinah" } as Record<string, "makkah" | "madinah" | undefined>)[params.get("type") ?? ""] ?? "all";
  const order: Order = (ORDERS as string[]).includes(params.get("order") ?? "") ? (params.get("order") as Order) : "mushaf";
  const setParam = (key: string, value: string | null) => {
    const p = new URLSearchParams(params);
    if (value) p.set(key, value);
    else p.delete(key);
    setParams(p, { replace: true });
  };
  const setPlace = (v: "all" | "makkah" | "madinah") => setParam("type", v === "all" ? null : v === "makkah" ? "meccan" : "medinan");
  const setOrder = (v: Order) => setParam("order", v === "mushaf" ? null : v);
  const reset = () => {
    const p = new URLSearchParams(params);
    p.delete("type");
    p.delete("order");
    setParams(p, { replace: true });
    setQ("");
  };

  const saved = useMemo(() => new Set(bookmarks.map((b) => Number(b.key.split(":")[0]))), [bookmarks]);

  const list = useMemo(() => {
    const sorters: Record<Order, (a: Chapter, b: Chapter) => number> = {
      mushaf: (a, b) => a.id - b.id,
      revelation: (a, b) => a.revelation_order - b.revelation_order,
      length: (a, b) => b.verses_count - a.verses_count,
      "length-asc": (a, b) => a.verses_count - b.verses_count,
    };
    return (chapters.data ?? [])
      .filter((c) => place === "all" || c.revelation_place === place)
      .filter((c) => matches(c, dq))
      .sort(sorters[order]);
  }, [chapters.data, dq, place, order]);

  const textQuery = dq.trim() && !/^[\d٠-٩]+$/.test(dq.trim()) ? dq.trim() : "";
  const orderLabel = (o: Order) => t(`index.order_${o}`);
  const filtered = place !== "all" || order !== "mushaf";
  const lastCh = lastRead ? chapters.data?.[lastRead.surah - 1] : undefined;
  const Chevron = lang === "ar" ? ChevronLeft : ChevronRight;

  // Old links (?mode=text&q=…) open the search page, which owns the Quran text search.
  if (params.get("mode") === "text") return <Navigate to={`/search?q=${encodeURIComponent(params.get("q") ?? "")}`} replace />;

  return (
    <section className="page mx-auto max-w-[var(--w-grid)]">
      <title>{`${t("nav.quranFull")} | ${t("site.name")}`}</title>
      <meta name="description" content={t("quran.metaDescription")} />
      <PageHeader title={t("nav.quranFull")} subtitle={t("quran.subtitle", { s: n(114), j: n(30), p: n(604) })} />

      {lastRead && lastCh && (
        <Link
          to="/continue"
          className="press mt-4 flex min-h-12 max-w-[560px] items-center gap-3 rounded-[var(--r-md)] bg-accent-tint px-4 text-[15px] text-accent hover:bg-[color-mix(in_oklab,var(--accent-tint)_85%,var(--accent))]"
        >
          <span className="min-w-0 flex-1 truncate">
            <span className="font-semibold">{t("home.continueShort")}</span>
            <span aria-hidden="true"> · </span>
            {t("quran.continueAt", { surah: lang === "ar" ? lastCh.name_arabic : lastCh.name_simple, ayah: n(lastRead.ayah) })}
          </span>
          <Chevron size={20} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
        </Link>
      )}

      <FilterBar
        search={tab === "surahs" ? { value: q, onChange: setQ, label: t("quran.searchSurah") } : undefined}
        view={
          <SegmentedControl
            stretch
            label={t("nav.quran")}
            value={tab}
            onChange={(v) => setParam("tab", v === "surahs" ? null : v)}
            options={[
              { value: "surahs", label: t("index.surahs") },
              { value: "juzs", label: t("index.juzs") },
              { value: "saved", label: bookmarks.length ? `${t("index.saved")} · ${n(bookmarks.length)}` : t("index.saved") },
            ]}
          />
        }
        summary={
          tab === "surahs" && (filtered || dq) && chapters.data
            ? {
                text: [t("quran.surahCount", { count: list.length, n: n(list.length) }), place !== "all" ? t(`index.${place}`) : null, order !== "mushaf" ? orderLabel(order) : null].filter(Boolean).join(" · "),
                onReset: reset,
              }
            : null
        }
      >
        {tab === "surahs" && (
          <>
            <ChipRow label={t("quran.filter")}>
              {(
                [
                  ["all", t("quran.all")],
                  ["makkah", t("index.makkah")],
                  ["madinah", t("index.madinah")],
                ] as const
              ).map(([v, label]) => (
                <Chip key={v} selected={place === v} role="radio" onClick={() => setPlace(v)} check={v !== "all"}>
                  {label}
                </Chip>
              ))}
            </ChipRow>
            <SortMenu label={t("quran.sort")} value={order} onChange={setOrder} options={ORDERS.map((o) => ({ value: o, label: orderLabel(o) }))} />
          </>
        )}
      </FilterBar>

      {tab === "surahs" && (
        <div className="pt-3">
          {chapters.isPending && <RowsSkeleton count={12} />}
          {chapters.isError && <LoadErrorOrOffline onRetry={() => chapters.refetch()} />}
          {chapters.data && list.length === 0 && (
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
            <Link to={`/search?q=${encodeURIComponent(textQuery)}`} className="press mt-3 flex min-h-12 items-center gap-3 rounded-[var(--r-md)] border border-border bg-surface px-4 text-[15px] text-accent hover:bg-surface-2">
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
