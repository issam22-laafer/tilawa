import type { ReactNode } from "react";
import { withSigns } from "@/features/quran/Signs";
import { create } from "zustand";
import { useSettings } from "@/features/settings/store";
import { usePlayer } from "@/features/player/store";
import { warshDrawn, warshWritten } from "@/lib/warsh-place";

export type MemoStyle = "all" | "firstWord" | "firstLetters" | "blur";

/** "Reveal the whole ayah". */
export const ALL = 1e9;

// First letter plus the marks on it (harakat, small high letters, Quranic marks), so the hint keeps its vowels.
// Only the mark blocks: a range like ؐ-ً would also take in the letters (U+0621–064A) and show the whole word.
const FIRST = /^\S[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF]*/;

/** Is word `i` (0-based) of an ayah hidden, with its first `revealed` words shown? */
export function wordHidden(style: MemoStyle, i: number, revealed: number) {
  if (i < revealed) return false;
  return style !== "firstWord" || i > 0;
}

/**
 * A memorization-hidden word: a quiet bar the width of the word (layout never jumps), the word blurred, or, for
 * "first letters", the first letter kept visible (a zero-width joiner keeps its joined form) with a bar for the rest.
 */
export function MemoWord({ text, hidden, style }: { text: string; hidden: boolean; style: MemoStyle }): ReactNode {
  if (!hidden) return withSigns(text);
  // The sign of a hizb before the word is not part of what is memorized.
  if (/^۞\s/.test(text))
    return (
      <>
        {withSigns("۞ ")}
        <MemoWord text={text.slice(2)} hidden style={style} />
      </>
    );
  if (style === "blur") return <span className="memo-blur">{text}</span>;
  if (style === "firstLetters") {
    // As it is written: some signs of Warsh are shown before or after their letter (lib/warsh-place.ts).
    const first = warshWritten(text).match(FIRST)?.[0] ?? "";
    // The whole word keeps its place, unseen; over it, the letter and a bar up to the end of the word.
    return (
      <span className="relative whitespace-nowrap">
        <span className="invisible">{text}</span>
        <span className="absolute inset-0 flex leading-[normal]" aria-hidden="true">
          <span>
            {warshDrawn(first)}
            {text.length > first.length && "\u200d"}
          </span>
          <span className="memo-hidden min-w-0 flex-1" />
        </span>
      </span>
    );
  }
  return <span className="memo-hidden">{text}</span>;
}

/**
 * How many words of each ayah ("2:255") are revealed, shared by the ayah view, the mushaf and the ayah sheet.
 * Not saved: every memorization session starts hidden.
 */
export const useMemoReveal = create<{
  shown: Record<string, number>;
  reveal: (key: string, words: number) => void;
  reset: () => void;
}>()((set) => ({
  shown: {},
  reveal: (key, words) => set((s) => ((s.shown[key] ?? 0) >= words ? s : { shown: { ...s.shown, [key]: words } })),
  reset: () => set({ shown: {} }),
}));

/** The key of an ayah of Warsh there: its own number, since two of them can share a Hafs one. */
export const warshMemoKey = (surah: number, ayah: number) => `w${surah}:${ayah}`;

/** The key of an ayah on a page of the mushaf. */
export const memoKeyOf = (a: { surah: number; ayah: number; key: string }, warsh: boolean) => (warsh ? warshMemoKey(a.surah, a.ayah) : a.key);

// Turning the mode on or off, or changing how ayahs are hidden, hides everything again.
useSettings.subscribe((s, p) => {
  if (s.hideText !== p.hideText || s.memoStyle !== p.memoStyle) useMemoReveal.getState().reset();
});

/**
 * Memorization with a recitation playing: what the reciter has said is shown. Word by word as each word is recited
 * (recitations with word timing), and the whole ayah once the reciter moves on. Tasmee' ("hide while reciting")
 * keeps the recited ayah hidden until then, so it can be recited from memory first and checked after.
 */
usePlayer.subscribe((p, prev) => {
  const s = useSettings.getState();
  if (!s.hideText) return;
  const was = prev.status !== "idle" && prev.surah && prev.ayah ? `${prev.surah}:${prev.ayah}` : null;
  const now = p.status !== "idle" && p.surah && p.ayah ? `${p.surah}:${p.ayah}` : null;
  const { reveal } = useMemoReveal.getState();
  if (was && was !== now) reveal(was, ALL);
  const wasWarsh = prev.status !== "idle" && prev.surah && prev.warshAyah ? warshMemoKey(prev.surah, prev.warshAyah) : null;
  if (wasWarsh && wasWarsh !== (p.status !== "idle" && p.surah && p.warshAyah ? warshMemoKey(p.surah, p.warshAyah) : null)) reveal(wasWarsh, ALL);
  if (now && p.word && !s.memoHideWhileReciting) reveal(now, p.word);
});
