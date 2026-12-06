import type { ReactNode } from "react";

export type MemoStyle = "all" | "firstWord" | "firstLetters" | "blur";

// First letter plus the marks on it (harakat, small high letters), so the hint keeps its vowels.
const FIRST = /^\S[ؐ-ًؚ-ٰٟۖ-ۭ]*/;

/** Is word `i` of an ayah hidden right now (blur hides the whole block instead, so never per word)? */
export function wordHidden(style: MemoStyle, i: number, revealed: number) {
  if (style === "blur" || i < revealed) return false;
  return style !== "firstWord" || i > 0;
}

/**
 * A memorization-hidden word: a quiet bar the width of the word (layout never jumps), or, for "first
 * letters", the first letter kept visible. Zero-width joiners keep the letter in its joined form.
 */
export function MemoWord({ text, hidden, style }: { text: string; hidden: boolean; style: MemoStyle }): ReactNode {
  if (!hidden) return text;
  if (style === "firstLetters") {
    const first = text.match(FIRST)?.[0] ?? "";
    return (
      <>
        {first}
        {"‍"}
        <span className="memo-hidden">
          {"‍"}
          {text.slice(first.length)}
        </span>
      </>
    );
  }
  return <span className="memo-hidden">{text}</span>;
}
