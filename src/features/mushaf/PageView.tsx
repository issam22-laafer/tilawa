import { memo, useMemo, useRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { openAyahSheet, useReaderUi } from "@/features/quran/reader/readerUi";
import { tajweedWords, useTajweed } from "@/features/quran/reader/tajweed";
import { bookmarkAt, noteAt } from "@/features/library/savedAt";
import { useLibrary } from "@/features/library/store";
import { usePlayer } from "@/features/player/store";
import { useSettings } from "@/features/settings/store";
import { BookOpenText, Eye, EyeOff, Flag, MoreHorizontal, Pause, Play } from "lucide-react";
import { ALL, MemoWord, memoKeyOf, useMemoReveal, wordHidden } from "@/features/quran/reader/memo";
import { useMistakeWords, useRecitedWord } from "@/features/recite/store";
import { markClass } from "@/features/recite/logic";
import { held, useHold } from "@/lib/hold";
import { useNumber } from "@/lib/format";
import { signsHtml, usePartName, usePartTitle, withSigns } from "@/features/quran/Signs";
import { juzStart, type Part } from "@/lib/quarters";
import { HAFS_FONT } from "@/lib/hafs";
import { warshAt } from "@/lib/warsh";
import { isPlaced, type BookPage, type PageAyah } from "@/lib/mushaf";
import { AyahMark, Plaque } from "./Ornaments";
import { NumberMarks, TitleLine } from "./Title";
import { BAND, middle, setPage, spread, type SetLine, type SetToken } from "./setLines";
import { fitTo, useFit } from "./useFit";

/** Around the text: the frame, its margins, and at the foot the page number between the surah and the juz. */
const EDGE = 6;
const PAD = 12;
const HEAD = 6;
const FOOT = 30;
/** Between the frame and the text, on each side, in em: room for the marks that hang past the end of a line. */
const MARGIN = 0.8;
/** Line height in em: the least the vowel marks need, and the most that still reads as one page. */
const TIGHT = 1.74;
const LOOSE = 2.7;
/** Lines this far apart have room for the pause marks over the words. */
const RAISED = 1.9;
/**
 * On a phone the text always goes from one side of the screen to the other: no frame, the surah above and the number of
 * the page below. These stand where the bars come; a short screen takes from them first, then from the space between lines.
 */
const SIDE = 8;
const HEAD_SIDE = 12;
const BAND_MAX = 64;
const BAND_MIN = 40;
/** The closest lines, and how much wider letters may be set to keep both sides: past that the page scrolls. */
const CLOSEST = 1.66;
const WIDEST = 1.14;
/** Two pages on a tablet held sideways have little height for their width: closer lines and wider ones, or the sides stay empty. */
const FACING = { closest: 1.6, widest: 1.26, band: 34 };

/** How wide a page is when its 15 lines must fit in `height`. */
export const widthFor = (height: number) => Math.round(((height - HEAD - FOOT - 2 * PAD) / 15 / 1.8) * (17.8 + 2 * MARGIN)) + 2 * EDGE;
/** Of one that is wider than that, and scrolls: large letters, in lines that still read as a page. */
export const PAGE_WIDE = 720;

interface Props {
  data: BookPage;
  names: { arabic: (surah: number) => string; shown: (surah: number) => string };
  family: string;
  width: number;
  height: number;
  /** Two pages side by side: the text always shrinks to fit. */
  spread: boolean;
  /** A phone: without the frame, up to the sides of the screen. */
  bare: boolean;
  /** Ayah to point out for a moment. */
  flash: string | null;
  /** The ayah under review, marked for as long as it is asked. */
  asked?: string | null;
  live: boolean;
  /** A bar floats over the foot of a phone's page: its room is kept free of text. */
  reserve?: number;
  /** In place of the foot's buttons, on a phone. */
  over?: ReactNode;
  /** Memorizing: words of an ayah were shown by hand (`whole`: up to its end), and the button that shows the next ayah. */
  onShown?: (ayah: PageAyah, whole: boolean) => void;
  onReveal?: () => void;
  /** A tap on a word, for its meaning. */
  onWord?: (ayah: PageAyah, word: number, el: HTMLElement) => void;
  /** The buttons at the foot of a page, on a phone. */
  onFlag?: () => void;
  onJump?: () => void;
  onListen?: () => void;
  onMenu?: () => void;
}

/** One page of the mushaf, sized to the space it has: the framed lines, then where it is. */
export const PageView = memo(function PageView({ data, names, family, width, height, spread: facing, bare, flash, asked = null, live, reserve = 0, over, onShown, onReveal, onWord, onFlag, onJump, onListen, onMenu }: Props) {
  const { n, sep } = useNumber();
  const { t } = useTranslation();
  const { set, lines, size, line, head, end } = useMemo(() => {
    const [closest, widest, least] = facing ? [FACING.closest, FACING.widest, FACING.band] : [CLOSEST, WIDEST, BAND_MIN];
    const phone = (raised: boolean) => {
      let set = setPage(data, family, raised);
      // The title of a surah that opens the page is its head: it is not written twice.
      const from = set.lines[0]?.kind === "title" ? 1 : 0;
      const count = set.lines.length - from;
      let size = (width - 2 * SIDE) / set.width;
      const head = Math.min(BAND_MAX, Math.max(least, (height - reserve - count * size * TIGHT) / (reserve ? 1 : 2)));
      const end = Math.max(head, reserve);
      const room = height - head - end;
      let line = Math.min((room - (count < 15 ? 8 : 0)) / count, size * LOOSE);
      if (line < size * closest) {
        const wide = (size * closest) / line;
        if (wide <= widest) {
          set = setPage(data, family, raised, wide);
          size = (width - 2 * SIDE) / set.width;
        } else if (facing || height > width) {
          // A tablet: the whole page is seen, with what margin is left.
          set = setPage(data, family, raised, widest);
          size = line / closest;
        }
        else line = size * 1.95; // a phone on its side: as large as the width allows, and the page scrolls
      }
      return { set, lines: from ? set.lines.slice(from) : set.lines, size, line, head, end };
    };
    const room = height - (HEAD + FOOT + 2 * PAD);
    const framed = (raised: boolean) => {
      const set = setPage(data, family, raised);
      const lines = set.lines;
      let size = (width - 2 * EDGE) / (set.width + 2 * MARGIN);
      let line = room / 15;
      if (line < size * TIGHT) {
        // Short of height: a little smaller, or as large as the width allows, and the page scrolls.
        if (facing || line / TIGHT > size * 0.8) size = line / TIGHT;
        else line = size * 2.1;
      }
      line = Math.min(line, size * LOOSE);
      if (lines.length < 15) line = Math.min((room - 8) / lines.length, size * LOOSE);
      return { set, lines, size, line, head: 0, end: 0 };
    };
    const fit = bare ? phone : framed;
    const raised = fit(true);
    return !data.warsh && raised.line >= raised.size * RAISED ? raised : fit(false);
  }, [data, family, width, height, bare, facing, reserve]);
  const textWidth = size * set.width;
  const text = useRef<HTMLDivElement>(null);
  useFit(text, set);
  const scrolls = line * lines.length > height - (bare ? head + end : HEAD + FOOT + 2 * PAD) + 1;

  // The surah at the top of the page.
  const surah = data.ayahs[0]?.surah;
  const right = data.page % 2 === 1;
  const surahs = useMemo(() => [...new Set(data.ayahs.map((a) => a.surah))], [data]);
  const colours = usePageTajweed(data, live);
  const flagged = useLibrary((s) => !!s.readingMark && data.ayahs.some((a) => a.begins && a.surah === s.readingMark!.surah && isPlaced(a, s.readingMark!.ayah)));

  const hide = useSettings((s) => s.hideText);
  const allShown = useMemoReveal((s) => hide && live && !nextHidden(data, s.shown));
  // The first and the last word of each ayah here: one can begin on the page before, or end on the next.
  const spans = useMemo(() => wordSpans(data), [data]);
  const name = surahs.length ? names.shown(surah) : "";
  const partName = usePartName();
  const partTitle = usePartTitle();
  // Where a part of a hizb begins on the page, that hizb (and juz) is the one named.
  const title = (id: number, juz: number, hizb: number, height: number, part?: Part) => {
    const opened = part && juzStart(part);
    return (
      <TitleLine
        name={`سورة ${names.arabic(id)}`}
        height={height}
        start={t("home.juz", { n: n(opened || juz) })}
        startNote={opened && part ? partName(part) : undefined}
        end={t("mushaf.hizb", { n: n(part?.hizb ?? hizb) })}
        endNote={part && partName(part)}
      />
    );
  };
  const signs = (["sajda", "sakta"] as const).filter((s) => data[s]);
  const opens = set.lines[0]?.kind === "title" ? set.lines[0] : null;
  // The recitation, once one is open: paused and resumed without the bars.
  const playing = usePlayer((s) => (s.surah == null || s.status === "idle" ? null : s.status === "playing"));

  return (
    <article
      data-page={data.page}
      aria-label={t("mushaf.pageN", { n: n(data.page) })}
      inert={!live}
      className={`relative mx-auto flex h-full flex-col bg-surface ${scrolls ? "overflow-y-auto overscroll-y-contain" : "overflow-hidden"}`}
      style={bare ? { width } : { width, paddingInline: EDGE, paddingTop: HEAD }}
    >
      {bare && (
        <div className="flex shrink-0 items-center" style={{ height: head, paddingInline: HEAD_SIDE }}>
          {opens ? title(opens.surah, opens.juz, opens.hizb, Math.min(40, head - 4), data.part) : title(surah ?? 1, data.juz, data.hizb, Math.min(40, head - 4), data.part)}
        </div>
      )}
      <div
        ref={text}
        className={`flex flex-auto shrink-0 flex-col justify-center ${bare ? "" : "border border-accent/60 outline outline-1 outline-offset-2 outline-border-strong"}`}
        style={bare ? undefined : { paddingBlock: PAD - 1 }}
        lang="ar"
        dir="rtl"
      >
        {lines.map((l, i) => (
          <div key={i} className="mx-auto flex shrink-0 items-center justify-center" style={{ height: line, width: textWidth }}>
            {l.kind === "title" ? (
              title(l.surah, l.juz, l.hizb, Math.min(line - 5, 46), l.part)
            ) : l.kind === "basmala" ? (
              <p className="relative leading-none text-text">
                <span className="sr-only">{data.basmala}</span>
                <span className="block whitespace-nowrap" style={{ fontFamily: '"Amiri Quran"', fontSize: (textWidth * 0.56) / 11.5, lineHeight: `${line}px` }} aria-hidden="true">
                  {"\uFDFD"}
                </span>
              </p>
            ) : (
              <TextLine line={l} data={data} size={size} height={line} family={family} flash={flash} asked={asked} colours={colours} spans={spans} onShown={onShown} onWord={onWord} />
            )}
          </div>
        ))}
      </div>
      {bare && reserve ? (
        <div className="shrink-0" style={{ height: end }} />
      ) : bare && over ? (
        <div className="flex shrink-0 items-center" style={{ height: end, paddingInline: SIDE }}>
          {over}
        </div>
      ) : bare ? (
        <div className="grid shrink-0 grid-cols-[1fr_auto_1fr] items-center px-2" style={{ height: end }}>
          <span className="flex h-full justify-self-start">
          {hide ? (
            // Memorizing: the next ayah, or once they are all shown, hidden again.
            <button type="button" onClick={onReveal} aria-label={t(allShown ? "memo.hideAgain" : "memo.revealAyah")} className={foot}>
              <span className={`${key} border-transparent bg-accent-tint text-on-tint`}>{allShown ? <EyeOff size={20} /> : <Eye size={20} />}</span>
            </button>
          ) : (
            <button type="button" onClick={onFlag} aria-pressed={flagged} aria-label={t(flagged ? "reader.unmark" : "mushaf.markPage")} className={foot}>
              <span className={`${key} ${flagged ? "border-transparent bg-accent-tint text-on-tint" : "border-border-strong text-text-2"}`}>
                <Flag size={20} fill={flagged ? "currentColor" : "none"} />
              </span>
            </button>
          )}
          {/* As in the margin of a printed page: each opens its ayah. A small phone has room for one. */}
          {signs.slice(0, width < 380 ? 1 : 2).map((sign) => (
            <button
              key={sign}
              type="button"
              onClick={(e) => {
                const a = data[sign]!;
                openAyahSheet(a.key, e.currentTarget, data.warsh ? a.ayah : null);
              }}
              className="press flex h-full min-w-10 flex-col items-center justify-center gap-0.5 rounded-[var(--r-md)] px-1 text-[11.5px] leading-none font-medium text-accent"
            >
              <span className="flex h-[17px] items-center text-[20px] leading-none" style={{ fontFamily: HAFS_FONT }} aria-hidden="true">
                {sign === "sajda" ? "۩" : "س"}
              </span>
              {t(`reader.${sign}`)}
            </button>
          ))}
          </span>
          <button type="button" onClick={onJump} aria-label={`${t("mushaf.pageN", { n: n(data.page) })}. ${t("jump.open")}`} className="press flex h-full items-center rounded-[var(--r-md)] px-1">
            <Plaque height={Math.min(30, end - 10)} className="min-w-24">
              <span className="flex h-full items-center justify-center gap-2 px-1 text-[16px] tabular-nums text-text">
                {n(data.page)}
                <BookOpenText size={18} className="text-text-2" />
              </span>
            </Plaque>
          </button>
          <span className="flex h-full justify-self-end">
            {playing != null && (
              <button type="button" onClick={onListen} aria-label={t(playing ? "player.pause" : "reader.listen")} className={foot}>
                <span className={`${key} border-transparent bg-accent text-on-accent`}>{playing ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}</span>
              </button>
            )}
            <button type="button" onClick={onMenu} aria-label={t("mushaf.showBars")} className={foot}>
              <span className={`${key} border-border-strong text-text-2`}>
                <MoreHorizontal size={20} />
              </span>
            </button>
          </span>
        </div>
      ) : (
        <>
          <div className="grid shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-2 px-2 text-[13px] text-text-2" style={{ height: FOOT }}>
            <span className="truncate">{name}</span>
            <span className={`flex items-center gap-1 rounded-full text-[14px] tabular-nums ${flagged ? "bg-accent-tint px-2 text-on-tint" : "text-text"}`}>
              {flagged && <Flag size={14} fill="currentColor" aria-label={t("flag.here")} />}
              {n(data.page)}
            </span>
            <span className="truncate text-end">
              {signs.map((sign) => (
                <span key={sign} className="font-medium text-accent">
                  {t(`reader.${sign}`)}
                  {sep}
                </span>
              ))}
              {data.part ? (
                <>
                  {!juzStart(data.part) && `${t("home.juz", { n: n(Math.ceil(data.part.hizb / 2)) })}${sep}`}
                  <span className="font-medium text-accent">{partTitle(data.part)}</span>
                </>
              ) : (
                `${t("home.juz", { n: n(data.juz) })}${sep}${t("mushaf.hizb", { n: n(data.hizb) })}`
              )}
            </span>
          </div>
          {/* The fold of the book, on the side of the facing page. */}
          <span aria-hidden="true" className={`pointer-events-none absolute inset-y-0 w-5 from-black/[0.07] to-transparent dark:from-black/40 ${right ? "left-0 bg-linear-to-r" : "right-0 bg-linear-to-l"}`} />
        </>
      )}
    </article>
  );
});

type Spans = Map<string, [first: number, last: number]>;
function wordSpans(data: BookPage): Spans {
  const out: Spans = new Map();
  for (const l of data.lines)
    if (l.kind === "text")
      for (const { id, word } of l.tokens) {
        if (!word) continue;
        const at = out.get(id);
        if (at) at[1] = word;
        else out.set(id, [word, word]);
      }
  return out;
}
const spansOf = new WeakMap<BookPage, Spans>();
function lastWordOf(data: BookPage, a: PageAyah) {
  let spans = spansOf.get(data);
  if (!spans) spansOf.set(data, (spans = wordSpans(data)));
  return spans.get(a.id)?.[1];
}
/** Memorizing: the first ayah of the page that still has hidden words. */
export const nextHidden = (data: BookPage, shown: Record<string, number>): PageAyah | undefined => data.ayahs.find((a) => stillHidden(data, a, shown[memoKeyOf(a, data.warsh)] ?? 0));
/** Whether the page has words of this ayah that are hidden, with its first `revealed` words shown. */
export function stillHidden(data: BookPage, a: PageAyah, revealed: number) {
  const last = lastWordOf(data, a);
  return !!last && wordHidden(useSettings.getState().memoStyle, last - 1, revealed);
}
export const revealNext = (data: BookPage) => {
  const { shown, reveal } = useMemoReveal.getState();
  const next = nextHidden(data, shown);
  // What goes on over the page stays hidden.
  if (next) reveal(memoKeyOf(next, data.warsh), next.ends ? ALL : (lastWordOf(data, next) ?? ALL));
  return next;
};

/** The buttons at the foot: a finger's size round a small outline. */
const foot = "press flex h-full w-12 items-center justify-center rounded-[var(--r-md)]";
const key = "flex h-8 w-11 items-center justify-center rounded-[var(--r-sm)] border";

type Colours = Map<string, string[]>;
/** Tajweed colours (Hafs, when the option is on): each ayah's words as HTML. */
function usePageTajweed(data: BookPage, live: boolean): Colours {
  const on = useSettings((s) => s.tajweed) && !data.warsh && live;
  const ids = [...new Set(data.ayahs.map((a) => a.surah))];
  // A page holds three surahs at most.
  const a = useTajweed(ids[0] ?? 1, on && ids.length > 0, true);
  const b = useTajweed(ids[1] ?? 1, on && ids.length > 1, true);
  const c = useTajweed(ids[2] ?? 1, on && ids.length > 2, true);
  return useMemo(() => {
    const out: Colours = new Map();
    if (!on) return out;
    for (const v of data.ayahs) {
      const html = [a, b, c][ids.indexOf(v.surah)]?.[v.id];
      if (html) out.set(v.id, tajweedWords(html));
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, a, b, c, on]);
}

type Taps = Pick<Props, "onShown" | "onWord"> & { spans: Spans };
function TextLine({ line, data, size, height, family, flash, asked, colours, ...taps }: Taps & { line: Extract<SetLine, { kind: "text" }>; data: BookPage; size: number; height: number; family: string; flash: string | null; asked: string | null; colours: Colours }) {
  // One run for each ayah on the line, so the ayah being recited is one band.
  const runs: SetToken[][] = [];
  for (const t of line.tokens) {
    const last = runs[runs.length - 1];
    if (last && last[0].id === t.id) last.push(t);
    else runs.push([t]);
  }
  return (
    <p
      {...fitTo(line)}
      className="quran-text mushaf-ink shrink-0 whitespace-nowrap text-text"
      style={{ fontFamily: family, fontSize: size * line.size, lineHeight: `${height}px`, ...spread(line) }}
    >
      {runs.map((r, i) => (
        <Run key={r[0].id} tokens={r} more={i < runs.length - 1} ayah={data.ayahs.find((a) => a.id === r[0].id)!} data={data} flash={flash === r[0].id} asked={asked === r[0].id} html={colours.get(r[0].id)} family={family} {...taps} />
      ))}
    </p>
  );
}

/** Whether this ayah is the one being recited, and up to which word (0 when the recording has no word timings). */
function usePlace(ayah: PageAyah, data: BookPage) {
  return usePlayer((s) => {
    if (s.surah !== ayah.surah || s.status === "idle" || !s.ayah) return -1;
    if (!data.warsh) return s.ayah === ayah.ayah ? (s.warshAyah ? 0 : (s.word ?? 0)) : -1;
    if (s.warshAyah) return s.warshAyah === ayah.ayah ? 0 : -1;
    // A recording of Hafs over the text of Warsh: the ayah in which that one begins.
    return s.ayah >= ayah.from && s.ayah <= ayah.to && warshAt(data.ayahs.filter((a) => a.surah === ayah.surah), s.ayah) === ayah ? 0 : -1;
  });
}

function Run({ tokens, more, ayah, data, flash, asked, html, family, spans, onShown, onWord }: Taps & { tokens: SetToken[]; more: boolean; ayah: PageAyah; data: BookPage; flash: boolean; asked: boolean; html?: string[]; family: string }) {
  const { t } = useTranslation();
  const { n } = useNumber();
  const heard = usePlace(ayah, data);
  // Tasmee' by voice (on the text of Hafs): the word being said, and the mistakes so far.
  const said = useRecitedWord(ayah.surah, data.warsh ? -1 : ayah.ayah);
  const marks = useMistakeWords(ayah.surah, data.warsh ? -1 : ayah.ayah);
  const mistake = useMemo(() => markClass(marks), [marks]);
  const place = said >= 0 ? said : heard;
  // Memorization, as in the other views: a tap on a hidden word shows the ayah up to it, elsewhere in the ayah the next word.
  const hide = useSettings((s) => s.hideText);
  const style = useSettings((s) => s.memoStyle);
  const memoKey = memoKeyOf(ayah, data.warsh);
  const revealed = useMemoReveal((s) => (hide ? (s.shown[memoKey] ?? 0) : 0));
  const keep = useSettings((s) => s.memoHideWhileReciting) && heard >= 0;
  const hidden = (w: number) => hide && (keep || wordHidden(style, w - 1, revealed));
  const [first, last] = spans.get(ayah.id) ?? [0, 0];
  const onTap = (e: React.MouseEvent) => {
    if (Date.now() - held.at < 700) return;
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-w]");
    const word = Number(el?.dataset.w ?? 0);
    if (hide) {
      if (keep) return;
      let to = word && hidden(word) ? word : 0;
      for (let w = first; !to && w && w <= last; w++) if (hidden(w)) to = w;
      if (!to) return; // all shown: a tap on the page like any other
      e.stopPropagation();
      useMemoReveal.getState().reveal(memoKey, to);
      onShown?.(ayah, to === last && ayah.ends);
    } else if (onWord && el && !marks && said < 0) {
      e.stopPropagation();
      onWord(ayah, word, el);
    }
  };
  const picked = useReaderUi((s) => s.sheet?.key === ayah.key && (s.warshPick == null || s.warshPick === ayah.ayah));
  // Its tafsir is open, beside the page or over it.
  const explained = useReaderUi((s) => {
    if (!s.tafsirKey) return false;
    const [surah, a] = s.tafsirKey.split(":").map(Number);
    return surah === ayah.surah && a >= ayah.from && a <= ayah.to;
  });
  const at = { surah: ayah.surah, ayah: ayah.ayah, warsh: ayah.warsh ? ayah : undefined };
  const saved = useLibrary((s) => !!bookmarkAt(s, at));
  const marked = useLibrary((s) => s.readingMark?.surah === ayah.surah && isPlaced(ayah, s.readingMark.ayah));
  const note = useLibrary((s) => !!noteAt(s, at));
  const open = (el: Element) => openAyahSheet(ayah.key, el, data.warsh ? ayah.ayah : null);
  // Hold an ayah (or right-click it) for its actions; a tap on its number does the same.
  const line = useRef<HTMLSpanElement>(null);
  const hold = useHold(() => () => line.current && open(line.current), true);
  return (
    <span
      ref={line}
      data-ayah={ayah.id}
      data-now={place >= 0 ? "" : undefined}
      className={`${place >= 0 || picked || explained ? "recite-inline" : asked ? "ayah-asked" : ""} ${flash ? "ayah-flash" : ""}`}
      onClick={hide || onWord ? onTap : undefined}
      {...hold}
    >
      {tokens.map((w, i) => (
        <span key={w.word} data-w={w.word || undefined} className={w.word ? mistake(w.word) || undefined : "relative"}>
          {w.word && hidden(w.word) ? (
            <span style={{ wordSpacing: 0 }}>
              <MemoWord text={w.text} hidden style={style} />
            </span>
          ) : w.word ? (
            <Word text={w.text} html={html?.[w.word - 1]} said={place >= w.word} pause={w.pause} family={family} />
          ) : (
            <button
              type="button"
              className="press relative rounded-full after:absolute after:inset-x-0 after:-inset-y-2"
              onClick={(e) => {
                e.stopPropagation();
                open(e.currentTarget);
              }}
              aria-label={[t("reader.ayahActionsN", { n: n(ayah.ayah) }), marked && t("reader.readingMark"), saved && t("reader.bookmarked"), note && t("reader.note")].filter(Boolean).join(" · ")}
            >
              <AyahMark ayah={ayah.ayah} marked={marked} />
            </button>
          )}
          {!w.word && <NumberMarks marked={marked} saved={saved} note={note} />}
          {i < tokens.length - 1 && " "}
        </span>
      ))}
      {more && " "}
    </span>
  );
}

/** A pause mark is written after a space, over which it stands: that space stays as it is when the line is opened. */
const MARKS = "[\\u06D6-\\u06ED\\u08F0-\\u08FF\\u0615-\\u061A]+";
const APART = new RegExp(`( ${MARKS}|^${MARKS} )`);
const APART_ALL = new RegExp(` ${MARKS}|${MARKS} `, "g");
/** The same in tajweed HTML, where the mark can have a colour of its own. */
const APART_COLOURED = new RegExp(` <span[^>]*>${MARKS}</span>`, "g");

/** The pause mark of a word, taken from the word as the font sets it with its mark (all but the mark is cut away). */
function PauseMark({ text, drop, family }: NonNullable<SetToken["pause"]> & { family: string }) {
  const cut = `calc(50% + ${(BAND.bottom - middle(family)).toFixed(3)}em)`;
  return (
    <span className="inline-block w-0" aria-hidden="true">
      <span className="block w-max" style={{ clipPath: `inset(-2em -1em ${cut} -1em)`, transform: `translateY(${drop.toFixed(3)}em)` }}>
        {text}
      </span>
    </span>
  );
}

export const Word = memo(function Word({ text, html, said, pause, family }: { text: string; html?: string; said?: boolean; pause?: SetToken["pause"]; family?: string }) {
  const cls = said ? "text-accent" : undefined;
  if (pause && family)
    return (
      <span className={cls}>
        <PauseMark {...pause} family={family} />
        {html ? <span dangerouslySetInnerHTML={{ __html: signsHtml(html.replace(APART_COLOURED, "").replace(APART_ALL, "")) }} /> : withSigns(text)}
      </span>
    );
  if (html) return <span className={cls} dangerouslySetInnerHTML={{ __html: signsHtml(html.replace(APART_ALL, '<span style="word-spacing:0">$&</span>')) }} />;
  return (
    <span className={cls}>
      {text.includes(" ")
        ? text.split(APART).map((part, i) =>
            i % 2 ? (
              <span key={i} style={{ wordSpacing: 0 }}>
                {withSigns(part)}
              </span>
            ) : (
              withSigns(part)
            ),
          )
        : withSigns(text)}
    </span>
  );
});
