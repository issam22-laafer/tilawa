import { useTranslation } from "react-i18next";
import { Heart } from "lucide-react";
import { Link } from "react-router-dom";
import { IconButton } from "@/components/ui/IconButton";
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
  // A hairline row: the name in ink, the riwayah in muted under it, the surah count on the end side, a heart.
  return (
    <li className="relative">
      <Link to={`/listen/${r.id}`} className="list-row list-row-link pe-12">
        <span className="min-w-0 flex-1">
          <span className="list-title block truncate">{name}</span>
          <span className="block truncate text-[14px] text-text-2">{lang === "ar" ? m?.rewaya_ar : m?.rewaya_en}</span>
        </span>
        <span className="shrink-0 text-[13px] text-text-3">{t("listen.surahCount", { count: total, n: n(total) })}</span>
      </Link>
      <span className="absolute end-0 top-1/2 -translate-y-1/2">
        <IconButton
          label={fav ? t("player.unfavorite") : t("player.favorite")}
          aria-pressed={fav}
          className={fav ? "!text-accent" : ""}
          onClick={() => {
            if (!m) return;
            const p = usePlayer.getState();
            if (!p.extraReciters[m.id]) p.set({ extraReciters: { ...p.extraReciters, [m.id]: m } });
            toggleFav(fav ? (r.moshaf.find((x) => favs.includes(x.id))?.id ?? m.id) : m.id);
          }}
        >
          <Heart size={20} strokeWidth={1.5} fill={fav ? "currentColor" : "none"} />
        </IconButton>
      </span>
    </li>
  );
}
