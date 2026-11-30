import { useRef } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Check } from "lucide-react";
import NotFound from "./NotFound";
import { CORE, bundledCategory, useHisnChapter, type Dhikr } from "@/features/adhkar/data";
import { useAdhkar, useTodayCounts } from "@/features/adhkar/store";
import { useNumber } from "@/lib/format";

function DhikrBlock({ d, slug, count }: { d: Dhikr; slug: string; count: number }) {
  const { t } = useTranslation();
  const { n } = useNumber();
  const tap = useAdhkar((s) => s.tap);
  const done = count >= d.count;
  const ref = useRef<HTMLElement>(null);

  return (
    <article ref={ref} className="scroll-mt-6 border-b border-rule py-8">
      <p className="font-naskh text-[20px] leading-[2.1] text-ink" lang="ar" dir="rtl">
        {d.text}
      </p>
      {d.translation && (
        <p className="mt-3 text-[15px] leading-[1.7] text-muted" dir="ltr" lang="en">
          {d.translation}
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => {
            if (done) return;
            const next = tap(`${slug}:${d.id}`, d.count);
            navigator.vibrate?.(next >= d.count ? [30, 40, 30] : 15);
            // Finished this one: bring the next dhikr into view.
            if (next >= d.count) {
              const following = ref.current?.nextElementSibling;
              if (following?.tagName === "ARTICLE") {
                const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
                setTimeout(() => following.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" }), 350);
              }
            }
          }}
          aria-label={t("adhkar.count", { done: n(count), total: n(d.count) })}
          aria-pressed={done}
          className={`-ms-3 inline-flex min-h-12 min-w-28 select-none items-center gap-2 px-3 text-[18px] tabular-nums ${done ? "text-accent" : "text-ink hover:text-accent"}`}
          style={{ touchAction: "manipulation" }}
        >
          {done && <Check size={18} strokeWidth={1.6} aria-hidden="true" />}
          {n(count)} / {n(d.count)}
        </button>
        {d.countLabel && <span className="text-[13px] text-muted">{d.countLabel}</span>}
      </div>
      {(d.fadl || d.source) && (
        <div className="mt-3 space-y-2 text-[14px] leading-[1.8] text-muted">
          {d.fadl && <p>{d.fadl}</p>}
          {d.source && <p className="text-[13px]">{d.source}</p>}
        </div>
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
    <section className="mx-auto max-w-[760px] pt-14 sm:pt-[72px]">
      {cat && <title>{`${cat.title} | ${t("site.name")}`}</title>}
      <p className="text-[14px]">
        <Link to="/adhkar" className="link text-muted">
          {t("nav.adhkar")}
        </Link>
      </p>
      <h1 className="mt-4 font-display text-[30px] font-bold">{cat?.title ?? <span className="skeleton inline-block h-9 w-48" />}</h1>
      {cat && (
        <p className="mt-2 flex flex-wrap items-baseline gap-x-5 text-[14px]">
          <span className={done === cat.items.length ? "text-accent" : "text-muted"} aria-live="polite">
            {t("adhkar.progress", { done: n(done), total: n(cat.items.length) })}
          </span>
          {done > 0 && (
            <button type="button" className="link text-muted" onClick={() => reset(slug)}>
              {t("adhkar.reset")}
            </button>
          )}
        </p>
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
      {hisn.isError && !cat && (
        <p className="mt-8 text-error">
          {t("common.loadError")}{" "}
          <button type="button" className="link" onClick={() => hisn.refetch()}>
            {t("common.retry")}
          </button>
        </p>
      )}

      {cat && (
        <div className="mt-6">
          {cat.items.map((d) => (
            <DhikrBlock key={d.id} d={d} slug={slug} count={counts[`${slug}:${d.id}`] ?? 0} />
          ))}
          <p className="mt-6 text-[13px] text-faint">{cat.attribution}</p>
        </div>
      )}
    </section>
  );
}
