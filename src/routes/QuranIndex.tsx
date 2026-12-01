import { useMemo, useState, type ReactNode } from "react";
import { ArrowDownUp, BookOpen, ListOrdered, TextSearch } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { Fwd } from "@/components/ui/Fwd";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { SearchField } from "@/components/ui/SearchField";
import * as Tabs from "@radix-ui/react-tabs";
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

/** Pill filter chip: outlined in --line; selected = the solid tint, weight, aria-checked/pressed. */
function Chip({ selected, role, onClick, children, ...rest }: { selected: boolean; role?: "radio"; onClick: () => void; children: ReactNode; "aria-label"?: string }) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={role === "radio" ? selected : undefined}
      aria-pressed={role ? undefined : selected}
      onClick={onClick}
      className={`press inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-4 text-[14px] whitespace-nowrap transition-colors ${
        selected ? "tint border-transparent font-semibold" : "border-line text-muted hover:bg-ink/[.06] hover:text-ink"
      }`}
      {...rest}
    >
      {children}
    </button>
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
  const lastRead = useLibrary((s) => s.lastRead);
  const { n, lang } = useNumber();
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

  const lastCh = lastRead ? chapters.data?.[lastRead.surah - 1] : undefined;
  const lastPct = lastRead && lastCh ? Math.min(100, Math.round(((progress[lastRead.surah] ?? lastRead.ayah) / lastCh.verses_count) * 100)) : 0;

  return (
    <section className="pt-14 sm:pt-[72px]">
      <title>{`${t("nav.quran")} | ${t("site.name")}`}</title>
      <meta name="description" content={t("quran.metaDescription")} />
      <h1 className="font-display text-[26px] font-bold">{t("quran.title")}</h1>

      {/* Continue reading: the one primary action on this screen, when there is a last position. */}
      {lastRead && lastCh && (
        <Link
          to={`/surah/${lastRead.surah}/${lastRead.ayah}`}
          className="press mt-6 flex max-w-[560px] items-center gap-4 rounded-[12px] border border-rule bg-surface p-4 hover:bg-ink/[.03]"
        >
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
            <BookOpen size={22} strokeWidth={1.75} aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] text-muted">{t("home.continueLabel")}</span>
            <span className="block truncate font-display text-[19px] font-bold leading-snug">
              {lang === "ar" ? `سورة ${lastCh.name_arabic}` : lastCh.name_simple}
              <span className="font-ui text-[14px] font-normal text-muted"> · {t("quran.ayahN", { n: n(lastRead.ayah) })}</span>
            </span>
            <span className="mt-2 block h-1 overflow-hidden rounded-full bg-line/40" aria-hidden="true">
              <span className="block h-full rounded-full bg-accent" style={{ width: `${lastPct}%` }} />
            </span>
          </span>
          {/* The whole card is the link; phones show a chevron, wider screens the labelled button. */}
          <span className={buttonClass("primary", "sm", "shrink-0 max-sm:hidden")}>{t("home.continue")}</span>
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent sm:hidden" aria-hidden="true">
            <Fwd />
          </span>
        </Link>
      )}

      {/* Search, with its scope as two chips right under the field. */}
      <div className="mt-8 max-w-[560px]">
        <SearchField size="lg" value={q} onValueChange={setQ} label={mode === "text" ? t("quran.searchText") : t("quran.searchSurah")} />
        <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label={t("quran.searchMode")}>
          {(
            [
              ["surah", t("quran.scopeSurahs"), ListOrdered],
              ["text", t("quran.scopeText"), TextSearch],
            ] as const
          ).map(([v, label, Icon]) => (
            <Chip
              key={v}
              selected={mode === v}
              role="radio"
              onClick={() => {
                setMode(v);
                if (v === "text") setTab("surahs");
              }}
            >
              <Icon size={15} strokeWidth={1.75} aria-hidden="true" />
              {label}
            </Chip>
          ))}
        </div>
      </div>

      {mode === "text" ? (
        <div className="mt-10">
          <TextSearchResults q={dq} />
        </div>
      ) : (
        <Tabs.Root value={tab} onValueChange={setTab} className="mt-10">
          {/* Sticky under the app bar: section switch, then the filters for that section. */}
          <div className="sticky z-20 -mx-[var(--page-pad)] bg-bg/95 px-[var(--page-pad)] pt-2 pb-3 backdrop-blur md:mx-0 md:px-0" style={{ top: "var(--header-h, 0px)" }}>
            <Tabs.List className="grid max-w-[560px] grid-cols-3 rounded-[10px] border border-line p-1" aria-label={t("nav.quran")}>
              {(
                [
                  ["surahs", t("index.surahs"), null],
                  ["juzs", t("index.juzs"), null],
                  ["saved", t("index.saved"), bookmarks.length || null],
                ] as const
              ).map(([v, label, count]) => (
                <Tabs.Trigger
                  key={v}
                  value={v}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[7px] text-[15px] text-muted transition-colors hover:text-ink data-[state=active]:bg-accent-tint data-[state=active]:font-semibold data-[state=active]:text-on-tint"
                >
                  {label}
                  {count != null && (
                    <span className="min-w-5 rounded-full bg-current/15 px-1.5 text-[11px] leading-5 tabular-nums">{n(count)}</span>
                  )}
                </Tabs.Trigger>
              ))}
            </Tabs.List>

            {tab === "surahs" && (
              <div className="mt-3 flex items-center gap-2">
                <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto [scrollbar-width:none]" role="radiogroup" aria-label={t("quran.filter")}>
                  {(
                    [
                      ["all", t("quran.all")],
                      ["makkah", t("index.makkah")],
                      ["madinah", t("index.madinah")],
                    ] as const
                  ).map(([v, label]) => (
                    <Chip key={v} selected={place === v} role="radio" onClick={() => setPlace(v)}>
                      {label}
                    </Chip>
                  ))}
                  <Chip
                    selected={order === "revelation"}
                    onClick={() => setOrder(order === "mushaf" ? "revelation" : "mushaf")}
                    aria-label={`${t("quran.sort")}: ${order === "mushaf" ? t("index.mushafOrder") : t("quran.revelationOrder")}`}
                  >
                    <ArrowDownUp size={15} strokeWidth={1.75} aria-hidden="true" />
                    {order === "mushaf" ? t("index.mushafOrder") : t("quran.revelationOrder")}
                  </Chip>
                </div>
                <span className="shrink-0 text-[13px] text-faint tabular-nums max-sm:hidden">{t("quran.surahCount", { count: list.length, n: n(list.length) })}</span>
              </div>
            )}
          </div>
          <Tabs.Content value="surahs" className="outline-none">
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
          <Tabs.Content value="juzs" className="outline-none">
            {(juzs.isPending || chapters.isPending) && <RowsSkeleton count={18} />}
            {juzs.data && chapters.data && <JuzRows juzs={juzs.data} chapters={chapters.data} />}
          </Tabs.Content>
          <Tabs.Content value="saved" className="outline-none">
            <SavedRows />
          </Tabs.Content>
        </Tabs.Root>
      )}
    </section>
  );
}
