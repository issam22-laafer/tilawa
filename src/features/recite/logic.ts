import type { CheckerEvent, EngineEvent, ErrorClass, PositionEvent, PronunciationErrorClass } from "@tilawa/core";

/** What is being recited: ayahs `from`–`to` of one surah. */
export interface Range {
  surah: number;
  from: number;
  to: number;
}
export type MistakeKind = "wrong" | "missed" | "added" | "skipped" | "sound";
/** What to go over in how a word was pronounced. */
export type Sound = "vowel" | "letter" | "shadda" | "madd" | "tafkheem" | "ghunna" | "qalqalah";
export interface Mistake {
  id: string;
  ayah: number;
  /** 1-based, as in the reader (scripts/check-recite.ts checks that both split every ayah the same way). */
  word: number;
  kind: MistakeKind;
  /** false: the engine heard something else there but can't tell for certain, so the reader is asked to check. */
  sure: boolean;
  /** For kind "sound"; `letters`: the ones that are easily mixed up. */
  sound?: Sound;
  letters?: string;
  /** A skipped passage that runs on to the end of this ayah: all of it is marked. */
  to?: number;
}
export interface Progress {
  /** "searching" until the place is found. */
  place: "searching" | "following" | "lost";
  /** The word being said. */
  cursor: { ayah: number; word: number } | null;
  /** The ayahs recited, in the order they were first reached. */
  ayahs: number[];
  /** How many times the place moved within each ayah: once can be a slip on the way to another. */
  moves: Record<number, number>;
  mistakes: Mistake[];
  /** Heard just now, and maybe about to be corrected: shown after HOLD if it still stands. */
  pending: (Mistake & { time: number })[];
}
export const START: Progress = { place: "searching", cursor: null, ayahs: [], moves: {}, mistakes: [], pending: [] };

const KIND: Partial<Record<ErrorClass, MistakeKind>> = { wrong_word: "wrong", omitted_word: "missed", added_word: "added", skipped_passage: "skipped" };

const SOUND: Record<PronunciationErrorClass, [Sound, string?]> = {
  short_vowel: ["vowel"],
  long_vowel: ["madd"],
  vowel_length: ["madd"],
  madd_natural: ["madd"],
  missing_shadda: ["shadda"],
  tafkheem: ["tafkheem"],
  ghunna: ["ghunna"],
  qalqalah: ["qalqalah"],
  consonant_h_ha: ["letter", "ح ه"],
  consonant_ain_hamza: ["letter", "ع ء"],
  consonant_sad_sin: ["letter", "ص س"],
  consonant_dad_dal: ["letter", "ض د"],
  consonant_ta_ta: ["letter", "ط ت"],
  consonant_qaf_kaf: ["letter", "ق ك"],
  consonant_dhal_zay: ["letter", "ذ ز د"],
  consonant_tha_sin: ["letter", "ث س ت"],
  consonant_zha_dhal: ["letter", "ظ ذ ض"],
  consonant_kha_ha: ["letter", "خ ح غ"],
  consonant_shin_sin: ["letter", "ش س"],
  consonant_other: ["letter"],
};

/** How sure the engine must be of what it heard for an unconfirmed mistake to be shown (measured: about one needless mark in ten minutes). */
const DOUBT = 0.9;
/** Milliseconds: most false alarms are taken back within two seconds. */
const HOLD = 2000;

/** One event of the engine. The same object comes back when nothing changed, so nothing is drawn again. */
export function step(p: Progress, e: EngineEvent, range: Range): Progress {
  if (e.type === "position") return due(place(p, e, range), e.timeMs);
  return e.type === "checker" ? due(judge(p, e, range), e.timeMs) : p;
}
const within = (w: { surah: number; ayah: number }, r: Range) => w.surah === r.surah && w.ayah >= r.from && w.ayah <= r.to;

function place(p: Progress, e: PositionEvent, range: Range): Progress {
  if (e.state === "lost") return p.place === "lost" ? p : { ...p, place: "lost" };
  const at = e.observed[0]?.word;
  // Several places still fit, or it is outside what was asked: wait.
  if (e.state !== "locked" || !at || !within(at, range)) return p;
  if (p.place === "following" && p.cursor?.ayah === at.ayah && p.cursor.word === at.word) return p;
  // It began at another ayah than the one first thought: that one wasn't recited.
  const not = e.withdrawn?.map((w) => w.ayah) ?? [];
  const ayahs = not.length ? p.ayahs.filter((a) => !not.includes(a)) : p.ayahs;
  return {
    ...p,
    place: "following",
    cursor: { ayah: at.ayah, word: at.word },
    ayahs: ayahs.includes(at.ayah) ? ayahs : [...ayahs, at.ayah],
    moves: { ...p.moves, [at.ayah]: (p.moves[at.ayah] ?? 0) + 1 },
  };
}

function judge(p: Progress, e: CheckerEvent, range: Range): Progress {
  if (e.errorClass in SOUND) return pronounced(p, e, range);
  const kind = KIND[e.errorClass];
  if (!kind || !within(e.location, range)) return p;
  const { ayah, word } = e.location;
  const was = p.mistakes.find((m) => m.id === e.id);
  const others = <T extends Mistake>(list: T[]) => (list.some((m) => m.id === e.id) ? list.filter((m) => m.id !== e.id) : list);
  // Corrected by the reader, or explained by what followed.
  if (e.state === "resolved") return was || p.pending.some((m) => m.id === e.id) ? { ...p, mistakes: others(p.mistakes), pending: others(p.pending) } : p;
  // Sure: confirmed, or left out and already gone past ("due": measured, all 27 were real; waiting for "confirmed" can take 20 seconds).
  const sure = e.state === "confirmed" || e.due === true;
  // A word cut short by stopping on it is not a mistake.
  const stop = kind === "wrong" && !!e.observed && !!e.expected?.startsWith(e.observed);
  if (!sure && (stop || (e.confidence < DOUBT && !was?.sure))) return e.state === "uncertain" ? { ...p, mistakes: others(p.mistakes), pending: others(p.pending) } : p;
  if (was && was.sure === sure) return p;
  // Where the reader took up again after a skipped passage: the first later ayah that was really recited.
  const again = kind === "skipped" ? (p.ayahs.filter((a) => a > ayah && p.moves[a] > 1).sort((a, b) => a - b)[0] ?? p.cursor?.ayah ?? ayah) : ayah;
  const m: Mistake = { id: e.id, ayah, word, kind, sure, ...(again > ayah && { to: again - 1 }) };
  if (was) return e.state === "suspected" && !sure ? p : { ...p, mistakes: p.mistakes.map((x) => (x === was ? { ...m, to: was.to ?? m.to } : x)) };
  if (!sure && e.state === "suspected") return p.pending.some((x) => x.id === e.id) ? p : { ...p, pending: [...p.pending, { ...m, time: e.timeMs }] };
  return { ...p, mistakes: [...p.mistakes, m], pending: others(p.pending) };
}

/** A note on how a word was pronounced: only once the engine has settled it, and never as a sure mistake. */
function pronounced(p: Progress, e: CheckerEvent, range: Range): Progress {
  const { ayah, word } = e.location;
  if (e.state !== "confirmed" || !within(e.location, range) || p.mistakes.some((m) => m.id === e.id)) return p;
  const [sound, letters] = SOUND[e.errorClass as PronunciationErrorClass];
  return { ...p, mistakes: [...p.mistakes, { id: e.id, ayah, word, kind: "sound", sure: false, sound, ...(letters && { letters }) }] };
}

function due(p: Progress, now: number): Progress {
  const ready = p.pending.filter((m) => now - m.time >= HOLD);
  if (!ready.length) return p;
  return { ...p, mistakes: [...p.mistakes, ...ready.map(({ time: _, ...m }) => m)], pending: p.pending.filter((m) => !ready.includes(m)) };
}

/** In the order of the mushaf, one per word. */
export function inOrder(mistakes: Mistake[]): Mistake[] {
  const seen = new Set<string>();
  return [...mistakes]
    .sort((a, b) => a.ayah - b.ayah || a.word - b.word || Number(b.sure) - Number(a.sure) || Number(a.kind === "sound") - Number(b.kind === "sound"))
    .filter((m) => {
      const at = `${m.ayah}:${m.word}`;
      return !seen.has(at) && !!seen.add(at);
    });
}

/**
 * The marked words of an ayah as text, so that only the ayah that changes is drawn again: "3,7", "2+" from the 2nd to
 * its end, "5?" when it isn't sure.
 */
export const marksOf = (mistakes: Mistake[], ayah: number) =>
  mistakes
    .filter((m) => m.ayah === ayah || (m.ayah < ayah && ayah <= (m.to ?? 0)))
    .map((m) => `${m.ayah === ayah ? m.word : 1}${m.to ? "+" : ""}${m.sure ? "" : "?"}`)
    .join(",");
/** The class of each word, from marksOf(). */
export function markClass(marks: string) {
  const all = marks.split(",").filter(Boolean).map((m) => ({ at: Number.parseInt(m), on: m.includes("+"), sure: !m.endsWith("?") }));
  return (word: number) => {
    const here = all.filter((m) => m.at === word || (m.on && word > m.at));
    return !here.length ? "" : here.some((m) => m.sure) ? "recite-mistake" : "recite-doubt";
  };
}

export interface Place {
  surah: number;
  ayah: number;
  /** When it was first heard, on the clock of the session that listens. */
  since: number;
}
/** Said before any surah, so it tells nothing: al-Fatihah 1 and an-Naml 30. */
const basmala = (w: { surah: number; ayah: number }) => (w.surah === 1 && w.ayah === 1) || (w.surah === 27 && w.ayah === 30);
/**
 * Finds the surah and ayah that are being recited, from the events of a session that knows neither. `words`: how many
 * words have to be followed there before it is believed.
 */
export function finder(words = 1) {
  const guesses: Place[] = [];
  let followed: { surah: number; words: Set<string> } | undefined;
  return (e: EngineEvent): Place | null => {
    if (e.type !== "position") return null;
    const at = e.observed[0]?.word;
    if (e.state !== "locked" || !at) {
      // Several places still fit: the ayah it began with is among them.
      guesses.push(...e.observed.map(({ word: w }) => ({ surah: w.surah, ayah: w.ayah, since: e.timeMs })));
      if (e.state === "lost") followed = undefined;
      return null;
    }
    guesses.push({ surah: at.surah, ayah: at.ayah, since: e.timeMs });
    if (basmala(at)) return null;
    if (followed?.surah !== at.surah) followed = { surah: at.surah, words: new Set() };
    followed.words.add(`${at.ayah}:${at.word}`);
    if (followed.words.size < words) return null;
    // It is sure only some words in, sometimes an ayah later (many surahs open alike): back to where it began.
    let start = { surah: at.surah, ayah: at.ayah, since: e.timeMs };
    for (const g of [...guesses].reverse()) if (g.surah === at.surah && (g.ayah === start.ayah || g.ayah === start.ayah - 1) && !(g.surah === 27 && basmala(g))) start = g;
    return start;
  };
}
