import { useEffect, useRef, useState } from "react";

const STEP = 100;

/**
 * For lists that can grow to thousands: how many to show, and what to put after them, which brings the next hundred as it
 * comes near the screen. `key`: another list (a filter, a search) starts again from the first hundred.
 */
export function useMore(total: number, key = "") {
  const [shown, setShown] = useState({ key, count: STEP });
  const count = shown.key === key ? shown.count : STEP;
  const end = useRef<HTMLDivElement>(null);
  const left = count < total;
  useEffect(() => {
    if (!left || !end.current) return;
    const watch = new IntersectionObserver((seen) => seen.some((e) => e.isIntersecting) && setShown({ key, count: count + STEP }), { rootMargin: "800px" });
    watch.observe(end.current);
    return () => watch.disconnect();
  }, [left, count, key]);
  return { count, more: left ? <div ref={end} aria-hidden="true" className="h-px" /> : null };
}
