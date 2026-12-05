import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { SearchField } from "@/components/ui/SearchField";
import { PageHeader } from "@/components/ui/Page";
import { TextSearchResults } from "@/features/quran/TextSearchResults";
import { textQueryOf, useSearchItems } from "@/features/search/useSearchItems";
import { useDebounced } from "@/lib/useDebounced";

/** /search?q= — the palette's results as a page (phones, shareable links), plus every ayah-text match. */
export default function Search() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const urlQ = params.get("q") ?? "";
  const [q, setQ] = useState(urlQ);
  const dq = useDebounced(q, 350);
  const textQ = textQueryOf(dq);
  // Text matches get their own full list below, so the shared items skip them.
  const items = useSearchItems(dq, "").filter((it) => it.group !== "text");

  // Typing → ?q= (replace: one history entry per search screen); Back/links → the field.
  useEffect(() => {
    if (dq !== urlQ) setParams(dq ? { q: dq } : {}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dq]);
  useEffect(() => {
    setQ((cur) => (cur === urlQ ? cur : urlQ));
  }, [urlQ]);

  let lastGroup: string | null = null;
  return (
    <section className="pt-14 sm:pt-[72px]">
      <title>{`${dq ? `${dq} · ` : ""}${t("search.title")} | ${t("site.name")}`}</title>
      <meta name="robots" content="noindex" />
      <PageHeader title={t("search.title")} />
      <div className="mt-6 max-w-[560px]">
        {/* Focus only for a fresh search, so returning with Back doesn't pop the keyboard. */}
        <SearchField size="lg" value={q} onValueChange={setQ} label={t("search.title")} placeholder={t("palette.placeholder")} autoFocus={!urlQ} />
        {!dq && <p className="mt-3 text-[14px] text-muted">{t("search.hint")}</p>}
      </div>

      {dq && (
        <ul className="mt-6 max-w-[720px]">
          {items.length === 0 && !textQ && <li className="py-4 text-muted">{t("palette.noResults")}</li>}
          {items.map((it) => {
            const header = it.group !== lastGroup && it.group !== "ayah" ? it.group : null;
            lastGroup = it.group;
            return (
              <li key={it.id}>
                {header && <h2 className="pt-6 pb-1 text-[13px] font-semibold text-muted">{t(`palette.${header}`)}</h2>}
                <Link to={it.to} className="press -mx-2 flex min-h-12 items-baseline justify-between gap-4 rounded-[6px] border-b border-rule px-2 py-3 hover:bg-ink/[.04]">
                  <span className={it.group === "surahs" ? "font-display text-[20px] font-bold" : ""}>{it.title}</span>
                  {it.meta && <span className="shrink-0 text-[13px] text-muted">{it.meta}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {textQ && (
        <section className="mt-8 max-w-[720px]" aria-labelledby="search-text-h">
          <h2 id="search-text-h" className="text-[13px] font-semibold text-muted">
            {t("palette.text")}
          </h2>
          <TextSearchResults q={textQ} />
        </section>
      )}
    </section>
  );
}
