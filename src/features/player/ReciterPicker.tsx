import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { SearchField } from "@/components/ui/SearchField";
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
import { followsAyah } from "./follow";
import { compareMoshaf, isHafs } from "./choose";
import { Chip } from "@/components/ui/Chip";
import { useDownloads } from "@/lib/offline";
import { LoadErrorOrOffline } from "@/components/ui/OfflineNote";
import { Button } from "@/components/ui/Button";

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
        <span className={`block ${active ? "font-semibold text-recite-text" : needsNet ? "text-muted" : "text-ink"}`}>{reciterName(r, lang)}</span>
        <span className="block text-[13px] text-muted">
          {styleLabel(r)}
          {/* Whether the reader can follow along with this recording (follow.ts). */}
          <span className={followsAyah(r) ? "text-accent" : ""}> · {t(r.engine === "segments" ? "player.followsWord" : r.engine === "ayah" ? "player.followsAyah" : "player.noFollow")}</span>
          {/* The reader shows the Hafs text: say when this recording reads differently. */}
          {!isHafs(r) && <span className="text-warning"> · {t("player.otherRiwayah")}</span>}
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
  // Only reciters the reader can follow along with (timed or per-ayah recordings).
  const [followOnly, setFollowOnly] = useState(false);
  const mp3 = useMp3Reciters(lang);
  const nq = normalizeArabic(q);

  const match = (r: Reciter) => !nq || normalizeArabic(`${r.name_ar} ${r.name_en}`).includes(nq);

  // Library reciters, de-duplicated against the curated list by name + style + rewaya. When one reciter has
  // several recordings of the same kind, keep the most complete one (not whichever the catalogue lists first),
  // unless one of them is already in use or a favourite.
  const more = useMemo<Reciter[]>(() => {
    if (!mp3.data) return [];
    const key = (r: Reciter) => `${firstLast(r.name_ar)}|${r.style}|${normalizeArabic(r.rewaya_ar)}`;
    const curated = new Set(CURATED.map(key));
    const best = new Map<string, Reciter & { engine: "surah" }>();
    for (const rec of mp3.data)
      for (const m of rec.moshaf) {
        const k = key(m);
        if (curated.has(k)) continue;
        const kept = best.get(k);
        const keep = (x: Reciter) => x.id === current || favIds.includes(x.id);
        if (!kept || (!keep(kept) && (keep(m) || compareMoshaf(m, kept) < 0))) best.set(k, m);
      }
    return [...best.values()];
  }, [mp3.data, current, favIds]);

  const pick = (r: Reciter) => {
    setReciter(r.id, r);
    set({ pickerOpen: false });
  };

  const all = [...CURATED, ...Object.values(extra), ...more];
  const favorites = (favIds.map((id) => all.find((r) => r.id === id)).filter(Boolean) as Reciter[]).filter((r) => !followOnly || followsAyah(r));
  const featured = CURATED.filter((r) => r.featured);
  const curatedList = CURATED.filter(match);
  const moreList = followOnly ? [] : (nq || showMore ? more : []).filter(match).slice(0, nq ? 60 : 120);

  return (
    <Sheet open={open} onOpenChange={(o) => set({ pickerOpen: o })} title={t("player.chooseReciter")} variant="center">
      <SearchField data-autofocus label={t("player.searchReciter")} value={q} onValueChange={setQ} />
      <div className="mt-3">
        <Chip selected={followOnly} onClick={() => setFollowOnly(!followOnly)}>
          {t("player.followFilter")}
        </Chip>
      </div>

      {!nq && (
        <>
          <h3 className="mt-6 text-[13px] text-muted">{t("player.featured")}</h3>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-[15px]">
            {featured.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => pick(r)}
                className={`link ${r.id === current ? "text-recite-text" : ""}`}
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

      {!followOnly && <h3 className="mt-6 text-[13px] text-muted">{t("player.moreReciters")}</h3>}
      {!followOnly && mp3.isPending && (nq || showMore) && <div className="skeleton mt-3 h-20" />}
      {!followOnly && mp3.isError && <LoadErrorOrOffline onRetry={() => mp3.refetch()} />}
      {!followOnly && !nq && !showMore && (
        <Button variant="ghost" size="sm" className="mt-2 -ms-3" onClick={() => setShowMore(true)}>
          {t("player.showMoreReciters")}
        </Button>
      )}
      <ul>
        {moreList.map((r) => (
          <Row key={r.id} r={r} active={r.id === current} onPick={() => pick(r)} />
        ))}
      </ul>
    </Sheet>
  );
}
