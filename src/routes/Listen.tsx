import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Select } from "@/components/ui/Controls";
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

  return (
    <section className="pt-14 sm:pt-[72px]">
      <title>{`${t("nav.listen")} | ${t("site.name")}`}</title>
      <meta name="description" content={t("listen.metaDescription")} />
      <h1 className="font-display text-[26px] font-bold">{t("nav.listen")}</h1>
      <p className="mt-1 text-[14px] text-muted">{t("listen.intro")}</p>

      <div className="mt-8 grid max-w-[760px] gap-6 sm:grid-cols-[1fr_240px]">
        <input
          type="search"
          className="field text-[16px]"
          placeholder={t("player.searchReciter")}
          aria-label={t("player.searchReciter")}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <Select<number>
          label={t("listen.rewaya")}
          value={rewaya}
          onChange={setRewaya}
          options={[{ value: 0, label: t("listen.allRiwayat") }, ...(riwayat.data ?? []).map((r) => ({ value: r.id, label: r.name }))]}
        />
      </div>

      <nav className="mt-6 flex flex-wrap gap-1 text-[15px]" aria-label={t("listen.letters")}>
        <button type="button" onClick={() => setLetter("")} className={`min-h-9 px-2 ${!letter ? "text-accent" : "text-muted hover:text-ink"}`} aria-pressed={!letter}>
          {t("quran.all")}
        </button>
        {letters.map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => setLetter(l === letter ? "" : l)}
            className={`inline-flex min-h-9 min-w-9 items-center justify-center ${l === letter ? "text-accent" : "text-muted hover:text-ink"}`}
            aria-pressed={l === letter}
          >
            {l}
          </button>
        ))}
      </nav>

      <div className="mt-6">
        {reciters.isPending && <RowsSkeleton count={12} />}
        {reciters.isError && (
          <p className="py-6 text-error">
            {t("common.loadError")}{" "}
            <button type="button" className="link" onClick={() => reciters.refetch()}>
              {t("common.retry")}
            </button>
          </p>
        )}
        {reciters.data && list.length === 0 && <p className="py-6 text-muted">{t("palette.noResults")}</p>}
        <ul className={ROWS_GRID}>
          {list.map((r) => (
            <li key={r.id}>
              <Link to={`/listen/${r.id}`} className="group flex items-baseline justify-between gap-4 border-b border-rule py-4">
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
