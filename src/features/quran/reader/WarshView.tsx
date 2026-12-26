import { Fragment, memo, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { BookOpenText, Bookmark, Eye, Flag, MoreHorizontal, NotebookPen } from "lucide-react";
import { toast } from "@/components/ui/Toast";
import { useLibrary } from "@/features/library/store";
import { usePlayer } from "@/features/player/store";
import { LINE_HEIGHT, useSettings } from "@/features/settings/store";
import { ayahNumber, useNumber } from "@/lib/format";
import { WARSH_FONT, warshAt, type WarshAyah } from "@/lib/warsh";
import { ALL, MemoWord, useMemoReveal, warshMemoKey, wordHidden } from "./memo";
import { GradeRow } from "./MemoGrade";
import { openAyahSheet, useReaderUi } from "./readerUi";

/** A translation of the surah, one text for each Hafs ayah. */
export interface SurahTranslation {
  name: string;
  rtl: boolean;
  texts: string[] | undefined;
}
interface ItemProps {
  v: WarshAyah;
  surah: number;
  flash: boolean;
  playing: boolean;
  /** Memorization on. */
  hide: boolean;
}

/**
 * The surah in the riwayah of Warsh: ayah by ayah or continuous. `data-key` carries the Hafs number, so the reader's
 * links, last place, keys, bookmarks and tafsir work as they do for Hafs; `data-warsh` is its own number, for the
 * recitation to follow. "⋯" or the number opens the ayah's actions.
 */
export const WarshView = memo(function WarshView({
  verses,
  surah,
  mode,
  flashAyah,
  hide,
  translations,
}: {
  verses: WarshAyah[];
  surah: number;
  mode: "ayah" | "mushaf";
  flashAyah: number | null;
  hide: boolean;
  translations: SurahTranslation[];
}) {
  const fontSize = useSettings((s) => s.quranSize);
  const lineSpacing = useSettings((s) => s.lineSpacing) ?? "normal";
  const style = useMemo(() => ({ fontFamily: WARSH_FONT, fontSize, lineHeight: LINE_HEIGHT[lineSpacing] }), [fontSize, lineSpacing]);
  const flash = flashAyah ? warshAt(verses, flashAyah) : null;
  // The ayah recited: by its own number, or (a recording of Hafs over this text) the one that Hafs ayah begins in.
  const ownPlaying = usePlayer((s) => (s.surah === surah && s.status !== "idle" ? s.warshAyah : null));
  const hafsPlaying = usePlayer((s) => (s.surah === surah && s.status !== "idle" && !s.warshAyah ? s.ayah : null));
  const playing = ownPlaying ? verses[ownPlaying - 1] : hafsPlaying ? warshAt(verses, hafsPlaying) : null;

  if (mode === "ayah") {
    return (
      <div>
        {verses.map((v, i) => (
          <Ayah key={v.ayah} v={v} nextFrom={verses[i + 1]?.from ?? Infinity} surah={surah} flash={v === flash} playing={v === playing} hide={hide} style={style} translations={translations} />
        ))}
      </div>
    );
  }

  const pages = new Map<number, WarshAyah[]>();
  for (const v of verses) pages.set(v.page, [...(pages.get(v.page) ?? []), v]);
  return (
    <div className="mx-auto max-w-[760px] pt-6">
      {[...pages].map(([page, list]) => (
        <Page key={page} page={page}>
          <p className={`quran-text text-justify text-ink [text-align-last:center] ${hide ? "select-none" : ""}`} style={style} lang="ar" dir="rtl">
            {list.map((v) => (
              <Inline key={v.ayah} v={v} surah={surah} flash={v === flash} playing={v === playing} hide={hide} />
            ))}
          </p>
        </Page>
      ))}
    </div>
  );
});

/** Where the other Hafs ayahs begin that this one covers: links to them land here. */
const Anchors = ({ v, surah }: { v: WarshAyah; surah: number }) => Array.from({ length: v.to - v.from }, (_, i) => <span key={i} data-key={`${surah}:${v.from + i + 1}`} />);

/** Memorization: which words are hidden, as in the Hafs views (a tap shows up to the tapped word, or the next one). */
function useHidden({ v, surah, playing, hide }: Pick<ItemProps, "v" | "surah" | "playing" | "hide">) {
  const style = useSettings((s) => s.memoStyle);
  const whileReciting = useSettings((s) => s.memoHideWhileReciting);
  const key = warshMemoKey(surah, v.ayah);
  const revealed = useMemoReveal((s) => s.shown[key] ?? 0);
  const words = useMemo(() => v.text.split(" "), [v.text]);
  const recited = hide && playing && whileReciting;
  const hidden = (i: number) => hide && wordHidden(style, i, recited ? 0 : revealed);
  const any = hide && words.some((_, i) => hidden(i));
  const reveal = (n: number) => useMemoReveal.getState().reveal(key, n);
  const onTap =
    any && !recited
      ? (e: React.MouseEvent) => {
          const pos = Number((e.target as HTMLElement).closest<HTMLElement>("[data-w]")?.dataset.w);
          reveal(pos && hidden(pos - 1) ? pos : words.findIndex((_, i) => hidden(i)) + 1);
        }
      : undefined;
  const text = !hide
    ? v.text
    : words.map((w, i) => (
        <Fragment key={i}>
          <span data-w={i + 1}>
            <MemoWord text={w} hidden={hidden(i)} style={style} />
          </span>{" "}
        </Fragment>
      ));
  return { any, recited, onTap, reveal, text };
}

/** The number, which opens the ayah's actions. In the ayah view "⋯" does that for keyboards and screen readers. */
function Marker({ v, surah, button = false }: { v: WarshAyah; surah: number; button?: boolean }) {
  const { t } = useTranslation();
  const { n } = useNumber();
  const cls = "cursor-pointer whitespace-nowrap rounded-[6px] text-ornament hover:bg-surface-2";
  const open = (e: React.MouseEvent) => {
    e.stopPropagation();
    openAyahSheet(`${surah}:${v.from}`, e.currentTarget, v.ayah);
  };
  return (
    <>
      {"\u00a0"}
      {button ? (
        <button type="button" className={cls} onClick={open} aria-label={t("reader.ayahActionsN", { n: n(v.ayah) })}>
          {ayahNumber(v.ayah)}
        </button>
      ) : (
        <span className={cls} onClick={open}>
          {ayahNumber(v.ayah)}
        </span>
      )}
    </>
  );
}

function Page({ page, children }: { page: number; children: React.ReactNode }) {
  const { n } = useNumber();
  return (
    <section data-page={page} aria-label={n(page)}>
      {children}
      <div className="my-10 flex items-center gap-4 text-[13px] text-muted" aria-hidden="true">
        <span className="h-px flex-1 bg-rule" />
        {n(page)}
        <span className="h-px flex-1 bg-rule" />
      </div>
    </section>
  );
}

const Inline = memo(function Inline({ v, surah, flash, playing, hide }: ItemProps) {
  const h = useHidden({ v, surah, playing, hide });
  const { saved, marked, note } = useSavedState(v, surah);
  return (
    <span data-key={`${surah}:${v.from}`} data-warsh={v.ayah} onClick={h.onTap} className={`${playing ? "recite-inline" : ""} ${flash ? "ayah-flash" : ""} ${h.onTap ? "cursor-pointer" : ""}`}>
      <Anchors v={v} surah={surah} />
      {h.text}
      <Marker v={v} surah={surah} button />
      {marked && <Flag size="0.45em" strokeWidth={2} fill="currentColor" className="ms-0.5 inline align-super text-accent" aria-hidden="true" />}
      {saved && <Bookmark size="0.45em" strokeWidth={2} fill="currentColor" className="ms-0.5 inline align-super text-accent" aria-hidden="true" />}
      {note && <NotebookPen size="0.45em" strokeWidth={2} className="ms-0.5 inline align-super text-accent" aria-hidden="true" />}{" "}
    </span>
  );
});

function useSavedState(v: WarshAyah, surah: number) {
  const key = `${surah}:${v.from}`;
  return {
    saved: useLibrary((s) => s.bookmarks.some((b) => b.key === key)),
    marked: useLibrary((s) => s.readingMark?.surah === surah && s.readingMark.ayah >= v.from && s.readingMark.ayah <= v.to),
    note: useLibrary((s) => s.notes[key]?.text),
  };
}

const Ayah = memo(function Ayah({ v, nextFrom, surah, flash, playing, hide, style, translations }: ItemProps & { nextFrom: number; style: React.CSSProperties; translations: SurahTranslation[] }) {
  const { t } = useTranslation();
  const { n } = useNumber();
  const key = `${surah}:${v.from}`;
  const { saved, marked, note } = useSavedState(v, surah);
  const toggle = useLibrary((s) => s.toggleBookmark);
  const selfCheck = useSettings((s) => s.memoSelfCheck);
  const h = useHidden({ v, surah, playing, hide });
  const btn = "inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-surface-2 hover:text-text pointer-coarse:h-11 pointer-coarse:w-11";
  const label = t("reader.ayahActionsN", { n: n(v.ayah) });
  // The Hafs ayahs that end here: one split in two shows its translation once, under its last part.
  const ends = Array.from({ length: v.to - v.from + 1 }, (_, i) => v.from + i).filter((a) => a < nextFrom);
  return (
    <article
      data-key={key}
      data-warsh={v.ayah}
      className={`ayah relative -mx-3 border-b border-border px-3 pt-3 pb-6 ${playing ? "ayah-playing" : ""} ${flash ? "ayah-flash" : ""}`}
      style={{ contentVisibility: "auto", containIntrinsicSize: "auto 180px" }}
      aria-current={playing ? "true" : undefined}
    >
      <Anchors v={v} surah={surah} />
      <div className="mb-1 flex min-h-9 items-center justify-between gap-2 font-ui">
        <span className="flex items-center gap-2 text-[13px] tabular-nums text-text-3">
          <span dir="ltr">
            {n(surah)}:{n(v.ayah)}
          </span>
          {marked && <Flag size={15} strokeWidth={1.75} fill="currentColor" className="text-accent" aria-label={t("reader.readingMark")} />}
        </span>
        <span className="-me-2 flex items-center text-text-2">
          {h.any && !h.recited && (
            <button type="button" onClick={() => h.reveal(ALL)} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium hover:bg-surface-2 hover:text-text pointer-coarse:h-11">
              <Eye size={16} strokeWidth={1.6} aria-hidden="true" />
              {t("memo.revealAyah")}
            </button>
          )}
          <button type="button" className={btn} onClick={() => useReaderUi.getState().set({ tafsirRequest: `${surah}:${v.to}` })} aria-label={t("hero.tafsir")} title={t("hero.tafsir")}>
            <BookOpenText size={18} strokeWidth={1.5} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`${btn} ${saved ? "text-accent" : ""}`}
            aria-pressed={saved}
            aria-label={t(saved ? "reader.unbookmark" : "reader.bookmark")}
            title={t(saved ? "reader.unbookmark" : "reader.bookmark")}
            onClick={() => {
              toggle(key);
              toast(t(saved ? "reader.unbookmarked" : "reader.bookmarked"), { action: { label: t("common.undo"), run: () => toggle(key) } });
            }}
          >
            <Bookmark size={18} strokeWidth={1.5} fill={saved ? "currentColor" : "none"} aria-hidden="true" />
          </button>
          <button type="button" className={btn} onClick={(e) => openAyahSheet(key, e.currentTarget, v.ayah)} aria-label={label} title={label}>
            <MoreHorizontal size={18} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </span>
      </div>
      <p className={`quran-text text-text ${h.onTap ? "cursor-pointer select-none" : ""}`} style={style} lang="ar" dir="rtl" onClick={h.onTap} title={h.onTap ? t("memo.tapHint") : undefined}>
        {h.text}
        <Marker v={v} surah={surah} />
      </p>
      {translations.map((tr, i) => {
        const text = ends.map((a) => tr.texts?.[a - 1]).filter(Boolean).join(" ");
        return (
          text && (
            <div key={i} className={`mt-3 max-w-[68ch] font-ui ${h.any ? "blur-sm" : ""}`} dir={tr.rtl ? "rtl" : "ltr"}>
              {translations.length > 1 && <p className="text-[13px] font-medium text-text-3">{tr.name}</p>}
              <p className="text-[16px] leading-[1.65] text-text-2 lg:text-[17px]">{text}</p>
            </div>
          )
        );
      })}
      {note && (
        <button type="button" onClick={() => useReaderUi.getState().set({ noteKey: key, warshPick: v.ayah })} className="mt-3 block w-full rounded-[var(--r-md)] bg-accent-tint px-3 py-2 text-start font-ui" aria-label={t("reader.editNote")} dir="auto">
          <span className="line-clamp-2 text-[15px] text-text">{note}</span>
        </button>
      )}
      {hide && selfCheck && !h.any && <GradeRow verseKey={key} className="mt-4" />}
    </article>
  );
});

export const copyWarsh = (v: WarshAyah, surahName: string, number: string, riwaya: string) => navigator.clipboard.writeText(`${v.text} [${surahName}: ${number}، ${riwaya}]`);
