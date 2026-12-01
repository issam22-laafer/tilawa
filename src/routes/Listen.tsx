import { useMemo, useState } from "react";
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
import { ROWS_GRID, RowsSkeleton } from "@/features/quran/IndexRows";
import { useMp3Reciters, useRiwayat } from "@/lib/api/mp3quran";
import { normalizeArabic } from "@/lib/arabic-normalize";
import { useNumber } from "@/lib/format";

export default function Listen() {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const reciters = useMp3Reciters(lang);
  const riwayat = useRiwayat(lang);
  const [q, setQ] = useState("");
  const [rewaya, setRewaya] = useState(0);
  const [letter, setLetter] = useState("");

  const name = (r: { name_ar: string; name_en: string }) => (lang === "ar" ? r.name_ar : r.name_en);
  const reciterId = usePlayer((s) => s.reciterId);
  const current = getReciter(reciterId);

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

  // Riwayat that actually have reciters, most common first.
  const riwayaChips = useMemo(() => {
    const count = new Map<number, number>();
    for (const r of reciters.data ?? []) for (const id of new Set(r.moshaf.map((m) => m.rewayaId))) count.set(id, (count.get(id) ?? 0) + 1);
    return (riwayat.data ?? []).filter((r) => count.has(r.id)).sort((a, b) => (count.get(b.id) ?? 0) - (count.get(a.id) ?? 0));
  }, [reciters.data, riwayat.data]);

  return (
    <section className="pt-14 sm:pt-[72px]">
      <title>{`${t("nav.listen")} | ${t("site.name")}`}</title>
      <meta name="description" content={t("listen.metaDescription")} />
      <h1 className="font-display text-[26px] font-bold">{t("nav.listen")}</h1>
      <p className="mt-1 text-[14px] text-muted">{t("listen.intro")}</p>

      {/* The reciter in use: one tap to their surah list (the screen's primary action). */}
      <Link
        to={`/listen/${current.id}`}
        className="press mt-6 flex max-w-[560px] items-center gap-4 rounded-[12px] border border-rule bg-surface p-4 hover:bg-ink/[.03]"
      >
        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent/10 font-display text-[20px] font-bold text-accent" aria-hidden="true">
          {reciterName(current, lang).replace(/^(ال|الشيخ\s)/, "").trim()[0]}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] text-muted">{t("listen.yourReciter")}</span>
          <span className="block truncate font-display text-[19px] font-bold leading-snug">{reciterName(current, lang)}</span>
        </span>
        <span className={buttonClass("primary", "sm", "shrink-0 max-sm:hidden")}>{t("listen.openReciter")}</span>
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent sm:hidden" aria-hidden="true">
          <Fwd />
        </span>
      </Link>

      <div className="mt-8 max-w-[560px]">
        <SearchField size="lg" label={t("player.searchReciter")} value={q} onValueChange={setQ} />
      </div>

      {/* Sticky under the app bar: riwaya, then the alphabetical index, both as scrolling chip rows. */}
      <div
        className="sticky z-20 mt-6 -mx-[var(--page-pad)] space-y-2 bg-bg/95 px-[var(--page-pad)] pt-2 pb-3 backdrop-blur md:mx-0 md:px-0"
        style={{ top: "var(--header-h, 0px)" }}
      >
        <div className="flex items-center gap-3">
          <ChipRow label={t("listen.rewaya")} className="flex-1">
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
          <span className="shrink-0 text-[13px] text-faint tabular-nums max-sm:hidden">{t("listen.reciterCount", { count: list.length, n: n(list.length) })}</span>
        </div>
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

      <div className="mt-2">
        {reciters.isPending && <RowsSkeleton count={12} />}
        {reciters.isError && <LoadErrorOrOffline onRetry={() => reciters.refetch()} offlineKey="offline.listenNotSaved" />}
        {reciters.data && list.length === 0 && <p className="py-6 text-muted">{t("palette.noResults")}</p>}
        <ul className={ROWS_GRID}>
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
    </section>
  );
}
