import type { BookPage, Line, Token } from "@/lib/mushaf";

/**
 * Sets a page in lines of one width, as a printed mushaf does: every line runs from edge to edge, with words set
 * close. The printed page gets there by drawing letters wider or narrower, so here too a line's difference is shared
 * between its letters and its spaces: neither shows. All measures are in em, so a page is set once for every size.
 */
export type SetLine =
  | Exclude<Line, { kind: "text" }>
  | {
      kind: "text";
      tokens: SetToken[];
      /** Added to each space (or taken from it). */
      gap: number;
      /** Letters drawn wider (above 1) or narrower. */
      stretch: number;
      /** Below 1: the few lines still too long are set smaller. */
      size: number;
      /** How much of the page's width it takes before its letters are stretched: 1 is all of it. */
      fills: number;
    };
export interface SetPage {
  /** Width of the lines. */
  width: number;
  raised: boolean;
  lines: SetLine[];
}

/** Line width, in em. Pages hold more or less text: within these bounds, each is set for its own middle line. */
const MIN = 15.6;
const MAX = 18.2;
const SPACE = { tighter: -0.12, wider: 0.42 };
/** Words stand closer in a printed mushaf than the space of the font puts them: taken from each space, the text is larger. */
const CLOSER = 0.12;
const LETTERS = { narrower: 0.9, wider: 1.1 };

let ctx: CanvasRenderingContext2D | null = null;
const done = new WeakMap<BookPage, Map<string, SetPage>>();

/** Width of the medallion that holds an ayah's number (Ornaments.tsx), in em. */
export const MARK_WIDTH = 1.24;
/** Width of a sign of a hizb or of a sajdah (.quran-sign), in em. */
const SIGN_WIDTH = 0.56;

/** A word with its pause mark over it: the word alone, then both as the font sets them, and how far to lower the mark. */
export interface Pause {
  text: string;
  drop: number;
}
export type SetToken = Token & { pause?: Pause };
/**
 * The text writes a pause mark after a space. Without that space the font sets it over the last letter, where a printed
 * mushaf has it, but always at the height of the tallest letters: it is lowered to stand just over its own word.
 */
const PAUSED = /^(\S+) ([\u06D6-\u06DB])$/;
/** The band the font keeps for these marks (both Quran fonts, in em over the baseline), and the air left under them. */
export const BAND = { bottom: 1.3, top: 1.86 };
const AIR = 0.07;
const LOWEST = 0.92;

const PX = 40;
let ink: CanvasRenderingContext2D | null = null;
const drops = new Map<string, number>();
function raise(t: Token, family: string): SetToken {
  const m = t.word ? PAUSED.exec(t.text) : null;
  if (!m) return t;
  const text = m[1] + m[2];
  let drop = drops.get(family + text);
  if (drop == null) drops.set(family + text, (drop = room(text, family)));
  return { ...t, text: m[1], pause: { text, drop } };
}
/** How far the mark can come down before it meets the letters and vowels under it. */
function room(text: string, family: string): number {
  ink ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  const { canvas } = ink;
  ink.font = `${PX}px ${family}`;
  const w = (canvas.width = Math.ceil(ink.measureText(text).width) + 2 * PX);
  const base = Math.ceil(BAND.top * PX) + 2;
  canvas.height = base;
  Object.assign(ink, { font: `${PX}px ${family}`, direction: "rtl", textAlign: "right" });
  ink.fillText(text, w - PX, base);
  const px = ink.getImageData(0, 0, w, base).data;
  const cut = base - Math.round(BAND.bottom * PX);
  const inked = (x: number, y: number) => px[(y * w + x) * 4 + 3] > 40;
  let [from, to] = [w, -1];
  for (let y = 0; y < cut; y++) for (let x = 0; x < w; x++) if (inked(x, y)) [from, to] = [Math.min(from, x), Math.max(to, x)];
  if (to < 0) return 0;
  let y = cut;
  const over = Math.round(LOWEST * PX);
  for (; y < base - over; y++) for (let x = Math.max(0, from - 2); x <= Math.min(w - 1, to + 2); x++) if (inked(x, y)) return Math.max(0, (y - cut) / PX - AIR);
  return (y - cut) / PX;
}
/** From the middle of a line to its baseline, in em: where the font puts one in the other. */
export const middle = (family: string) => {
  ctx ??= document.createElement("canvas").getContext("2d")!;
  ctx.font = `100px ${family}`;
  const m = ctx.measureText("ب");
  return (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 200;
};

/** `raised`: pause marks over the last letter of their word. `wide`: lines longer than the page asks for by so much (letters and spaces take it). */
export function setPage(page: BookPage, family: string, raised = false, wide = 1): SetPage {
  wide = Math.round(wide * 100) / 100;
  const id = `${family}${raised ? "^" : ""}${wide}`;
  const known = done.get(page)?.get(id);
  if (known) return known;
  ctx ??= document.createElement("canvas").getContext("2d")!;
  ctx.font = `100px ${family}`;
  const text = (s: string) => ctx!.measureText(s).width / 100;
  const measure = (tokens: Token[]) => {
    const all = tokens.map((t) => (t.word ? t.text : "")).join(" ");
    const signs = all.match(/[۞۩]/g) ?? [];
    return text(all) + MARK_WIDTH * tokens.filter((t) => !t.word).length + signs.reduce((sum, s) => sum + SIGN_WIDTH - text(s), 0);
  };

  const lines = raised ? page.lines.map((l) => (l.kind === "text" ? { ...l, tokens: l.tokens.map((t) => raise(t, family)) } : l)) : page.lines;
  const natural = lines.map((l) => (l.kind === "text" ? measure(l.tokens) : 0));
  const close = natural.map((w, i) => (lines[i].kind === "text" ? w - CLOSER * (lines[i].tokens.length - 1) : 0));
  const sorted = close.filter(Boolean).sort((a, b) => a - b);
  let width = Math.min(MAX, Math.max(MIN, sorted[Math.floor(sorted.length * 0.6)] ?? 0));
  const opening = page.page <= 2;
  if (opening) width = Math.max(...natural) * 1.12;
  width *= wide;
  const out: SetPage = { width, raised, lines: lines.map((l, i) => (l.kind === "text" ? fill(l, natural[i], width, opening, wide) : l)) };
  if (!done.has(page)) done.set(page, new Map());
  done.get(page)!.set(id, out);
  return out;
}

/** How a line is filled, as styles: its spaces and the width of its letters (and what the screen asks for besides: useFit.ts). */
export const spread = (line: { gap: number; stretch: number }) => ({ wordSpacing: `${line.gap.toFixed(4)}em`, transform: `scale(calc(${line.stretch.toFixed(4)} * var(--fit-x, 1)), var(--fit-y, 1))` });

function fill({ tokens, last }: Extract<Line, { kind: "text" }>, natural: number, width: number, centred: boolean, wide = 1): SetLine {
  const spaces = tokens.length - 1;
  // The opening pages and a surah's short last line are centred, and so is a line too short to be opened well.
  if (!spaces || (natural < width && (centred || natural < (width / wide) * (last ? 0.8 : 0.66)))) {
    const size = Math.min(1, width / natural);
    return { kind: "text", tokens, gap: 0, stretch: 1, size, fills: (natural * size) / width };
  }
  // With the words standing close, the letters take most of the difference: open spaces are what a printed line avoids.
  const share = Math.min(LETTERS.wider, Math.max(LETTERS.narrower, (width / (natural - CLOSER * spaces)) ** 0.8));
  const gap = Math.min(SPACE.wider, Math.max(SPACE.tighter, (width / share - natural) / spaces));
  // What the spaces could not take, the letters do, and then the size.
  const rest = width / (natural + gap * spaces);
  const stretch = Math.max(LETTERS.narrower, rest);
  const size = Math.min(1, rest / stretch);
  return { kind: "text", tokens, gap, stretch, size, fills: ((natural + gap * spaces) * size) / width };
}
