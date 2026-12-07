import { useTranslation } from "react-i18next";
import { Heart } from "lucide-react";
import { Avatar } from "@/components/ui/Display";
import { TileCard } from "@/components/ui/Card";
import { useLibrary } from "@/features/library/store";
import { usePlayer } from "@/features/player/store";
import type { LibraryReciter } from "@/lib/api/mp3quran";
import { useNumber } from "@/lib/format";

/** Reciter card: initials avatar, name, riwayah, surah count, and a heart for favourites. */
export function ReciterCard({ r }: { r: LibraryReciter }) {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const favs = useLibrary((s) => s.favoriteReciters);
  const toggleFav = useLibrary((s) => s.toggleFavoriteReciter);
  const m = r.moshaf[0];
  const fav = r.moshaf.some((x) => favs.includes(x.id));
  const name = lang === "ar" ? r.name_ar : r.name_en;
  const total = Math.max(...r.moshaf.map((x) => x.surahs.length));
  return (
    <TileCard
      to={`/listen/${r.id}`}
      visual={<Avatar name={name} />}
      title={name}
      subtitle={lang === "ar" ? m?.rewaya_ar : m?.rewaya_en}
      meta={t("listen.surahCount", { count: total, n: n(total) })}
      action={
        <button
          type="button"
          aria-pressed={fav}
          aria-label={fav ? t("player.unfavorite") : t("player.favorite")}
          onClick={() => {
            if (!m) return;
            const p = usePlayer.getState();
            if (!p.extraReciters[m.id]) p.set({ extraReciters: { ...p.extraReciters, [m.id]: m } });
            toggleFav(fav ? (r.moshaf.find((x) => favs.includes(x.id))?.id ?? m.id) : m.id);
          }}
          className={`inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface-2 ${fav ? "text-accent" : "text-text-3"}`}
        >
          <Heart size={20} strokeWidth={1.5} fill={fav ? "currentColor" : "none"} aria-hidden="true" />
        </button>
      }
    />
  );
}

