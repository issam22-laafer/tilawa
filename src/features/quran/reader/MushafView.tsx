import { Fragment, memo, useMemo } from "react";
import type { Verse, Word } from "@/lib/api/quran";
import { usePlayer } from "@/features/player/store";
import { useNumber, ayahNumber } from "@/lib/format";
import { useTranslation } from "react-i18next";
import { openAyahSheet } from "./readerUi";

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

  return (
    <section data-page={chunk.page} aria-label={`${n(chunk.page)}`}>
      <p
        className={`quran-text text-justify text-ink [text-align-last:center] ${hideText ? "select-none blur-md" : ""}`}
        style={{ fontFamily, fontSize, lineHeight: 2.2 }}
        lang="ar"
        dir="rtl"
      >
        {chunk.items.map(({ verse, word }) => {
          const ayah = verse.verse_number;
          const active =
            flashKey === verse.verse_key || (ayah === pAyah && (pWord === 0 || word.position <= pWord));
          if (word.char_type_name === "end")
            return (
              <Fragment key={`${ayah}-${word.position}`}>
                <button
                  type="button"
                  data-key={verse.verse_key}
                  onClick={(e) => openAyahSheet(verse.verse_key, e.currentTarget)}
                  aria-label={t("reader.ayahActionsN", { n: n(ayah) })}
                  className={`rounded-[6px] text-accent hover:bg-accent/10 ${flashKey === verse.verse_key ? "ayah-flash" : ""}`}
                >
                  ﴿{ayahNumber(ayah)}﴾
                </button>{" "}
              </Fragment>
            );
          return (
            <Fragment key={`${ayah}-${word.position}`}>
              <span
                data-key={verse.verse_key}
                data-w={word.position}
                className={`${active ? "text-accent" : ""} ${flashKey === verse.verse_key ? "ayah-flash" : ""}`}
              >
                {word.text_uthmani}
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
