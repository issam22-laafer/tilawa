import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import * as Tabs from "@radix-ui/react-tabs";
import { Fwd } from "@/components/ui/Fwd";
import { useLibrary } from "@/features/library/store";
import { JuzRows, RowsSkeleton, SurahRows } from "@/features/quran/IndexRows";
import { SavedRows } from "@/features/quran/SavedRows";
import { TAB } from "@/components/ui/tabStyle";
import { useChapters, useJuzs } from "@/lib/api/quran";
import { useNumber } from "@/lib/format";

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
  const progress = useLibrary((s) => s.progress);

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
              <SurahRows chapters={chapters.data.slice(0, 12)} progress={progress} />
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
          <SavedRows />
        </Tabs.Content>
      </Tabs.Root>
    </section>
  );
}
