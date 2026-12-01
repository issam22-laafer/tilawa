import { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { SearchField } from "@/components/ui/SearchField";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";
import { Chip, ChipRow } from "@/components/ui/Chip";
import { buttonClass } from "@/components/ui/Button";
import { Fwd } from "@/components/ui/Fwd";
import { getReciter } from "@/features/player/engine";
import { reciterName } from "@/features/player/reciters";
import { usePlayer } from "@/features/player/store";
import { RowsSkeleton } from "@/features/quran/IndexRows";
import { useMp3Reciters, useRiwayat } from "@/lib/api/mp3quran";
import { normalizeArabic } from "@/lib/arabic-normalize";
import { useNumber } from "@/lib/format";
import { PageHeader } from "@/components/ui/Page";

export default function Listen() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const reciters = useMp3Reciters(lang);
  const riwayat = useRiwayat(lang);
  const [q, setQ] = useState("");
  const [rewaya, setRewaya] = useState(0);
  const [letter, setLetter] = useState("");
  const [allRiwayat, setAllRiwayat] = useState(false);

  const name = (r: { name_ar: string; name_en: string }) => (lang === "ar" ? r.name_ar : r.name_en);
  const reciterId = usePlayer((s) => s.reciterId);
  const current = getReciter(reciterId);
  const setPlayer = usePlayer((s) => s.set);
  // mp3quran reciters ("mp3q-<reciter>-<moshaf>") have a page; curated ones open the picker.
  const mp3Id = /^mp3q-(\d+)-/.exec(current.id)?.[1] ?? null;

  const letters = useMemo(() => {
    const set = new Set((reciters.data ?? []).map((r) => r.letter).filter(Boolean));
    return [...set].sort((a, b) => a.localeCompare(b, lang));
  }, [reciters.data, lang]);

  const list = useMemo(() => {
    const nq = normalizeArabic(q);
    return (reciters.data ?? []).filter(
      (r) =>
        (!nq || normalizeArabic(`${r.name_ar} ${r.name_en}`).includes(nq)) &&
        (!rewaya || r.moshaf.some((m) => m.rewayaId === rewaya)) &&
        (!letter || r.letter === letter),
    );
  }, [reciters.data, q, rewaya, letter]);

  // Riwayat that actually have reciters, most common first (with counts for the desktop panel).
  const riwayaCount = useMemo(() => {
    const count = new Map<number, number>();
    for (const r of reciters.data ?? []) for (const id of new Set(r.moshaf.map((m) => m.rewayaId))) count.set(id, (count.get(id) ?? 0) + 1);
    return count;
  }, [reciters.data]);
  const riwayaChips = useMemo(
    () => (riwayat.data ?? []).filter((r) => riwayaCount.has(r.id)).sort((a, b) => (riwayaCount.get(b.id) ?? 0) - (riwayaCount.get(a.id) ?? 0)),
    [riwayat.data, riwayaCount],
  );

  return (
    <section className="pt-14 sm:pt-[72px]">
      <title>{`${t("nav.listen")} | ${t("site.name")}`}</title>
      <meta name="description" content={t("listen.metaDescription")} />
      <PageHeader title={<>{t("nav.listen")}</>} />
      <p className="mt-1 text-[14px] text-muted">{t("listen.intro")}</p>

      {/* The reciter in use: their surah list (mp3quran reciters have a page), otherwise the reciter picker. */}
      {(() => {
        const cls = "press mt-6 flex w-full max-w-[560px] items-center gap-4 rounded-[12px] border border-rule bg-surface p-4 text-start hover:bg-ink/[.03]";
        const body = (
          <>
        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent/10 font-display text-[20px] font-bold text-accent" aria-hidden="true">
              {reciterName(current, lang).replace(/^(ال|الشيخ\s)/, "").trim()[0]}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] text-muted">{t("listen.yourReciter")}</span>
              <span className="block truncate font-display text-[19px] font-bold leading-snug">{reciterName(current, lang)}</span>
            </span>
            <span className={buttonClass("primary", "sm", "shrink-0 max-sm:hidden")}>{mp3Id ? t("listen.openReciter") : t("player.changeReciter")}</span>
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent sm:hidden" aria-hidden="true">
              <Fwd />
            </span>
              </>
        );
        return mp3Id ? (
          <Link to={`/listen/${mp3Id}`} className={cls}>
            {body}
          </Link>
        ) : (
          <button type="button" className={cls} onClick={() => setPlayer({ pickerOpen: true })}>
            {body}
          </button>
        );
      })()}

      <div className="mt-8 max-w-[560px]">
        <SearchField size="lg" label={t("player.searchReciter")} value={q} onValueChange={setQ} />
      </div>

      {/* Phones: sticky chip rows under the app bar (scroll sideways with a finger). */}
      <div
        className="sticky z-20 mt-6 -mx-[var(--page-pad)] space-y-2 bg-bg/95 px-[var(--page-pad)] pt-2 pb-3 backdrop-blur md:hidden"
        style={{ top: "var(--header-h, 0px)" }}
      >
        <ChipRow label={t("listen.rewaya")}>
          <Chip role="radio" selected={!rewaya} onClick={() => setRewaya(0)}>
            {t("listen.allRiwayat")}
          </Chip>
          {riwayaChips.map((r) => (
            <Chip key={r.id} role="radio" selected={rewaya === r.id} onClick={() => setRewaya(rewaya === r.id ? 0 : r.id)}>
              {r.name}
            </Chip>
          ))}
          {riwayat.isPending && [0, 1, 2].map((i) => <span key={i} className="skeleton h-9 w-28 shrink-0 rounded-full" aria-hidden="true" />)}
        </ChipRow>
        {letters.length > 0 && (
          <ChipRow label={t("listen.letters")}>
            <Chip size="sm" role="radio" selected={!letter} onClick={() => setLetter("")}>
              {t("quran.all")}
            </Chip>
            {letters.map((l) => (
              <Chip key={l} size="sm" role="radio" selected={l === letter} onClick={() => setLetter(l === letter ? "" : l)}>
                {l}
              </Chip>
            ))}
          </ChipRow>
        )}
      </div>

      {/* Desktop/tablet: a sticky filter panel beside the list — everything visible, nothing to scroll sideways. */}
      <div className="md:mt-10 md:grid md:grid-cols-[260px_minmax(0,1fr)] md:items-start md:gap-10">
        <aside className="hidden md:sticky md:block md:max-h-[calc(100dvh-var(--header-h,0px)-32px)] md:overflow-y-auto md:pe-1" style={{ top: "calc(var(--header-h, 0px) + 16px)" }} aria-label={t("listen.filters")}>
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-[14px] font-semibold text-ink tabular-nums">{t("listen.reciterCount", { count: list.length, n: n(list.length) })}</p>
            {(rewaya || letter) && (
              <button type="button" className="link text-[13px] text-muted" onClick={() => { setRewaya(0); setLetter(""); }}>
                {t("listen.clearFilters")}
              </button>
            )}
          </div>

          <h2 className="mt-5 mb-2 text-[13px] font-semibold text-muted">{t("listen.rewaya")}</h2>
          <div role="radiogroup" aria-label={t("listen.rewaya")} className="space-y-0.5">
            {[{ id: 0, name: t("listen.allRiwayat") }, ...riwayaChips.filter((r, i) => allRiwayat || i < 6 || r.id === rewaya)].map((r) => {
              const on = rewaya === r.id;
              const c = r.id ? riwayaCount.get(r.id) : (reciters.data?.length ?? 0);
              return (
                <button
                  key={r.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setRewaya(r.id)}
                  className={`flex min-h-10 w-full items-center gap-3 rounded-[8px] px-3 py-2 text-start text-[14px] leading-snug transition-colors ${
                    on ? "tint font-semibold" : "text-ink hover:bg-ink/[.06]"
                  }`}
                >
                  <span className="min-w-0 flex-1">{r.name}</span>
                  {c != null && <span className={`shrink-0 text-[12px] tabular-nums ${on ? "" : "text-faint"}`}>{n(c)}</span>}
                </button>
              );
            })}
            {riwayat.isPending && [0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-9 w-full rounded-[8px]" aria-hidden="true" />)}
          </div>
          {riwayaChips.length > 6 && (
            <button type="button" className="mt-1 flex min-h-9 items-center gap-1 px-3 text-[13px] text-muted hover:text-ink" aria-expanded={allRiwayat} onClick={() => setAllRiwayat((x) => !x)}>
              <ChevronDown size={15} strokeWidth={1.75} className={`transition-transform ${allRiwayat ? "rotate-180" : ""}`} aria-hidden="true" />
              {allRiwayat ? t("listen.fewerRiwayat") : t("listen.moreRiwayat", { n: n(riwayaChips.length - 6) })}
            </button>
          )}

          {letters.length > 0 && (
            <>
              <h2 className="mt-6 mb-2 text-[13px] font-semibold text-muted">{t("listen.letters")}</h2>
              <div role="radiogroup" aria-label={t("listen.letters")} className="grid grid-cols-6 gap-1.5">
                <button
                  type="button"
                  role="radio"
                  aria-checked={!letter}
                  onClick={() => setLetter("")}
                  className={`col-span-2 h-9 rounded-[8px] border text-[13px] transition-colors ${!letter ? "tint border-transparent font-semibold" : "border-line text-muted hover:bg-ink/[.06] hover:text-ink"}`}
                >
                  {t("quran.all")}
                </button>
                {letters.map((l) => (
                  <button
                    key={l}
                    type="button"
                    role="radio"
                    aria-checked={l === letter}
                    onClick={() => setLetter(l === letter ? "" : l)}
                    className={`h-9 rounded-[8px] border text-[14px] transition-colors ${l === letter ? "tint border-transparent font-semibold" : "border-line text-ink hover:bg-ink/[.06]"}`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </>
          )}
        </aside>

        <div className="mt-2 md:mt-0">
          {reciters.isPending && <RowsSkeleton count={12} />}
          {reciters.isError && <LoadErrorOrOffline onRetry={() => reciters.refetch()} offlineKey="offline.listenNotSaved" />}
          {reciters.data && list.length === 0 && <p className="py-6 text-muted">{t("palette.noResults")}</p>}
          <ul className="grid gap-x-10 [grid-template-columns:repeat(auto-fill,minmax(min(280px,100%),1fr))]">
            {list.map((r) => (
              <li key={r.id}>
                <Link to={`/listen/${r.id}`} className="group -mx-2 flex items-baseline justify-between gap-4 rounded-[6px] border-b border-rule px-2 py-4 hover:bg-ink/[.04]">
                  <span className="text-[17px] group-hover:text-accent">{name(r)}</span>
                  <span className="shrink-0 text-[13px] text-muted">
                    {r.moshaf.length > 1 ? t("listen.moshafCount", { count: r.moshaf.length, n: n(r.moshaf.length) }) : lang === "ar" ? r.moshaf[0]?.rewaya_ar : r.moshaf[0]?.rewaya_en}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
