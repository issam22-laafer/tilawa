import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Star } from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { IconButton } from "@/components/ui/IconButton";
import { useLibrary } from "@/features/library/store";
import { useMp3Reciters } from "@/lib/api/mp3quran";
import { normalizeArabic } from "@/lib/arabic-normalize";
import { useNumber } from "@/lib/format";
import { usePlayer } from "./store";
import { setReciter } from "./engine";
import { CURATED, reciterName, type Reciter } from "./reciters";
import { useDownloads } from "@/lib/offline";

/** Short names for the featured row, as people call them. */
const SHORT: Record<string, [string, string]> = {
  "qdc-7": ["العفاسي", "Alafasy"],
  "qdc-9": ["المنشاوي", "Al-Minshawi"],
  "qdc-6": ["الحصري", "Al-Husary"],
  "qdc-2": ["عبد الباسط", "Abdul Basit"],
  "qdc-3": ["السديس", "As-Sudais"],
  "qdc-10": ["الشريم", "Ash-Shuraim"],
  "ayah-maher": ["ماهر المعيقلي", "Maher Al-Muaiqly"],
  "qdc-97": ["ياسر الدوسري", "Yasser Ad-Dossary"],
  "ayah-ghamdi": ["سعد الغامدي", "Saad Al-Ghamdi"],
};

const firstLast = (name: string) => {
  const parts = normalizeArabic(name).split(" ").filter(Boolean);
  return `${parts[0]}|${parts[parts.length - 1]}`;
};

export function useStyleLabel() {
  const { t } = useTranslation();
  const { lang } = useNumber();
  return (r: Reciter) => `${t(`player.style.${r.style}`)} · ${lang === "ar" ? r.rewaya_ar : r.rewaya_en}`;
}

function Row({ r, active, onPick }: { r: Reciter; active: boolean; onPick: () => void }) {
  const { t } = useTranslation();
  const { lang } = useNumber();
  const styleLabel = useStyleLabel();
  const fav = useLibrary((s) => s.favoriteReciters.includes(r.id));
  // Offline, only reciters with downloaded surahs can play.
  const hasDownloads = useDownloads((s) => Object.keys(s.items).some((k) => k.startsWith(`audio:${r.id}:`)));
  const needsNet = !navigator.onLine && !hasDownloads;
  const toggleFav = useLibrary((s) => s.toggleFavoriteReciter);
  return (
    <li className="flex items-center gap-2 border-b border-rule">
      <button type="button" onClick={onPick} className="min-w-0 flex-1 py-3 text-start" aria-current={active || undefined}>
        <span className={`block ${active ? "text-accent" : needsNet ? "text-muted" : "text-ink"}`}>{reciterName(r, lang)}</span>
        <span className="block text-[13px] text-muted">
          {styleLabel(r)}
          {r.engine === "segments" && <span> · {t("player.wordSync")}</span>}
          {needsNet && <span> · {t("offline.needsInternet")}</span>}
          {hasDownloads && <span className="text-accent"> · {t("offline.hasDownloads")}</span>}
        </span>
      </button>
      <IconButton
        label={fav ? t("player.unfavorite") : t("player.favorite")}
        aria-pressed={fav}
        onClick={() => toggleFav(r.id)}
        className={fav ? "text-accent" : ""}
      >
        <Star size={18} strokeWidth={1.6} fill={fav ? "currentColor" : "none"} />
      </IconButton>
    </li>
  );
}

export function ReciterPicker() {
  const { t } = useTranslation();
  const { lang } = useNumber();
  const open = usePlayer((s) => s.pickerOpen);
  const set = usePlayer((s) => s.set);
  const current = usePlayer((s) => s.reciterId);
  const extra = usePlayer((s) => s.extraReciters);
  const favIds = useLibrary((s) => s.favoriteReciters);
  const [q, setQ] = useState("");
  const [showMore, setShowMore] = useState(false);
  const mp3 = useMp3Reciters(lang);
  const nq = normalizeArabic(q);

  const match = (r: Reciter) => !nq || normalizeArabic(`${r.name_ar} ${r.name_en}`).includes(nq);

  // Library reciters, de-duplicated against the curated list by name + style + rewaya.
  const more = useMemo<Reciter[]>(() => {
    if (!mp3.data) return [];
    const seen = new Set(CURATED.map((r) => `${firstLast(r.name_ar)}|${r.style}|${normalizeArabic(r.rewaya_ar)}`));
    const out: Reciter[] = [];
    for (const rec of mp3.data)
      for (const m of rec.moshaf) {
        const k = `${firstLast(m.name_ar)}|${m.style}|${normalizeArabic(m.rewaya_ar)}`;
        if (seen.has(k)) continue;
        seen.add(k);
        out.push(m);
      }
    return out;
  }, [mp3.data]);

  const pick = (r: Reciter) => {
    setReciter(r.id, r);
    set({ pickerOpen: false });
  };

  const all = [...CURATED, ...Object.values(extra), ...more];
  const favorites = favIds.map((id) => all.find((r) => r.id === id)).filter(Boolean) as Reciter[];
  const featured = CURATED.filter((r) => r.featured);
  const curatedList = CURATED.filter(match);
  const moreList = (nq || showMore ? more : []).filter(match).slice(0, nq ? 60 : 120);

  return (
    <Sheet open={open} onOpenChange={(o) => set({ pickerOpen: o })} title={t("player.chooseReciter")} variant="center">
      <input
        data-autofocus
        className="field text-[16px]"
        placeholder={t("player.searchReciter")}
        aria-label={t("player.searchReciter")}
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />

      {!nq && (
        <>
          <h3 className="mt-6 text-[13px] text-muted">{t("player.featured")}</h3>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-[15px]">
            {featured.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => pick(r)}
                className={`link ${r.id === current ? "text-accent" : ""}`}
              >
                {SHORT[r.id]?.[lang === "ar" ? 0 : 1] ?? reciterName(r, lang)}
              </button>
            ))}
          </p>
          {favorites.length > 0 && (
            <>
              <h3 className="mt-6 text-[13px] text-muted">{t("player.favorites")}</h3>
              <ul>
                {favorites.map((r) => (
                  <Row key={r.id} r={r} active={r.id === current} onPick={() => pick(r)} />
                ))}
              </ul>
            </>
          )}
        </>
      )}

      <h3 className="mt-6 text-[13px] text-muted">{t("player.withHighlight")}</h3>
      <ul>
        {curatedList.map((r) => (
          <Row key={r.id} r={r} active={r.id === current} onPick={() => pick(r)} />
        ))}
      </ul>

      <h3 className="mt-6 text-[13px] text-muted">{t("player.moreReciters")}</h3>
      {mp3.isPending && (nq || showMore) && <div className="skeleton mt-3 h-20" />}
      {mp3.isError && (
        <p className="mt-2 text-error">
          {t("common.loadError")}{" "}
          <button type="button" className="link" onClick={() => mp3.refetch()}>
            {t("common.retry")}
          </button>
        </p>
      )}
      {!nq && !showMore && (
        <button type="button" className="link mt-2 text-[15px]" onClick={() => setShowMore(true)}>
          {t("player.showMoreReciters")}
        </button>
      )}
      <ul>
        {moreList.map((r) => (
          <Row key={r.id} r={r} active={r.id === current} onPick={() => pick(r)} />
        ))}
      </ul>
    </Sheet>
  );
}
