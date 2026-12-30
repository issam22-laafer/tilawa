import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import * as Menu from "@/components/ui/dropdown";
import { BookOpen, BookOpenText, Bookmark, EyeOff, MoreHorizontal, Play } from "lucide-react";
import type { Chapter } from "@/lib/api/quran";
import { juzRead, useAyahNumbers, type JuzPart } from "./reading";
import { useNumber } from "@/lib/format";
import { MENU, MENU_ITEM } from "@/components/ui/menuStyle";
import { ProgressRing } from "@/components/ui/Display";
import { playSurah } from "@/features/player/engine";

export const ROWS_GRID = "tile-list grid gap-3 md:grid-cols-2 lg:grid-cols-3 [&>li]:min-w-0";

/** Row overflow (desktop on hover/focus, phones by long-press: the button is not seen there, but the menu opens from its place): Play, Memorize, Open tafsir. */
function SurahMenu({ id, open, onOpenChange }: { id: number; open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <Menu.Root open={open} onOpenChange={onOpenChange}>
      <Menu.Trigger asChild>
        <button
          type="button"
          aria-label={t("reader.surahActions")}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-text-2 opacity-0 hover:bg-surface-2 hover:text-text focus-visible:opacity-100 group-hover/row:opacity-100 data-[state=open]:opacity-100 pointer-coarse:hidden"
        >
          <MoreHorizontal size={20} strokeWidth={1.5} aria-hidden="true" />
        </button>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content align="end" sideOffset={4} className={MENU}>
          <Menu.Item className={MENU_ITEM} onSelect={() => void playSurah(id, 1)}>
            <Play size={20} strokeWidth={1.5} aria-hidden="true" />
            {t("reader.playSurah")}
          </Menu.Item>
          <Menu.Item className={MENU_ITEM} onSelect={() => navigate(`/mushaf?at=${id}:1`)}>
            <BookOpen size={20} strokeWidth={1.5} aria-hidden="true" />
            {t("mushaf.openHere")}
          </Menu.Item>
          <Menu.Item className={MENU_ITEM} onSelect={() => navigate(`/surah/${id}?memo=1`)}>
            <EyeOff size={20} strokeWidth={1.5} aria-hidden="true" />
            {t("memo.tile")}
          </Menu.Item>
          <Menu.Item className={MENU_ITEM} onSelect={() => navigate(`/surah/${id}/1?tafsir=1`)}>
            <BookOpenText size={20} strokeWidth={1.5} aria-hidden="true" />
            {t("quran.openTafsir")}
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}

function SurahRow({ c, read, saved, order }: { c: Chapter; read?: number; saved: boolean; order: string }) {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const [menu, setMenu] = useState(false);
  // Counted as the riwayah read counts them.
  const numbers = useAyahNumbers();
  const count = numbers.count(c.id, c.verses_count);
  const reached = read ? numbers.at(c.id, read) : 0;
  const partial = !!read && read < c.verses_count;
  const { progress: ofTotal, sep } = useNumber();
  const ar = lang === "ar";
  // Meccan in honey, Medinan in teal: the revelation place reads at a glance down the list.
  const place = (
    <span data-section={c.revelation_place === "makkah" ? "honey" : "teal"} className="text-accent">
      {t(`index.${c.revelation_place}`)}
    </span>
  );
  const ayahs = t("index.ayahs", { count, n: n(count) });
  return (
    <li className="group/row relative" onContextMenu={(e) => (e.preventDefault(), setMenu(true))}>
      <Link to={partial ? `/surah/${c.id}/${read}` : `/surah/${c.id}`} className="list-row list-row-link hoverable:pe-14">
        <span className="list-num">{n(c.id)}</span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="list-title min-w-0 break-words">{ar ? `سورة ${c.name_arabic}` : c.name_simple}</span>
            {saved && <Bookmark size={14} strokeWidth={1.5} fill="currentColor" className="shrink-0 text-accent" aria-label={t("index.hasSaved")} />}
          </span>
          <span className="block text-[14px] leading-snug text-text-2">
            {partial ? (
              // Reading progress: "٢٥٥ من ٢٨٦" in the accent, and a 2px line under the row.
              <bdi className="text-accent">
                <span className="sr-only">{t("index.partlyRead")}: </span>
                {ofTotal(reached, count)}
              </bdi>
            ) : ar ? (
              <>
                {c.name_simple}{sep}{place}{sep}{ayahs}
              </>
            ) : (
              <>
                {place}{sep}{ayahs}
              </>
            )}
          </span>
          {order === "revelation" && <span className="block text-[13px] text-text-3">{t("index.revealedNth", { n: n(c.revelation_order) })}</span>}
        </span>
        {!ar && (
          <span className="shrink-0 font-surah text-[24px] leading-none text-text" lang="ar" dir="rtl">
            {c.name_arabic}
          </span>
        )}
        {partial && <span className="absolute bottom-0 start-0 h-0.5 bg-accent" style={{ width: `${(reached / count) * 100}%` }} aria-hidden="true" />}
      </Link>
      <span className="absolute end-1 top-1/2 -translate-y-1/2 has-[[data-state=open]]:z-10">
        <SurahMenu id={c.id} open={menu} onOpenChange={setMenu} />
      </span>
    </li>
  );
}

export function SurahRows({ chapters, progress, saved, order = "mushaf" }: { chapters: Chapter[]; progress?: Record<number, number>; saved?: Set<number>; order?: string }) {
  return (
    <ul className={ROWS_GRID}>
      {chapters.map((c) => (
        <SurahRow key={c.id} c={c} read={progress?.[c.id]} saved={!!saved?.has(c.id)} order={order} />
      ))}
    </ul>
  );
}

export function JuzRows({ juzs, chapters, progress = {} }: { /** From useJuzParts: in the numbers of the riwayah read. */ juzs: JuzPart[][]; chapters: Chapter[]; progress?: Record<number, number> }) {
  const { t } = useTranslation();
  const { n, lang } = useNumber();
  const name = (s: number) => {
    const ch = chapters[s - 1];
    return ch ? (lang === "ar" ? ch.name_arabic : ch.name_simple) : n(s);
  };
  return (
    <ul className={ROWS_GRID}>
      {juzs.map((parts, i) => {
        const juz = i + 1;
        const first = parts[0];
        const last = parts[parts.length - 1];
        const pct = juzRead(parts, progress);
        return (
          <li key={juz}>
            <Link to={`/juz/${juz}`} className="list-row list-row-link">
              <span className="list-num">{n(juz)}</span>
              <span className="min-w-0 flex-1">
                <span className="list-title block">{t("index.juzName", { n: n(juz) })}</span>
                <span className="block text-[14px] leading-snug text-text-2">
                  <bdi>
                    {name(first.surah)} {n(first.from)}
                  </bdi>{" "}
                  –{" "}
                  <bdi>
                    {name(last.surah)} {n(last.to)}
                  </bdi>
                </span>
              </span>
              {pct > 0 && <ProgressRing value={pct} size={28} stroke={3} label={t("index.juzProgress")} />}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function RowsSkeleton({ count = 12 }: { count?: number }) {
  return (
    <ul className={ROWS_GRID} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="list-row">
          <span className="skeleton h-10 w-10 !rounded-[var(--r-md)]" />
          <span className="flex-1 space-y-2">
            <span className="skeleton block h-5 w-28" />
            <span className="skeleton block h-3.5 w-40" />
          </span>
        </li>
      ))}
    </ul>
  );
}
