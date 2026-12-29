import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ROWS_GRID, RowsSkeleton } from "@/features/quran/IndexRows";
import { SegmentedControl } from "@/components/ui/Controls";
import { useTranslation } from "react-i18next";
import { Play, SearchX } from "lucide-react";
import { FilterBar, FilterMenu, SortMenu } from "@/components/ui/Filters";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";
import { Chip } from "@/components/ui/Chip";
import { EmptyState, PageHeader, SectionHeader } from "@/components/ui/Page";
import { useLibrary } from "@/features/library/store";
import { useReciterLibrary, useRiwayat, type LibraryReciter } from "@/lib/api/mp3quran";
import { FollowReciterRow, ReciterCard } from "@/features/player/ReciterCard";
import { CURATED, reciterName, WARSH } from "@/features/player/reciters";
import { getReciter, playStopped } from "@/features/player/engine";
import { usePlayer } from "@/features/player/store";
import { useChapters } from "@/lib/api/quran";
import { fameRank } from "@/features/player/fame";
import { followsAyah } from "@/features/player/follow";
import { nameMatches } from "@/lib/arabic-normalize";
import { useNumber } from "@/lib/format";

const STYLES = ["murattal", "mujawwad", "muallim"] as const;

export default function Listen() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const reciters = useReciterLibrary(lang);
  const riwayat = useRiwayat(lang);
  const favs = useLibrary((s) => s.favoriteReciters);
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState("");
  // Filters live in the URL (all optional; /listen alone works as before).
  const rewaya = Number(params.get("riwayah") ?? 0) || 0;
  const style = (STYLES as readonly string[]).includes(params.get("style") ?? "") ? (params.get("style") as (typeof STYLES)[number]) : null;
  const full = params.get("full") === "1";
  const sort = params.get("sort") === "az" ? "az" : "default";
  const letter = params.get("letter") ?? "";
  // "Follows the ayah": the timed / per-ayah recordings the reader can follow (all Hafs, complete), not mp3quran's.
  const follow = params.get("follow") === "1";
  const setParam = (key: string, value: string | null) => {
    const p = new URLSearchParams(params);
    if (value) p.set(key, value);
    else p.delete(key);
    setParams(p, { replace: true });
  };
  const clear = () => {
    setParams({}, { replace: true });
    setQ("");
  };

  const name = (r: LibraryReciter) => (lang === "ar" ? r.name_ar : r.name_en);
  // One recording has to be all that is asked: not Warsh in one and complete in another.
  const wanted = (m: LibraryReciter["moshaf"][number]) => (!rewaya || m.rewayaId === rewaya) && (!style || m.style === style) && (!full || m.surahs.length >= 114);
  const list = useMemo(() => {
    const out = (reciters.data ?? []).filter(
      (r) =>
        nameMatches(`${r.name_ar} ${r.name_en}`, q) &&
        r.moshaf.some(wanted) &&
        (!letter || r.letter === letter),
    );
    return [...out].sort((a, b) => (sort === "az" ? name(a).localeCompare(name(b), lang) : fameRank(a.name_ar) - fameRank(b.name_ar)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reciters.data, q, rewaya, style, full, sort, letter, lang]);
  const followList = useMemo(() => {
    const out = [...CURATED, ...WARSH].filter((r) => followsAyah(r) && nameMatches(`${r.name_ar} ${r.name_en}`, q) && (!style || r.style === style));
    return sort === "az" ? [...out].sort((a, b) => reciterName(a, lang).localeCompare(reciterName(b, lang), lang)) : out;
  }, [q, style, sort, lang]);
  const favourites = useMemo(() => (reciters.data ?? []).filter((r) => r.moshaf.some((m) => favs.includes(m.id))), [reciters.data, favs]);
  // Those of the reader's own list, which have no page in the library.
  const houseFavourites = [...CURATED, ...WARSH].filter((r) => favs.includes(r.id) && !favourites.some((x) => x.moshaf.some((m) => m.id === r.id)));

  // Riwayat that have reciters, the ones that matter in Morocco first (Hafs, Warsh, Qalun), then by count.
  const riwayaCount = useMemo(() => {
    const count = new Map<number, number>();
    for (const r of reciters.data ?? []) for (const id of new Set(r.moshaf.map((m) => m.rewayaId))) count.set(id, (count.get(id) ?? 0) + 1);
    return count;
  }, [reciters.data]);
  const riwayaChips = useMemo(() => {
    const count = riwayaCount;
    const rank = (nm: string) => (/حفص|hafs/i.test(nm) ? 0 : /ورش|warsh/i.test(nm) ? 1 : /قالون|qalun|qaloun/i.test(nm) ? 2 : 3);
    return (riwayat.data ?? []).filter((r) => count.has(r.id)).sort((a, b) => rank(a.name) - rank(b.name) || (count.get(b.id) ?? 0) - (count.get(a.id) ?? 0));
  }, [riwayat.data, riwayaCount]);
  const filtered = !!(rewaya || style || full || sort !== "default" || q || letter || follow);
  // Initial letters that have reciters, in the alphabet of the UI language.
  const letters = [...new Set((reciters.data ?? []).map((r) => r.letter).filter(Boolean))].sort((a, b) => a.localeCompare(b, lang));

  const shown = follow ? followList.length : list.length;
  const summaryText = [
    t("listen.reciterCount", { count: shown, n: n(shown) }),
    follow ? t("player.followFilter") : null,
    !follow && rewaya ? riwayaChips.find((r) => r.id === rewaya)?.name : null,
    style ? t(`listen.style_${style}`) : null,
    !follow && full ? t("listen.fullOnly") : null,
    !follow ? letter || null : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <section className="page mx-auto max-w-[var(--w-grid)]">
      <title>{`${t("nav.listen")} · ${t("listen.titleTail")} · ${t("site.name")}`}</title>
      <meta name="description" content={t("listen.metaDescription")} />
      <PageHeader title={t("nav.listen")} subtitle={reciters.data ? t("listen.reciterCount", { count: reciters.data.length, n: n(reciters.data.length) }) : t("listen.intro")} />

      <CarryOn />

      {favourites.length + houseFavourites.length > 0 && (
        <section className="mt-10 md:mt-20" aria-labelledby="fav-h">
          <SectionHeader id="fav-h" title={t("listen.favourites")} />
          <ul className={`mt-2 ${ROWS_GRID}`}>
            {favourites.map((r) => (
              <ReciterCard key={r.id} r={r} />
            ))}
            {houseFavourites.map((r) => (
              <FollowReciterRow key={r.id} r={r} />
            ))}
          </ul>
        </section>
      )}

      <FilterBar
        search={{ value: q, onChange: setQ, label: t("player.searchReciter") }}
        view={
          <SegmentedControl
            label={t("listen.style")}
            value={style ?? "all"}
            onChange={(v) => setParam("style", v === "all" ? null : v)}
            options={[{ value: "all", label: t("quran.all") }, ...STYLES.map((st) => ({ value: st, label: t(`listen.style_${st}`) }))]}
          />
        }
        summary={filtered && (follow || reciters.data) ? { text: summaryText, onReset: clear } : null}
      >
        <Chip selected={follow} onClick={() => setParam("follow", follow ? null : "1")}>
          {t("player.followFilter")}
        </Chip>
        {!follow && letters.length > 0 && (
          <FilterMenu
            label={t("listen.letterAny")}
            value={letter}
            defaultValue=""
            onChange={(v) => setParam("letter", v || null)}
            options={[{ value: "", label: t("quran.all") }, ...letters.map((l) => ({ value: l, label: l }))]}
          />
        )}
        {!follow && (
          <FilterMenu
            label={t("listen.rewaya")}
            value={rewaya}
            defaultValue={0}
            onChange={(v) => setParam("riwayah", v ? String(v) : null)}
            options={[{ value: 0, label: t("quran.all") }, ...riwayaChips.map((r) => ({ value: r.id, label: r.name.replace(/^Rewayat\s+/i, ""), count: riwayaCount.get(r.id) }))]}
          />
        )}
        {!follow && (
          <Chip selected={full} onClick={() => setParam("full", full ? null : "1")}>
            {t("listen.fullOnly")}
          </Chip>
        )}
        <SortMenu
          label={t("quran.sort")}
          value={sort}
          onChange={(v) => setParam("sort", v === "default" ? null : v)}
          options={[
            { value: "default", label: t("listen.wellKnown") },
            { value: "az", label: t("listen.sort_az") },
          ]}
        />
      </FilterBar>

      {follow ? (
        <div className="mt-4">
          <p className="mb-3 text-[14px] text-text-2">{t("listen.followHint")}</p>
          {followList.length === 0 && <EmptyState icon={SearchX} title={t("listen.noMatch")} action={{ onClick: clear, label: t("listen.clearFilters") }} />}
          <ul className={ROWS_GRID} aria-label={t("listen.followTitle")}>
            {followList.map((r) => (
              <FollowReciterRow key={r.id} r={r} />
            ))}
          </ul>
        </div>
      ) : (
        <div className="mt-4">
          {reciters.isPending && <RowsSkeleton count={10} />}
          {reciters.isError && <LoadErrorOrOffline onRetry={() => reciters.refetch()} offlineKey="offline.listenNotSaved" />}
          {!reciters.isError && reciters.data && list.length === 0 && <EmptyState icon={SearchX} title={t("listen.noMatch")} action={{ onClick: clear, label: t("listen.clearFilters") }} />}
          {/* Only once loaded: an empty list under the placeholder jumped up when the catalogue arrived. */}
          {reciters.data && (
            <ul className={ROWS_GRID}>
              {list.map((r) => (
                <ReciterCard key={r.id} r={r} only={rewaya || style || full ? wanted : undefined} />
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

/** After the app was closed: the surah one was listening to, from the ayah reached. */
function CarryOn() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const idle = usePlayer((s) => s.status === "idle");
  const at = usePlayer((s) => s.stopped);
  const { data: chapters } = useChapters();
  const ch = at && chapters?.[at.surah - 1];
  if (!idle || !at || !ch) return null;
  const ayah = at.warshAyah ?? at.ayah;
  return (
    <button type="button" onClick={playStopped} className="press card mt-6 flex w-full items-center gap-4 p-4 text-start hover:border-accent">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent">
        <Play size={18} fill="currentColor" strokeWidth={0} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] text-text-2">{t("listen.carryOn")}</span>
        <span className="block text-[17px] font-semibold text-text">
          {lang === "ar" ? `سورة ${ch.name_arabic}` : ch.name_simple}
          {ayah && ayah > 1 ? ` · ${t("quran.ayahN", { n: n(Math.floor(ayah)) })}` : ""}
        </span>
        <span className="block truncate text-[14px] text-text-2">{reciterName(getReciter(at.reciterId), lang)}</span>
      </span>
    </button>
  );
}
