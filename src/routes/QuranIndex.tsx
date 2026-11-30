import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import * as Tabs from "@radix-ui/react-tabs";
import { TextToggle } from "@/components/ui/Controls";
import { TAB } from "@/components/ui/tabStyle";
import { useLibrary } from "@/features/library/store";
import { JuzRows, RowsSkeleton, SurahRows } from "@/features/quran/IndexRows";
import { SavedRows } from "@/features/quran/SavedRows";
import { useChapters, useJuzs, useQuranSearch } from "@/lib/api/quran";
import { normalizeArabic } from "@/lib/arabic-normalize";
import { useNumber } from "@/lib/format";
import { useDebounced } from "@/lib/useDebounced";


const VARIANTS: Record<string, string> = { "ٱ": "ا", "أ": "ا", "إ": "ا", "آ": "ا", "ة": "ه", "ى": "ي" };

/** Wrap the matched part of a harakat-free ayah in accent, matching on normalised letters (same length). */
function Highlight({ text, q }: { text: string; q: string }) {
  const fold = (s: string) => [...s].map((c) => VARIANTS[c] ?? c).join("");
  const needle = fold(normalizeArabic(q));
  const hay = fold(text);
  const i = needle ? hay.indexOf(needle) : -1;
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="bg-transparent text-accent">{text.slice(i, i + needle.length)}</mark>
      {text.slice(i + needle.length)}
    </>
  );
}

function TextSearchResults({ q }: { q: string }) {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const res = useQuranSearch(q);
  const { data: chapters } = useChapters();
  if (q.trim().length < 2) return <p className="py-6 text-muted">{t("quran.typeToSearch")}</p>;
  if (res.isPending) return <RowsSkeleton count={4} />;
  if (res.isError)
    return (
      <p className="py-6 text-error">
        {t("common.loadError")}{" "}
        <button type="button" className="link" onClick={() => res.refetch()}>
          {t("common.retry")}
        </button>
      </p>
    );
  return (
    <div>
      <p className="py-4 text-[13px] text-muted">{t("quran.resultsCount", { count: res.data.count, n: n(res.data.count) })}</p>
      <ul>
        {res.data.matches.slice(0, 200).map((m) => {
          const ch = chapters?.[m.surah - 1];
          return (
            <li key={`${m.surah}:${m.ayah}`}>
              <Link to={`/surah/${m.surah}/${m.ayah}`} className="group block border-b border-rule py-4">
                <p className="quran-text text-[22px] leading-[2]" lang="ar" dir="rtl">
                  <Highlight text={m.text} q={q} />
                </p>
                <p className="text-[13px] text-muted group-hover:text-accent">
                  {ch ? (lang === "ar" ? ch.name_arabic : ch.name_simple) : m.surah} · {n(m.ayah)}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function QuranIndex() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") ?? "surahs";
  const chapters = useChapters();
  const juzs = useJuzs();
  const progress = useLibrary((s) => s.progress);
  const bookmarks = useLibrary((s) => s.bookmarks);
  const [q, setQ] = useState(params.get("q") ?? "");
  const dq = useDebounced(q, 350);
  const [mode, setMode] = useState<"surah" | "text">(params.get("mode") === "text" ? "text" : "surah");
  const [place, setPlace] = useState<"all" | "makkah" | "madinah">("all");
  const [order, setOrder] = useState<"mushaf" | "revelation">("mushaf");

  const saved = useMemo(() => new Set(bookmarks.map((b) => Number(b.key.split(":")[0]))), [bookmarks]);

  const list = useMemo(() => {
    const nq = normalizeArabic(dq);
    const latin = nq.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
    return (chapters.data ?? [])
      .filter((c) => place === "all" || c.revelation_place === place)
      .filter((c) => {
        if (!nq || mode === "text") return true;
        if (/^\d+$/.test(latin)) return String(c.id) === latin;
        return normalizeArabic(c.name_arabic).includes(nq) || normalizeArabic(c.name_simple).includes(nq);
      })
      .sort((a, b) => (order === "mushaf" ? a.id - b.id : a.revelation_order - b.revelation_order));
  }, [chapters.data, dq, place, order, mode]);

  const setTab = (v: string) => {
    const p = new URLSearchParams(params);
    p.set("tab", v);
    setParams(p, { replace: true });
  };

  return (
    <section className="pt-14 sm:pt-[72px]">
      <title>{`${t("nav.quran")} | ${t("site.name")}`}</title>
      <meta name="description" content={t("quran.metaDescription")} />
      <h1 className="font-display text-[26px] font-bold">{t("quran.title")}</h1>

      <div className="mt-8 max-w-[560px]">
        <input
          type="search"
          className="field text-[17px]"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={mode === "text" ? t("quran.searchText") : t("quran.searchSurah")}
          aria-label={mode === "text" ? t("quran.searchText") : t("quran.searchSurah")}
        />
        <TextToggle
          className="mt-3 text-[14px]"
          label={t("quran.searchMode")}
          value={mode}
          onChange={(m) => {
            setMode(m);
            if (m === "text") setTab("surahs");
          }}
          options={[
            { value: "surah", label: t("quran.modeSurah") },
            { value: "text", label: t("quran.modeText") },
          ]}
        />
      </div>

      {mode === "text" ? (
        <div className="mt-10">
          <TextSearchResults q={dq} />
        </div>
      ) : (
        <Tabs.Root value={tab} onValueChange={setTab} className="mt-12">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-rule">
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
            {tab === "surahs" && (
              <div className="flex flex-wrap gap-x-8 gap-y-2 pb-3 text-[13px]">
                <TextToggle
                  label={t("quran.filter")}
                  value={place}
                  onChange={setPlace}
                  options={[
                    { value: "all", label: t("quran.all") },
                    { value: "makkah", label: t("index.makkah") },
                    { value: "madinah", label: t("index.madinah") },
                  ]}
                />
                <TextToggle
                  label={t("quran.sort")}
                  value={order}
                  onChange={setOrder}
                  options={[
                    { value: "mushaf", label: t("index.mushafOrder") },
                    { value: "revelation", label: t("quran.revelationOrder") },
                  ]}
                />
              </div>
            )}
          </div>
          <Tabs.Content value="surahs" className="mt-2 outline-none">
            {chapters.isPending && <RowsSkeleton count={18} />}
            {chapters.isError && (
              <p className="py-6 text-error">
                {t("common.loadError")}{" "}
                <button type="button" className="link" onClick={() => chapters.refetch()}>
                  {t("common.retry")}
                </button>
              </p>
            )}
            {chapters.data && list.length === 0 && <p className="py-6 text-muted">{t("palette.noResults")}</p>}
            {chapters.data && <SurahRows chapters={list} progress={progress} saved={saved} />}
          </Tabs.Content>
          <Tabs.Content value="juzs" className="mt-2 outline-none">
            {(juzs.isPending || chapters.isPending) && <RowsSkeleton count={18} />}
            {juzs.data && chapters.data && <JuzRows juzs={juzs.data} chapters={chapters.data} />}
          </Tabs.Content>
          <Tabs.Content value="saved" className="mt-2 outline-none">
            <SavedRows />
          </Tabs.Content>
        </Tabs.Root>
      )}
    </section>
  );
}
