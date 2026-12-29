import { currentKey, useReviewSession } from "@/features/library/reviewSession";
import { bookmarkAt, noteAt } from "@/features/library/savedAt";
import { Fragment, memo, useMemo } from "react";
import { Bookmark, Flag, NotebookPen } from "lucide-react";
import type { Verse, Word } from "@/lib/api/quran";
import { usePlayer } from "@/features/player/store";
import { useNumber, ayahNumber } from "@/lib/format";
import { useTranslation } from "react-i18next";
import { LINE_HEIGHT, useSettings } from "@/features/settings/store";
import { openAyahSheet } from "./readerUi";
import { MemoWord, useMemoReveal, wordHidden } from "./memo";
import { signsHtml } from "@/features/quran/Signs";
import { tajweedWords } from "./tajweed";
import { useLibrary } from "@/features/library/store";
import { isReciting, useRecite } from "@/features/recite/store";
import { markClass, marksOf } from "@/features/recite/logic";

/** Per ayah key, each word's tajweed HTML (index = position - 1). */
type TajweedWords = Map<string, { __html: string }[]>;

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
  tajweed,
}: {
  chunk: PageChunk;
  surah: number;
  fontFamily: string;
  fontSize: number;
  flashKey: string | null;
  hideText: boolean;
  tajweed: TajweedWords;
}) {
  const { n } = useNumber();
  const { t } = useTranslation();
  // The ayah of a review session whose turn it is.
  const asked = useReviewSession(currentKey);
  // Re-render only the page that contains the ayah being recited.
  const playing = usePlayer((s) =>
    s.surah === surah && s.status !== "idle" && s.ayah && s.ayah >= chunk.firstAyah && s.ayah <= chunk.lastAyah
      ? `${s.ayah}:${s.word ?? 0}`
      : "",
  );
  // Tasmee' by voice, on this page: the word the reader is saying, and the mistakes so far.
  const recited = useRecite((s) =>
    isReciting(s) && s.range?.surah === surah && s.cursor && s.cursor.ayah >= chunk.firstAyah && s.cursor.ayah <= chunk.lastAyah ? `${s.cursor.ayah}:${s.cursor.word}` : "",
  );
  // "3:3,7;8:1+": the marks of each ayah (logic.ts), as text.
  const mistakeSig = useRecite((s) => {
    if (s.range?.surah !== surah || !s.mistakes.length) return "";
    const out: string[] = [];
    for (let a = chunk.firstAyah; a <= chunk.lastAyah; a++) {
      const marks = marksOf(s.mistakes, a);
      if (marks) out.push(`${a}:${marks}`);
    }
    return out.join(";");
  });
  const mistakes = useMemo(() => new Map(mistakeSig.split(";").map((m) => [Number(m.split(":")[0]), markClass(m.split(":")[1] ?? "")])), [mistakeSig]);
  const playedAyah = playing ? Number(playing.split(":")[0]) : -1;
  const [pAyah, pWord] = recited || playing ? (recited || playing).split(":").map(Number) : [-1, -1];

  // Memorization, as in the ayah view: tap a hidden word to show the ayah up to it; the ayah sheet (its number)
  // shows it all and grades it. Tasmee' keeps the recited ayah hidden (memo.tsx reveals it afterwards).
  const style = useSettings((s) => s.memoStyle);
  const hideWhileReciting = useSettings((s) => s.memoHideWhileReciting);
  const lineSpacing = useSettings((s) => s.lineSpacing) ?? "normal";
  const reveal = useMemoReveal((s) => s.reveal);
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
  // Words revealed per ayah on this page, as one string so only this page re-renders when they change.
  const revealedSig = useMemoReveal((s) => (hideText ? runs.map((r) => s.shown[r.verse.verse_key] ?? 0).join(",") : ""));
  const revealedOf = useMemo(() => new Map(revealedSig ? revealedSig.split(",").map((v, i) => [runs[i].verse.verse_key, Number(v)]) : []), [revealedSig, runs]);
  // Reading mark ("m"), bookmark ("b") and note ("n") per ayah on this page, as one string so only this page re-renders.
  const savedSig = useLibrary((s) =>
    runs
      .map(
        (r) =>
          `${s.readingMark?.surah === surah && Math.floor(s.readingMark.ayah) === r.verse.verse_number ? "m" : ""}${bookmarkAt(s, { surah, ayah: r.verse.verse_number }) ? "b" : ""}${noteAt(s, { surah, ayah: r.verse.verse_number }) ? "n" : ""}`,
      )
      .join(","),
  );
  const savedOf = useMemo(() => new Map(savedSig.split(",").map((f, i) => [runs[i]?.verse.verse_key, f])), [savedSig, runs]);
  const recitedHidden = (ayah: number) => hideText && hideWhileReciting && ayah === playedAyah;
  const hiddenWord = (key: string, ayah: number, pos: number) => hideText && (recitedHidden(ayah) || wordHidden(style, pos - 1, revealedOf.get(key) ?? 0));

  return (
    <section data-page={chunk.page} aria-label={`${n(chunk.page)}`}>
      <p
        className={`quran-text text-justify text-ink [text-align-last:center] ${hideText ? "select-none" : ""}`}
        style={{ fontFamily, fontSize, lineHeight: LINE_HEIGHT[lineSpacing] }}
        lang="ar"
        dir="rtl"
      >
        {runs.map(({ verse, words }) => {
          const ayah = verse.verse_number;
          const isPlaying = ayah === pAyah;
          const key = verse.verse_key;
          const hiddenAyah = hideText && words.some((w) => w.char_type_name !== "end" && hiddenWord(key, ayah, w.position));
          const onWord =
            hiddenAyah && !recitedHidden(ayah)
              ? (e: React.MouseEvent<HTMLElement>) => {
                  e.stopPropagation();
                  const pos = Number(e.currentTarget.dataset.w);
                  if (hiddenWord(key, ayah, pos)) reveal(key, pos);
                  else {
                    const next = verse.words.find((w) => w.char_type_name !== "end" && hiddenWord(key, ayah, w.position));
                    if (next) reveal(key, next.position);
                  }
                }
              : undefined;
          // One element per ayah, so the playing ayah's gold wash is a single band (rounded per line).
          return (
            <Fragment key={ayah}>
              <span className={`${isPlaying ? "recite-inline" : asked === key ? "ayah-asked" : ""} ${flashKey === verse.verse_key ? "ayah-flash" : ""}`}>
                {words.map((word) =>
                  word.char_type_name === "end" ? (
                    <button
                      key={word.position}
                      type="button"
                      data-key={verse.verse_key}
                      onClick={(e) => openAyahSheet(verse.verse_key, e.currentTarget)}
                      aria-label={[
                        t("reader.ayahActionsN", { n: n(ayah) }),
                        savedOf.get(key)?.includes("m") && t("reader.readingMark"),
                        savedOf.get(key)?.includes("b") && t("reader.bookmarked"),
                        savedOf.get(key)?.includes("n") && t("reader.note"),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                      className="rounded-[6px] text-ornament hover:bg-surface-2"
                    >
                      ﴿{ayahNumber(ayah)}﴾
                      {/* As in the ayah view: the reading mark and a saved ayah show beside the number. */}
                      {savedOf.get(key)?.includes("m") && <Flag size="0.45em" strokeWidth={2} fill="currentColor" className="ms-0.5 inline align-super text-accent" aria-hidden="true" />}
                      {savedOf.get(key)?.includes("b") && <Bookmark size="0.45em" strokeWidth={2} fill="currentColor" className="ms-0.5 inline align-super text-accent" aria-hidden="true" />}
                      {savedOf.get(key)?.includes("n") && <NotebookPen size="0.45em" strokeWidth={2} className="ms-0.5 inline align-super text-accent" aria-hidden="true" />}
                    </button>
                  ) : (
                    <Fragment key={word.position}>
                      <span
                        data-key={verse.verse_key}
                        data-w={word.position}
                        onClick={onWord}
                        className={`${isPlaying && pWord > 0 && word.position <= pWord ? "text-recite-text" : ""} ${mistakes.get(ayah)?.(word.position) ?? ""} ${onWord ? "cursor-pointer" : ""}`}
                      >
                        {tajweed.get(key)?.[word.position - 1] && !hiddenWord(key, ayah, word.position) ? (
                          <span dangerouslySetInnerHTML={tajweed.get(key)![word.position - 1]} />
                        ) : (
                          <MemoWord text={word.text_uthmani} hidden={hiddenWord(key, ayah, word.position)} style={style} />
                        )}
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
  tajweed,
}: {
  verses: Verse[];
  surah: number;
  fontFamily: string;
  fontSize: number;
  flashKey: string | null;
  hideText: boolean;
  /** Tajweed HTML per ayah key (tajweed.ts), when that option is on and loaded. */
  tajweed?: Record<string, string>;
}) {
  const pages = useMemo(() => toPages(verses), [verses]);
  // Ayahs whose word split differs from the reader's (as in AyahBlock) stay plain rather than misaligned.
  const tjWords = useMemo<TajweedWords>(() => {
    const out: TajweedWords = new Map();
    if (tajweed)
      for (const v of verses) {
        const html = tajweed[v.verse_key];
        const words = html ? tajweedWords(html) : [];
        if (words.length && words.length === v.words.filter((w) => w.char_type_name === "word").length) out.set(v.verse_key, words.map((w) => ({ __html: signsHtml(w) })));
      }
    return out;
  }, [tajweed, verses]);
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
          tajweed={tjWords}
        />
      ))}
    </div>
  );
}
