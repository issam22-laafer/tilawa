import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigationType, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { AppBarActions } from "@/components/mobile/AppBarActions";
import { Button, buttonClass } from "@/components/ui/Button";
import { Fwd } from "@/components/ui/Fwd";
import { IconButton } from "@/components/ui/IconButton";
import { PageHeader, PrevNext } from "@/components/ui/Page";
import { HadithDisplaySheet } from "@/features/hadith/DisplaySheet";
import { useHadithBooks } from "@/features/hadith/api";
import { SUNAN } from "@/features/sunan/data";
import { LOOK, RELATED } from "@/features/sunan/look";
import { SunnahCard } from "@/features/sunan/SunnahCard";
import { useNumber } from "@/lib/format";
import { useIsMobile } from "@/lib/useIsMobile";
import NotFound from "./NotFound";

/** One subject: each of its sunnahs with its hadith. "#siwak" in the address opens the page at that one. */
export default function SunanCategory() {
  const { slug } = useParams();
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const mobile = useIsMobile();
  const [displayOpen, setDisplayOpen] = useState(false);
  const books = useHadithBooks();
  const at = SUNAN.findIndex((c) => c.slug === slug);
  const cat = SUNAN[at];

  // To the sunnah in the address when the page is opened there; Back returns to where the reader was instead.
  const { hash, key } = useLocation();
  const back = useNavigationType() === "POP" && key !== "default";
  const id = decodeURIComponent(hash.slice(1));
  const shown = useRef("");
  const ready = !!books.data || books.isError;
  useEffect(() => {
    if (!id || back || !ready || shown.current === key) return;
    // Once the bars are laid out: in the same frame the phone still measures the screen with those of the last page.
    const frame = requestAnimationFrame(() => {
      shown.current = key;
      const card = document.getElementById(id);
      if (card) window.scrollTo(0, scrollY + card.getBoundingClientRect().top - parseFloat(getComputedStyle(card).scrollMarginTop));
    });
    return () => cancelAnimationFrame(frame);
  }, [id, back, ready, key]);

  if (!cat) return <NotFound />;
  const related = RELATED[cat.slug];
  const prev = SUNAN[at - 1];
  const next = SUNAN[at + 1];

  return (
    <section className="page mx-auto max-w-[var(--w-reading)]" data-section={LOOK[cat.slug].hue}>
      <title>{`${cat.title[lang]} · ${t("nav.sunan")} · ${t("site.name")}`}</title>
      <meta name="description" content={t("sunan.categoryMetaDescription", { title: cat.title[lang], about: cat.about[lang] })} />
      <PageHeader
        crumbs={[{ to: "/sunan", label: t("nav.sunan") }, { label: cat.title[lang] }]}
        title={cat.title[lang]}
        subtitle={cat.about[lang]}
        actions={
          !mobile && (
            <Button size="sm" variant="ghost" icon={<SlidersHorizontal size={16} strokeWidth={1.6} />} onClick={() => setDisplayOpen(true)}>
              {t("hadith.display")}
            </Button>
          )
        }
      />
      <AppBarActions>
        <IconButton label={t("hadith.display")} onClick={() => setDisplayOpen(true)}>
          <SlidersHorizontal size={22} strokeWidth={1.75} />
        </IconButton>
      </AppBarActions>

      {cat.items.length > 6 && (
        <details className="group mt-4 rounded-[var(--r-lg)] border border-border bg-surface md:mt-6">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 text-[15px] font-medium text-text md:px-6 [&::-webkit-details-marker]:hidden">
            {t("sunan.onPage")} ({n(cat.items.length)})
            <ChevronDown size={20} strokeWidth={1.5} className="shrink-0 text-text-2 transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <ol className="grid border-t border-border p-2 md:grid-cols-2 md:p-4">
            {cat.items.map((x, i) => (
              <li key={x.id}>
                <Link to={`#${x.id}`} replace className="flex min-h-11 items-center gap-2.5 rounded-[var(--r-md)] px-2 py-1.5 text-[15px] leading-snug text-text hover:bg-accent-tint">
                  <span className="min-w-6 text-center text-[13px] tabular-nums text-text-3" aria-hidden="true">
                    {n(i + 1)}
                  </span>
                  {x.title[lang]}
                </Link>
              </li>
            ))}
          </ol>
        </details>
      )}

      <div className="mt-4 space-y-3 md:mt-6 md:space-y-4">
        {cat.items.map((x, i) => (
          <SunnahCard key={x.id} x={x} slug={cat.slug} index={i + 1} book={books.data?.find((b) => b.key === x.book) ?? null} flash={!back && x.id === id} />
        ))}
      </div>

      {related && (
        <Link to={related.to} className={buttonClass("secondary", "md", "mt-6")}>
          {t(related.label)}
          <Fwd />
        </Link>
      )}
      <p className="mt-6 text-[14px] leading-[1.7] text-text-2">{t("sunan.note")}</p>

      <PrevNext
        label={t("sunan.subjects")}
        prev={prev && { to: `/sunan/${prev.slug}`, caption: t("common.previous"), title: prev.title[lang] }}
        next={next && { to: `/sunan/${next.slug}`, caption: t("common.next"), title: next.title[lang] }}
      />
      <HadithDisplaySheet open={displayOpen} onOpenChange={setDisplayOpen} isnad={false} />
    </section>
  );
}
