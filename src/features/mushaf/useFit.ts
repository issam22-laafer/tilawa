import { useLayoutEffect, type RefObject } from "react";

/** The share of the page's width a line is set for, read by `useFit`. */
export const fitTo = (line: { fills: number }) => ({ "data-fills": line.fills.toFixed(4) });

/**
 * Lines are set from measures of the font, before they are drawn. A phone can draw them otherwise: a text size of its own,
 * its own rounding, a font that came late. So the drawn lines are measured too, before they are seen, and whatever is
 * missing (or too much) is made up for: they go from side to side on every screen. `again`: what the lines are made of.
 */
export function useFit(ref: RefObject<HTMLElement | null>, again: unknown) {
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const lines = [...root.querySelectorAll<HTMLElement>("[data-fills]")];
    const apply = () => {
      const all = lines.map((el) => ({ el, by: (el.parentElement!.clientWidth * Number(el.dataset.fills)) / el.offsetWidth }));
      const known = all.filter(({ by }) => by > 0 && Number.isFinite(by));
      if (!known.length) return;
      // What they all have in common is the size of the letters; the little that is left is each line's own.
      const size = known.map(({ by }) => by).sort((a, b) => a - b)[known.length >> 1];
      root.style.setProperty("--fit-y", size.toFixed(4));
      // Words hidden for memorizing can be shorter than the text: such a line is not pulled.
      for (const { el, by } of known) el.style.setProperty("--fit-x", (Math.abs(by / size - 1) < 0.08 ? by : size).toFixed(4));
    };
    const ro = new ResizeObserver(apply);
    lines.forEach((el) => ro.observe(el));
    apply();
    return () => ro.disconnect();
  }, [ref, again]);
}
