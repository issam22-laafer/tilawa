import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";
import { HadithCard } from "@/features/hadith/HadithCard";
import { HadithDisplaySheet } from "@/features/hadith/DisplaySheet";
import { NO_FRENCH, translationEdition, useHadithBook, useHadithSection, useHadithSections, type Hadith, type HadithBook, type HadithSection as Section } from "@/features/hadith/api";
import { bookName, parseHadithNumber, sectionTitle } from "@/features/hadith/meta";
import { translationOn, useHadithSettings } from "@/features/hadith/store";
import { useNumber } from "@/lib/format";
import { useIsMobile } from "@/lib/useIsMobile";
import { AppBarActions } from "@/components/mobile/AppBarActions";
import { IconButton } from "@/components/ui/IconButton";
import NotFound from "./NotFound";
import { PageHeader, PrevNext } from "@/components/ui/Page";
import { Note } from "@/components/ui/Display";

type Item = { kind: "h"; h: Hadith } | { kind: "divider" };
const VIRTUAL_FROM = 100;

/** Section 0 can hold hadiths with no kitab reference upstream: they follow its own range, labelled. */
function toItems(list: Hadith[], sec: Section): Item[] {
  if (!(sec.n === 0 && sec.strays)) return list.map((h) => ({ kind: "h", h }));
  const inRange = (h: Hadith) => h.number >= sec.first && h.number <= sec.last && sec.last > 0;
  const own = list.filter(inRange);
  const rest = list.filter((h) => !inRange(h));
  return [...own.map((h) => ({ kind: "h" as const, h })), ...(rest.length ? [{ kind: "divider" as const }] : []), ...rest.map((h) => ({ kind: "h" as const, h }))];
}

function Strays() {
  const { t } = useTranslation();
  return <Note className="mt-10">{t("hadith.straysNote")}</Note>;
}

function Rows({ items, book, target }: { items: Item[]; book: HadithBook; target: number | null }) {
  const listRef = useRef<HTMLDivElement>(null);
  const [margin, setMargin] = useState(0);
  useLayoutEffect(() => setMargin(listRef.current?.offsetTop ?? 0), []);
  const virtual = items.length > VIRTUAL_FROM;
  const v = useWindowVirtualizer({ count: virtual ? items.length : 0, estimateSize: () => 280, overscan: 6, scrollMargin: margin });

  // Deep link (?h=): bring the hadith into view once, below the sticky bars.
  const done = useRef<number | null>(null);
  useEffect(() => {
    if (target == null || done.current === target) return;
    const idx = items.findIndex((i) => i.kind === "h" && i.h.number === target);
    if (idx < 0) return;
    done.current = target;
    const el = () => document.querySelector<HTMLElement>(`[data-hadith="${target}"]`);
    if (virtual) {
      v.scrollToIndex(idx, { align: "start" });
      // Heights settle after measuring: correct once more.
      setTimeout(() => el()?.scrollIntoView({ block: "start" }), 120);
    } else requestAnimationFrame(() => el()?.scrollIntoView({ block: "start" }));
  }, [target, items, virtual, v]);

  // Each card carries its own top gap, so the virtualized list measures it too.
  // Cards overlap by a hairline, so the section reads as one ruled column.
  const render = (it: Item) => <div className="-mt-px">{it.kind === "divider" ? <Strays /> : <HadithCard h={it.h} book={book} highlight={it.h.number === target} link contextLink={false} />}</div>;

  if (!virtual) return <div ref={listRef}>{items.map((it, i) => <div key={it.kind === "h" ? it.h.number : `d${i}`}>{render(it)}</div>)}</div>;
  return (
    <div ref={listRef} style={{ height: v.getTotalSize(), position: "relative" }}>
      {v.getVirtualItems().map((row) => {
        const it = items[row.index];
        return (
          <div
            key={row.key}
            data-index={row.index}
            ref={v.measureElement}
            style={{ position: "absolute", top: 0, insetInlineStart: 0, width: "100%", transform: `translateY(${row.start - v.options.scrollMargin}px)` }}
          >
            {render(it)}
          </div>
        );
      })}
    </div>
  );
}

export default function HadithSection() {
  const { book: key, n: raw } = useParams();
  const { t } = useTranslation();
  const { n, lang, sep } = useNumber();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const num = /^\d+$/.test(raw ?? "") ? Number(raw) : NaN;
  const { book, isPending: bookPending } = useHadithBook(key);
  const sections = useHadithSections(key, !!book?.hasSections);
  const sec = sections.data?.find((s) => s.n === num) ?? null;
  const pref = useHadithSettings((s) => s.showTranslation);
  const setHadith = useHadithSettings((s) => s.set);
  const tr = translationOn(pref, lang) ? translationEdition(lang, !NO_FRENCH.has(key ?? "")) : null;
  const q = useHadithSection(book, sec ? num : null, tr);
  const target = parseHadithNumber(params.get("h") ?? undefined);
  const [jump, setJump] = useState("");
  const [displayOpen, setDisplayOpen] = useState(false);
  const mobile = useIsMobile();
  const toolbar = useRef<HTMLDivElement>(null);

  const items = useMemo(() => (q.data && sec ? toItems(q.data, sec) : []), [q.data, sec]);

  useEffect(() => {
    if (book && sec) setHadith({ last: { book: book.key, section: sec.n, number: target ?? undefined, at: Date.now() } });
  }, [book, sec, target, setHadith]);

  // Sticky toolbar height → scroll margin for cards.
  useEffect(() => {
    const el = toolbar.current;
    if (!el) return;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty("--toolbar-h", `${el.offsetHeight}px`));
    ro.observe(el);
    return () => {
      ro.disconnect();
      document.documentElement.style.removeProperty("--toolbar-h");
    };
  }, [book]);

  if (!bookPending && !book) return <NotFound />;
  if (book && !book.hasSections) return <Navigate to={`/hadith/${book.key}`} replace />;
  if (sections.data && !sec) return <NotFound />;

  const title = sec && key ? sectionTitle(key, sec, lang, n, t) : "";
  const label = sec?.n === 0 && sec.strays && !sec.en ? t("hadith.unclassified") : title;
  const idx = sections.data && sec ? sections.data.indexOf(sec) : -1;
  const prev = idx > 0 ? sections.data![idx - 1] : null;
  const next = idx >= 0 && idx < (sections.data?.length ?? 0) - 1 ? sections.data![idx + 1] : null;

  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const v = parseHadithNumber(jump);
    if (v == null) return;
    setJump("");
    if (q.data?.some((h) => h.number === v)) setParams({ h: String(v) }, { replace: true });
    else navigate(`/hadith/${key}/${v}`);
  };

  return (
    <section className="page mx-auto max-w-[var(--w-reading)]">
      {book && sec && <title>{`${label} · ${bookName(book, lang)} · ${t("site.name")}`}</title>}
      {book && sec && <meta name="description" content={t("hadith.sectionMetaDescription", { section: label, book: bookName(book, lang), count: n(sec.count), first: n(sec.first), last: n(sec.last) })} />}
      <PageHeader
        crumbs={[{ to: "/hadith", label: t("nav.hadith") }, { to: `/hadith/${key}`, label: book ? bookName(book, lang) : "" }, { label: sec ? label : "" }]}
        title={sec ? label : <span className="skeleton inline-block h-8 w-56" />}
        subtitle={
          sec && (
            <span className="tabular-nums">
              {t("hadith.countN", { count: sec.count, n: n(sec.count) })}{sep}<span dir="ltr">{n(sec.first)}–{n(sec.last)}</span>
            </span>
          )
        }
      />

      <AppBarActions>
        <IconButton label={t("hadith.display")} onClick={() => setDisplayOpen(true)}>
          <SlidersHorizontal size={22} strokeWidth={1.75} />
        </IconButton>
      </AppBarActions>

      <div ref={toolbar} className="sticky-bar mt-2 md:mt-4 flex items-center gap-2 py-2">
        <p className="line-clamp-2 min-w-0 flex-1 text-[14px] leading-snug text-text-2">
          {book ? bookName(book, lang) : ""} · {label}
        </p>
        <form onSubmit={go} className="flex items-center gap-1">
          <input
            value={jump}
            onChange={(e) => setJump(e.target.value)}
            inputMode="decimal"
            aria-label={t("hadith.jumpTo")}
            placeholder={t("hadith.jumpTo")}
            className="input !h-10 w-32 px-3 text-[14px] pointer-coarse:!h-11"
          />
        </form>
        {!mobile && (
          <Button size="sm" variant="ghost" icon={<SlidersHorizontal size={16} strokeWidth={1.6} />} onClick={() => setDisplayOpen(true)}>
            {t("hadith.display")}
          </Button>
        )}
      </div>

      {q.isPending && sec && (
        <div aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="card -mt-px space-y-3 p-4 md:p-5">
              <div className="skeleton h-8 w-8 rounded-full" />
              <div className="skeleton h-5 w-full" />
              <div className="skeleton h-5 w-11/12" />
              <div className="skeleton h-5 w-3/4" />
            </div>
          ))}
        </div>
      )}
      {(q.isError || sections.isError) && <LoadErrorOrOffline onRetry={() => (sections.isError ? sections.refetch() : q.refetch())} offlineKey="hadith.offlineSection" />}
      {book && q.data && <Rows items={items} book={book} target={target} />}

      {sec && q.data && (
        <PrevNext
          label={t("hadith.sectionNav")}
          prev={prev && { to: `/hadith/${key}/section/${prev.n}`, caption: t("hadith.prevSection"), title: sectionTitle(key!, prev, lang, n, t) }}
          next={next && { to: `/hadith/${key}/section/${next.n}`, caption: t("hadith.nextSection"), title: sectionTitle(key!, next, lang, n, t) }}
        />
      )}
      <HadithDisplaySheet open={displayOpen} onOpenChange={setDisplayOpen} />
    </section>
  );
}
