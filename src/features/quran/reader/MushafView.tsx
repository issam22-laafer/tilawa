import { Fragment, memo, useEffect, useMemo, useRef, useState } from "react";
import type { Verse, Word } from "@/lib/api/quran";
import { usePlayer } from "@/features/player/store";
import { useNumber, ayahNumber } from "@/lib/format";
import { useTranslation } from "react-i18next";
import { useSettings } from "@/features/settings/store";
import { openAyahSheet } from "./readerUi";
import { MemoWord, wordHidden } from "./memo";

interface PageChunk {
  page: number;
  items: { verse: Verse; word: Word }[];
  firstAyah: number;
  lastAyah: number;
}

function toPages(verses: Verse[]): PageChunk[] {
  const pages: PageChunk[] = [];
  for (const verse of verses)
    for (const word of verse.words) {
      let cur = pages[pages.length - 1];
      if (!cur || cur.page !== word.page_number) {
        cur = { page: word.page_number, items: [], firstAyah: verse.verse_number, lastAyah: verse.verse_number };
        pages.push(cur);
      }
      cur.items.push({ verse, word });
      cur.lastAyah = verse.verse_number;
    }
  return pages;
}

const Page = memo(function Page({
  chunk,
  surah,
  fontFamily,
  fontSize,
  flashKey,
  hideText,
}: {
  chunk: PageChunk;
  surah: number;
  fontFamily: string;
  fontSize: number;
  flashKey: string | null;
  hideText: boolean;
}) {
  const { n } = useNumber();
  const { t } = useTranslation();
  // Re-render only the page that contains the ayah being recited.
  const playing = usePlayer((s) =>
    s.surah === surah && s.status !== "idle" && s.ayah && s.ayah >= chunk.firstAyah && s.ayah <= chunk.lastAyah
      ? `${s.ayah}:${s.word ?? 0}`
      : "",
  );
  const [pAyah, pWord] = playing ? playing.split(":").map(Number) : [-1, -1];

  // Memorization, per ayah: tap a hidden ayah to reveal it; tasmee' reveals each ayah once recited.
  const style = useSettings((s) => s.memoStyle);
  const hideWhileReciting = useSettings((s) => s.memoHideWhileReciting);
  const [revealed, setRevealed] = useState<Set<number>>(() => new Set());
  useEffect(() => setRevealed(new Set()), [hideText, style]);
  const lastPlayed = useRef(-1);
  useEffect(() => {
    const prev = lastPlayed.current;
    if (prev > 0 && prev !== pAyah && hideText && hideWhileReciting) setRevealed((r) => new Set(r).add(prev));
    lastPlayed.current = pAyah;
  }, [pAyah, hideText, hideWhileReciting]);
  // Consecutive words of the same ayah on this page, so each ayah renders as one run.
  const runs = useMemo(() => {
    const out: { verse: Verse; words: Word[] }[] = [];
    for (const { verse, word } of chunk.items) {
      const last = out[out.length - 1];
      if (last && last.verse === verse) last.words.push(word);
      else out.push({ verse, words: [word] });
    }
    return out;
  }, [chunk.items]);
  const ayahHidden = (ayah: number) => hideText && (!revealed.has(ayah) || (hideWhileReciting && ayah === pAyah));

  return (
    <section data-page={chunk.page} aria-label={`${n(chunk.page)}`}>
      <p
        className={`quran-text text-justify text-ink [text-align-last:center] ${hideText ? "select-none" : ""}`}
        style={{ fontFamily, fontSize, lineHeight: 2.2 }}
        lang="ar"
        dir="rtl"
      >
        {runs.map(({ verse, words }) => {
          const ayah = verse.verse_number;
          const isPlaying = ayah === pAyah;
          const hiddenAyah = ayahHidden(ayah);
          const reveal =
            hiddenAyah && !(hideWhileReciting && isPlaying)
              ? (e: React.MouseEvent) => {
                  e.stopPropagation();
                  setRevealed((r) => new Set(r).add(ayah));
                }
              : undefined;
          // One element per ayah, so the playing ayah's gold wash is a single band (rounded per line).
          return (
            <Fragment key={ayah}>
              <span className={`${isPlaying ? "recite-inline" : ""} ${flashKey === verse.verse_key ? "ayah-flash" : ""}`}>
                {words.map((word) =>
                  word.char_type_name === "end" ? (
                    <button
                      key={word.position}
                      type="button"
                      data-key={verse.verse_key}
                      onClick={(e) => openAyahSheet(verse.verse_key, e.currentTarget)}
                      aria-label={t("reader.ayahActionsN", { n: n(ayah) })}
                      className="rounded-[6px] text-ornament hover:bg-surface-2"
                    >
                      ﴿{ayahNumber(ayah)}﴾
                    </button>
                  ) : (
                    <Fragment key={word.position}>
                      <span
                        data-key={verse.verse_key}
                        data-w={word.position}
                        onClick={reveal}
                        className={`${isPlaying && pWord > 0 && word.position <= pWord ? "text-recite-text" : ""} ${hiddenAyah ? "cursor-pointer" : ""} ${
                          hiddenAyah && style === "blur" ? "blur-sm" : ""
                        }`}
                      >
                        <MemoWord text={word.text_uthmani} hidden={hiddenAyah && wordHidden(style, word.position - 1, 0)} style={style} />
                      </span>{" "}
                    </Fragment>
                  ),
                )}
              </span>{" "}
            </Fragment>
          );
        })}
      </p>
      <div className="my-10 flex items-center gap-4 text-[13px] text-muted" aria-hidden="true">
        <span className="h-px flex-1 bg-rule" />
        {n(chunk.page)}
        <span className="h-px flex-1 bg-rule" />
      </div>
    </section>
  );
});

export function MushafView({
  verses,
  surah,
  fontFamily,
  fontSize,
  flashKey,
  hideText,
}: {
  verses: Verse[];
  surah: number;
  fontFamily: string;
  fontSize: number;
  flashKey: string | null;
  hideText: boolean;
}) {
  const pages = useMemo(() => toPages(verses), [verses]);
  return (
    <div className="mx-auto max-w-[760px] pt-6">
      {pages.map((c) => (
        <Page
          key={c.page}
          chunk={c}
          surah={surah}
          fontFamily={fontFamily}
          fontSize={fontSize}
          flashKey={flashKey && c.items.some((i) => i.verse.verse_key === flashKey) ? flashKey : null}
          hideText={hideText}
        />
      ))}
    </div>
  );
}
