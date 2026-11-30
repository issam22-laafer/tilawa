import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import * as Tabs from "@radix-ui/react-tabs";
import { Fwd } from "@/components/ui/Fwd";
import { useLibrary } from "@/features/library/store";
import { JuzRows, ROWS_GRID, RowsSkeleton, SurahRows } from "@/features/quran/IndexRows";
import { useChapters, useJuzs } from "@/lib/api/quran";
import { useNumber } from "@/lib/format";

const TAB =
  "-mb-px border-b-2 border-transparent pb-3 font-display text-[24px] font-bold text-faint hover:text-ink data-[state=active]:border-accent data-[state=active]:text-ink";

function LoadError({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation();
  return (
    <p className="py-6 text-error" role="alert">
      {t("common.loadError")}{" "}
      <button type="button" className="link" onClick={onRetry}>
        {t("common.retry")}
      </button>
    </p>
  );
}

export function IndexSection() {
  const { t } = useTranslation();
  const { n } = useNumber();
  const chapters = useChapters();
  const juzs = useJuzs();
  const bookmarks = useLibrary((s) => s.bookmarks);

  return (
    <section className="mt-[88px] sm:mt-[104px]">
      <Tabs.Root defaultValue="surahs">
        <div className="flex items-end justify-between gap-6 border-b border-rule">
          <Tabs.List className="flex gap-8" aria-label={t("nav.quran")}>
            <Tabs.Trigger value="surahs" className={TAB}>
              {t("index.surahs")}
            </Tabs.Trigger>
            <Tabs.Trigger value="juzs" className={TAB}>
              {t("index.juzs")}
            </Tabs.Trigger>
            <Tabs.Trigger value="saved" className={TAB}>
              {t("index.saved")}
            </Tabs.Trigger>
          </Tabs.List>
          <span className="hidden pb-3 text-[13px] text-muted sm:inline">{t("index.mushafOrder")}</span>
        </div>

        <Tabs.Content value="surahs" className="mt-2 outline-none">
          {chapters.isPending && <RowsSkeleton />}
          {chapters.isError && <LoadError onRetry={() => chapters.refetch()} />}
          {chapters.data && (
            <>
              <SurahRows chapters={chapters.data.slice(0, 12)} />
              <p className="mt-8 text-[15px]">
                <Link to="/quran" className="link">
                  {t("index.showAll", { n: n(chapters.data.length) })}
                  <Fwd />
                </Link>
              </p>
            </>
          )}
        </Tabs.Content>

        <Tabs.Content value="juzs" className="mt-2 outline-none">
          {(juzs.isPending || chapters.isPending) && <RowsSkeleton />}
          {juzs.isError && <LoadError onRetry={() => juzs.refetch()} />}
          {juzs.data && chapters.data && <JuzRows juzs={juzs.data} chapters={chapters.data} />}
        </Tabs.Content>

        <Tabs.Content value="saved" className="mt-2 outline-none">
          {bookmarks.length === 0 ? (
            <div className="py-10">
              <p className="font-display text-[23px] font-bold">{t("index.savedEmpty")}</p>
              <p className="mt-1 text-muted">{t("index.savedEmptyHint")}</p>
            </div>
          ) : (
            <ul className={ROWS_GRID}>
              {bookmarks.map((b) => {
                const [s, a] = b.key.split(":").map(Number);
                const ch = chapters.data?.[s - 1];
                return (
                  <li key={b.key}>
                    <Link to={`/surah/${s}/${a}`} className="group flex items-baseline gap-4 border-b border-rule py-4">
                      <span className="flex-1 font-display text-[23px] font-bold group-hover:text-accent">
                        {ch?.name_arabic ?? s}
                      </span>
                      <span className="text-[13px] text-muted">{n(a)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Tabs.Content>
      </Tabs.Root>
    </section>
  );
}
