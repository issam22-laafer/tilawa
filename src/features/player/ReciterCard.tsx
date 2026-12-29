import { useTranslation } from "react-i18next";
import { Heart } from "lucide-react";
import { Link } from "react-router-dom";
import { IconButton } from "@/components/ui/IconButton";
import { useLibrary } from "@/features/library/store";
import { usePlayer } from "@/features/player/store";
import type { LibraryReciter } from "@/lib/api/mp3quran";
import { useNumber } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Display";
import { useDefaultReciterId } from "./engine";
import { useReadWith } from "./useReadWith";
import { reciterName, type Reciter } from "./reciters";
import { useStyleLabel } from "./ReciterPicker";
import { preferredMoshaf } from "./choose";

/** Reciter card: initials avatar, name, riwayah, surah count, and a heart for favourites. */
export function ReciterCard({ r, only }: { r: LibraryReciter; /** The recordings the filters ask for. */ only?: (m: LibraryReciter["moshaf"][number]) => boolean }) {
  const { t } = useTranslation();
  const { n, lang, sep } = useNumber();
  const favs = useLibrary((s) => s.favoriteReciters);
  const toggleFav = useLibrary((s) => s.toggleFavoriteReciter);
  const playingId = usePlayer((s) => s.playingId);
  const defaultId = useDefaultReciterId();
  // The same recording the reciter's page opens on, so the card and the page agree.
  const asked = only ? r.moshaf.filter(only) : r.moshaf;
  const m = asked[preferredMoshaf(asked, [playingId, defaultId, ...favs])];
  const fav = r.moshaf.some((x) => favs.includes(x.id));
  const name = lang === "ar" ? r.name_ar : r.name_en;
  const total = m?.surahs.length ?? 0;
  // A hairline row: the name in ink, the riwayah in muted under it, the surah count on the end side, a heart.
  return (
    <li className="@container relative">
      <Link to={`/listen/${r.id}${only && m ? `?m=${m.id}` : ""}`} className="list-row list-row-link pe-12">
        <span className="shrink-0 @max-[280px]:hidden">
          <Avatar name={name} size={40} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="list-title line-clamp-2 block">{name}</span>
          <span className="line-clamp-2 block text-[14px] text-text-2">
            {lang === "ar" ? m?.rewaya_ar : m?.rewaya_en}
            {/* Under the name, which then has the whole line. */}
            <span className="text-text-3">{sep}{t("listen.surahCount", { count: total, n: n(total) })}</span>
          </span>
        </span>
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

/**
 * A reciter the reader can follow along with (Listen › "Follows the ayah"). These recordings have no page of
 * their own: the row makes the reciter the one used while reading, then offers to go back to the reader.
 */
export function FollowReciterRow({ r }: { r: Reciter }) {
  const { t } = useTranslation();
  const { lang } = useNumber();
  const readWith = useReadWith();
  const styleLabel = useStyleLabel();
  const inUse = useDefaultReciterId() === r.id;
  const name = reciterName(r, lang);
  return (
    <li className="@container list-row">
      <span className="shrink-0 @max-[330px]:hidden">
        <Avatar name={name} size={40} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="list-title block break-words">{name}</span>
        <span className="block text-[14px] leading-snug text-text-2">
          {styleLabel(r)} · <span className="text-accent">{t(r.engine === "segments" ? "player.followsWord" : "player.followsAyah")}</span>
        </span>
      </span>
      {inUse ? (
        <span className="shrink-0 text-[13px] font-medium text-accent">{t("listen.inUse")}</span>
      ) : (
        <Button
          size="sm"
          onClick={() => {
            readWith(r, name);
          }}
        >
          {t("listen.useForReading")}
        </Button>
      )}
    </li>
  );
}
