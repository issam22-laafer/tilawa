import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import * as Tabs from "@radix-ui/react-tabs";
import { TAB } from "@/components/ui/tabStyle";
import { TextToggle } from "@/components/ui/Controls";
import { ROWS_GRID } from "@/features/quran/IndexRows";
import { DEFAULT_COLLECTION, useLibrary } from "@/features/library/store";
import { KhatmaPlanner } from "@/features/library/KhatmaPlanner";
import { getReciter, setReciter } from "@/features/player/engine";
import { reciterName } from "@/features/player/reciters";
import { usePlayer } from "@/features/player/store";
import { useChapters } from "@/lib/api/quran";
import { normalizeArabic } from "@/lib/arabic-normalize";
import { useNumber } from "@/lib/format";

function useSurahName() {
  const { lang } = useNumber();
  const { data } = useChapters();
  return (s: number) => {
    const c = data?.[s - 1];
    return c ? (lang === "ar" ? c.name_arabic : c.name_simple) : String(s);
  };
}

function Bookmarks() {
  const { t } = useTranslation();
  const { n } = useNumber();
  const name = useSurahName();
  const lib = useLibrary();
  const [filter, setFilter] = useState<string>("all");
  const [newName, setNewName] = useState("");
  const label = (c: string) => (c === DEFAULT_COLLECTION ? t("library.general") : c);
  const list = filter === "all" ? lib.bookmarks : lib.bookmarks.filter((b) => b.collection === filter);

  return (
    <div className="py-4">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <TextToggle<string>
          className="text-[14px]"
          label={t("library.collections")}
          value={filter}
          onChange={setFilter}
          options={[{ value: "all", label: t("quran.all") }, ...lib.collections.map((c) => ({ value: c, label: label(c) }))]}
        />
        <form
          className="flex items-baseline gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (newName.trim()) lib.addCollection(newName.trim());
            setNewName("");
          }}
        >
          <input
            className="field w-40 py-2 text-[14px]"
            placeholder={t("library.newCollection")}
            aria-label={t("library.newCollection")}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <button type="submit" className="link min-h-9 px-1 text-[14px]">
            {t("library.add")}
          </button>
        </form>
      </div>
      {list.length === 0 ? (
        <div className="py-10">
          <p className="font-display text-[23px] font-bold">{t("index.savedEmpty")}</p>
          <p className="mt-1 text-muted">{t("index.savedEmptyHint")}</p>
        </div>
      ) : (
        <ul className={`mt-4 ${ROWS_GRID}`}>
          {list.map((b) => {
            const [s, a] = b.key.split(":").map(Number);
            return (
              <li key={b.key} className="flex items-baseline gap-3 border-b border-rule py-4">
                <Link to={`/surah/${s}/${a}`} className="min-w-0 flex-1 hover:text-accent">
                  <span className="font-display text-[22px] font-bold">{name(s)}</span>
                  <span className="text-[13px] text-muted"> · {n(a)}</span>
                </Link>
                <select
                  aria-label={t("library.collections")}
                  className="min-h-9 max-w-28 border-b border-rule bg-transparent text-[13px] text-muted"
                  value={b.collection}
                  onChange={(e) => lib.setBookmarkCollection(b.key, e.target.value)}
                >
                  {lib.collections.map((c) => (
                    <option key={c} value={c} className="bg-bg">
                      {label(c)}
                    </option>
                  ))}
                </select>
                <button type="button" className="link min-h-9 px-1 text-[13px] text-muted" onClick={() => lib.toggleBookmark(b.key)}>
                  {t("common.remove")}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Notes() {
  const { t } = useTranslation();
  const { n } = useNumber();
  const name = useSurahName();
  const notes = useLibrary((s) => s.notes);
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const nq = normalizeArabic(q);
    return Object.values(notes)
      .filter((x) => !nq || normalizeArabic(x.text).includes(nq))
      .sort((a, b) => b.at - a.at);
  }, [notes, q]);

  return (
    <div className="py-4">
      <input
        type="search"
        className="field max-w-[520px]"
        placeholder={t("library.searchNotes")}
        aria-label={t("library.searchNotes")}
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {list.length === 0 ? (
        <p className="py-8 text-muted">{t("library.noNotes")}</p>
      ) : (
        <ul className="mt-4">
          {list.map((x) => {
            const [s, a] = x.key.split(":").map(Number);
            return (
              <li key={x.key} className="border-b border-rule py-4">
                <Link to={`/surah/${s}/${a}`} className="text-[14px] text-muted hover:text-accent">
                  {name(s)} · {n(a)}
                </Link>
                <p className="mt-1 whitespace-pre-line leading-[1.8]">{x.text}</p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function History() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const name = useSurahName();
  const history = useLibrary((s) => s.history);
  const fmt = new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  if (!history.length) return <p className="py-8 text-muted">{t("library.noHistory")}</p>;
  return (
    <ul className={`py-4 ${ROWS_GRID}`}>
      {history.map((h) => (
        <li key={h.surah}>
          <Link to={`/surah/${h.surah}/${h.ayah}`} className="group flex items-baseline justify-between gap-4 border-b border-rule py-4">
            <span>
              <span className="font-display text-[22px] font-bold group-hover:text-accent">{name(h.surah)}</span>
              <span className="text-[13px] text-muted"> · {n(h.ayah)}</span>
            </span>
            <span className="text-[13px] text-muted">{fmt.format(h.at)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Reciters() {
  const { t } = useTranslation();
  const { lang } = useNumber();
  const favs = useLibrary((s) => s.favoriteReciters);
  const toggleFav = useLibrary((s) => s.toggleFavoriteReciter);
  const current = usePlayer((s) => s.reciterId);
  if (!favs.length)
    return (
      <p className="py-8 text-muted">
        {t("library.noReciters")}{" "}
        <Link to="/listen" className="link">
          {t("nav.listen")}
        </Link>
      </p>
    );
  return (
    <ul className={`py-4 ${ROWS_GRID}`}>
      {favs.map((id) => {
        const r = getReciter(id);
        return (
          <li key={id} className="flex items-baseline justify-between gap-3 border-b border-rule py-4">
            <span className={id === current ? "text-accent" : ""}>{reciterName(r, lang)}</span>
            <span className="flex gap-4 text-[13px]">
              {id !== current && (
                <button type="button" className="link" onClick={() => setReciter(id, r)}>
                  {t("library.useReciter")}
                </button>
              )}
              <button type="button" className="link text-muted" onClick={() => toggleFav(id)}>
                {t("common.remove")}
              </button>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export default function Library() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") ?? "saved";

  return (
    <section className="pt-14 sm:pt-[72px]">
      <title>{`${t("nav.library")} | ${t("site.name")}`}</title>
      <h1 className="font-display text-[26px] font-bold">{t("nav.library")}</h1>
      <p className="mt-1 text-[14px] text-muted">{t("library.localOnly")}</p>

      <Tabs.Root value={tab} onValueChange={(v) => setParams({ tab: v }, { replace: true })} className="mt-10">
        <Tabs.List className="flex gap-x-8 gap-y-2 overflow-x-auto border-b border-rule" aria-label={t("nav.library")}>
          {(["saved", "notes", "history", "reciters", "khatma"] as const).map((v) => (
            <Tabs.Trigger key={v} value={v} className={`${TAB} shrink-0 text-[22px]`}>
              {t(`library.${v}`)}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        <Tabs.Content value="saved" className="outline-none">
          <Bookmarks />
        </Tabs.Content>
        <Tabs.Content value="notes" className="outline-none">
          <Notes />
        </Tabs.Content>
        <Tabs.Content value="history" className="outline-none">
          <History />
        </Tabs.Content>
        <Tabs.Content value="reciters" className="outline-none">
          <Reciters />
        </Tabs.Content>
        <Tabs.Content value="khatma" className="outline-none">
          <KhatmaPlanner />
          <div className="mt-[72px] max-w-[640px] border-t border-rule pt-8">
            <h2 className="font-display text-[24px] font-bold">{t("library.hifz")}</h2>
            <p className="mt-2 leading-[1.8] text-muted">{t("library.hifzBody")}</p>
          </div>
        </Tabs.Content>
      </Tabs.Root>
    </section>
  );
}
