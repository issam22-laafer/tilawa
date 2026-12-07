import { useRef } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";
import { Check, ChevronDown } from "lucide-react";
import { Button, buttonClass } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";
import NotFound from "./NotFound";
import { CORE, bundledCategory, useHisnChapter, type Dhikr } from "@/features/adhkar/data";
import { useAdhkar, useTodayCounts } from "@/features/adhkar/store";
import { useNumber } from "@/lib/format";
import { haptic } from "@/lib/haptics";
import { BackLink, PageHeader } from "@/components/ui/Page";

/** Round tap counter with a progress ring. */
function CounterRing({ count, total, done, onTap, label }: { count: number; total: number; done: boolean; onTap: () => void; label: string }) {
  const { t } = useTranslation();
  const { n } = useNumber();
  const r = 29;
  const c = 2 * Math.PI * r;
  return (
    <button
      type="button"
      onClick={onTap}
      aria-label={label}
      aria-pressed={done}
      className={`relative inline-flex h-16 w-16 shrink-0 select-none items-center justify-center rounded-full tabular-nums transition-transform active:scale-95 ${done ? "bg-accent-tint text-on-tint" : "bg-surface text-ink hover:bg-ink/[.04]"}`}
      style={{ touchAction: "manipulation" }}
    >
      <svg viewBox="0 0 64 64" className="absolute inset-0 -rotate-90" aria-hidden="true">
        {/* Same ring as the tasbih: a tint track, the section hue filling toward the count. */}
        <circle cx="32" cy="32" r={r} fill="none" stroke="var(--accent-tint)" strokeWidth="3.5" />
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(1, count / total))}
          className="transition-[stroke-dashoffset] duration-200 motion-reduce:transition-none"
        />
      </svg>
      {done ? (
        <Check size={22} strokeWidth={2} aria-hidden="true" />
      ) : (
        <span className="text-[15px] leading-none">
          {n(count)}
          {total > 1 && <span className="block text-[12px] text-muted">{t("common.outOf", { n: n(total) })}</span>}
        </span>
      )}
    </button>
  );
}

function DhikrBlock({ d, slug, count }: { d: Dhikr; slug: string; count: number }) {
  const { t } = useTranslation();
  const { n } = useNumber();
  const tap = useAdhkar((s) => s.tap);
  const done = count >= d.count;
  const ref = useRef<HTMLElement>(null);

  const onTap = () => {
    if (done) return;
    const next = tap(`${slug}:${d.id}`, d.count);
    haptic(next >= d.count ? "success" : "light");
    // Finished this one: bring the next unfinished dhikr into view.
    if (next >= d.count) {
      const following = ref.current?.nextElementSibling;
      if (following?.tagName === "ARTICLE") {
        const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
        setTimeout(() => following.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" }), 350);
      }
    }
  };

  return (
    <article ref={ref} className={`border-b border-rule py-8 ${done ? "[&_.dhikr-text]:text-muted" : ""}`} style={{ scrollMarginTop: "calc(var(--header-h, 0px) + 56px)" }}>
      <p className="dhikr-text font-naskh text-[20px] leading-[2.1] text-ink" lang="ar" dir="rtl">
        {d.text}
      </p>
      {d.translation && (
        <p className="mt-3 text-[15px] leading-[1.7] text-muted" dir="ltr" lang="en">
          {d.translation}
        </p>
      )}
      <div className="mt-4 flex items-center gap-4">
        <CounterRing count={count} total={d.count} done={done} onTap={onTap} label={t("adhkar.count", { done: n(count), total: n(d.count) })} />
        {d.countLabel && <span className="text-[13px] text-muted">{d.countLabel}</span>}
      </div>
      {(d.fadl || d.source) && (
        <details className="group mt-4 text-[14px] leading-[1.8] text-muted">
          <summary className="inline-flex cursor-pointer list-none items-center gap-1 hover:text-ink [&::-webkit-details-marker]:hidden">
            <ChevronDown size={16} strokeWidth={1.6} className="transition-transform group-open:rotate-180" aria-hidden="true" />
            {d.fadl ? t("adhkar.virtueAndSource") : t("adhkar.sourceOnly")}
          </summary>
          <div className="mt-2 space-y-2 text-faint">
            {d.fadl && <p>{d.fadl}</p>}
            {d.source && <p className="text-[13px]">{d.source}</p>}
          </div>
        </details>
      )}
    </article>
  );
}

export default function AdhkarCategory() {
  const { slug = "" } = useParams();
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const counts = useTodayCounts();
  const reset = useAdhkar((s) => s.resetCategory);
  const resetWithUndo = () => {
    const before = useAdhkar.getState().counts;
    reset(slug);
    toast(t("adhkar.resetDone"), { action: { label: t("common.undo"), run: () => useAdhkar.setState({ counts: before }) } });
  };
  const core = CORE.find((c) => c.slug === slug);
  const hisnId = core?.hisn ?? (slug.startsWith("hisn-") ? Number(slug.slice(5)) : null);
  const hisn = useHisnChapter(hisnId && Number.isFinite(hisnId) ? hisnId : null, lang);

  if (!core && hisnId == null) return <NotFound />;

  const cat =
    slug === "morning" || slug === "evening"
      ? bundledCategory(slug, lang, t(core!.key))
      : hisn.data
        ? { slug, title: core ? t(core.key) : hisn.data.title, items: hisn.data.items, attribution: t("adhkar.hisnSource") }
        : null;

  const done = cat ? cat.items.filter((d) => (counts[`${slug}:${d.id}`] ?? 0) >= d.count).length : 0;

  return (
    <section className="page max-w-[760px]">
      {cat && <title>{`${cat.title} | ${t("site.name")}`}</title>}
      <BackLink to="/adhkar" label={t("nav.adhkar")} />
      <PageHeader title={<>{cat?.title ?? <span className="skeleton inline-block h-9 w-48" />}</>} />
      {cat && (
        <div
          className="sticky-bar mt-2 flex flex-wrap items-center gap-x-5 py-2 text-[14px]"
          style={{ top: "var(--header-h, 0px)" }}
        >
          <span className={`tabular-nums ${done === cat.items.length ? "text-accent" : "text-muted"}`} aria-live="polite">
            {t("adhkar.progress", { done: n(done), total: n(cat.items.length) })}
          </span>
          <span className="h-1 min-w-16 flex-1 overflow-hidden rounded-full bg-line/50" aria-hidden="true">
            <span className="block h-full bg-accent transition-[width]" style={{ width: `${(done / Math.max(1, cat.items.length)) * 100}%` }} />
          </span>
          {done > 0 && (
            <Button variant="ghost" size="sm" className="text-muted" onClick={resetWithUndo}>
              {t("adhkar.reset")}
            </Button>
          )}
        </div>
      )}

      {!cat && hisn.isPending && (
        <div className="mt-8 space-y-6" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-3 border-b border-rule pb-8">
              <div className="skeleton h-5 w-full" />
              <div className="skeleton h-5 w-4/5" />
            </div>
          ))}
        </div>
      )}
      {hisn.isError && !cat && <LoadErrorOrOffline onRetry={() => hisn.refetch()} offlineKey="offline.hisnNotSaved" />}

      {cat && (
        <div className="mt-6">
          {cat.items.map((d) => (
            <DhikrBlock key={d.id} d={d} slug={slug} count={counts[`${slug}:${d.id}`] ?? 0} />
          ))}
          {done === cat.items.length && cat.items.length > 0 && (
            <div className="mt-10 border-y border-rule py-8 text-center" role="status">
              <Check size={28} strokeWidth={1.8} className="mx-auto text-accent" aria-hidden="true" />
              <p className="mt-3 font-display text-[22px] font-bold">{t("adhkar.completeTitle", { title: cat.title })}</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Link to="/adhkar" className={buttonClass("secondary", "sm")}>
                  {t("adhkar.backToAll")}
                </Link>
                <Button size="sm" variant="ghost" onClick={resetWithUndo}>
                  {t("adhkar.reset")}
                </Button>
              </div>
            </div>
          )}
          <p className="mt-6 text-[13px] text-faint">{cat.attribution}</p>
        </div>
      )}
    </section>
  );
}
