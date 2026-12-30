import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { buttonClass } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { TILE_GRID, TileCard } from "@/components/ui/Card";
import { FilterBar } from "@/components/ui/Filters";
import { Fwd } from "@/components/ui/Fwd";
import { EmptyState, PageHeader, SectionHeader } from "@/components/ui/Page";
import { useDayPhase } from "@/features/home/Today";
import { useToday } from "@/features/habits/store";
import { GROUPS, SUNAN, SUNAN_COUNT, searchSunan, sunnahOfDay, sunnahPath } from "@/features/sunan/data";
import { LOOK, subjectNow } from "@/features/sunan/look";
import { useNumber } from "@/lib/format";

/** The sunnahs of the Prophet ﷺ: the one of the day, a search over all of them, then the subjects by group. */
export default function Sunan() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  // In the address, so that Back from a sunnah finds the same results.
  const [params, setParams] = useSearchParams();
  const [q, type] = useState(params.get("q") ?? "");
  const group = GROUPS.find((g) => g === params.get("group")) ?? null;
  const put = (v: string, g: string | null) => (type(v), setParams({ ...(v && { q: v }), ...(g && { group: g }) }, { replace: true, state: { keepScroll: true } }));
  const setQ = (v: string) => put(v, group);
  const found = useMemo(() => searchSunan(q, lang).filter((x) => !group || x.category.group === group), [q, lang, group]);
  const searching = q.trim() !== "";
  const subjects = SUNAN.filter((c) => !group || c.group === group);
  const total = searching ? found.length : group ? subjects.reduce((sum, c) => sum + c.items.length, 0) : SUNAN_COUNT;

  // On a phone the chosen group can be past the edge of the strip, for one when the page opens from its address.
  const chips = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const strip = chips.current?.closest(".tab-scroller");
    const chip = chips.current?.querySelector('[aria-checked="true"]');
    if (!strip || !chip) return;
    const [s, c] = [strip.getBoundingClientRect(), chip.getBoundingClientRect()];
    if (c.left < s.left || c.right > s.right) strip.scrollBy({ left: c.left + c.width / 2 - s.left - s.width / 2 });
  }, [group]);

  // Asked here so that the page follows midnight.
  const today = useToday();
  const date = new Date(`${today}T12:00:00`);
  const daily = sunnahOfDay(date);
  const phase = useDayPhase();
  const now = subjectNow(phase, date.getDay() === 5);

  return (
    <section className="page mx-auto max-w-[var(--w-grid)]" data-section="sunan">
      <title>{`${t("sunan.title")} · ${t("site.name")}`}</title>
      <meta name="description" content={t("sunan.metaDescription")} />
      <PageHeader title={t("sunan.title")} subtitle={t("sunan.subtitle")} />

      <FilterBar
        className="!mt-4 md:!mt-6"
        search={{ value: q, onChange: setQ, label: t("sunan.search") }}
        summary={{ text: t("sunan.count", { count: total, n: n(total) }), onReset: searching || group ? () => put("", null) : undefined }}
      >
        <div ref={chips} role="radiogroup" aria-label={t("sunan.groups")} className="flex gap-2">
          {[null, ...GROUPS].map((g) => (
            <Chip key={g ?? "all"} role="radio" selected={group === g} onClick={() => put(q, g)}>
              {t(g ? `sunan.group_${g}` : "quran.all")}
            </Chip>
          ))}
        </div>
      </FilterBar>

      {searching ? (
        found.length ? (
          <ul className="mt-4 grid gap-2 md:grid-cols-2">
            {found.map(({ category, item }) => {
              const { icon: Icon, hue } = LOOK[category.slug];
              return (
                <li key={`${category.slug}/${item.id}`} data-section={hue}>
                  <Link to={sunnahPath(category.slug, item.id)} className="press flex h-full items-start gap-3 rounded-[var(--r-lg)] border border-border bg-surface p-4 hover:border-accent">
                    <Icon size={22} strokeWidth={1.5} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block text-[16px] font-semibold leading-snug text-text">{item.title[lang]}</span>
                      <span className="mt-1 line-clamp-2 block text-[14px] leading-[1.6] text-text-2">{item.how[lang]}</span>
                      <span className="mt-1 block text-[13px] text-text-3">{category.title[lang]}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState title={t("sunan.none")} text={t("sunan.noneHint")} action={{ onClick: () => put("", null), label: t("sunan.showAll") }} />
        )
      ) : (
        <>
          {!group && <section data-section={LOOK[daily.category.slug].hue} aria-labelledby="sunnah-day" className="mt-5 rounded-[var(--r-lg)] bg-accent-tint p-5 md:mt-6 md:flex md:items-center md:justify-between md:gap-8 md:p-7">
            <div className="min-w-0">
              <p className="text-[14px] text-text-2">
                {t("sunan.ofTheDay")} · {daily.category.title[lang]}
              </p>
              <h2 id="sunnah-day" className="mt-1 font-display text-[23px] font-bold leading-snug text-text md:text-[28px]">
                {daily.item.title[lang]}
              </h2>
              <p className="mt-1.5 max-w-[65ch] text-[16px] leading-[1.75] text-text">{daily.item.how[lang]}</p>
            </div>
            <Link to={sunnahPath(daily.category.slug, daily.item.id)} className={buttonClass("secondary", "md", "mt-4 shrink-0 md:mt-0")}>
              {t("sunan.readHadith")}
              <Fwd />
            </Link>
          </section>}

          {GROUPS.filter((g) => !group || g === group).map((group) => (
            <section key={group} aria-labelledby={`sunan-${group}`}>
              <SectionHeader className="mt-8 md:mt-14" id={`sunan-${group}`} title={t(`sunan.group_${group}`)} />
              <ul className={`mt-3 ${TILE_GRID} max-md:[&_.ledger-cell]:min-h-32`}>
                {subjects.filter((c) => c.group === group).map((c) => (
                  <TileCard
                    key={c.slug}
                    to={`/sunan/${c.slug}`}
                    icon={LOOK[c.slug].icon}
                    section={LOOK[c.slug].hue}
                    now={c.slug === now}
                    badge={c.slug === now ? t("prayer.now") : null}
                    title={c.title[lang]}
                    meta={t("sunan.count", { count: c.items.length, n: n(c.items.length) })}
                  />
                ))}
              </ul>
            </section>
          ))}
          <p className="mt-8 max-w-[70ch] text-[14px] leading-[1.7] text-text-2">{t("sunan.note")}</p>
        </>
      )}
    </section>
  );
}
