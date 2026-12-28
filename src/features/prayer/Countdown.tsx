import { useEffect, useState } from "react";
import { nextPrayer, type Moment } from "@/lib/api/prayer";
import { localizeDigits, useNumber } from "@/lib/format";

/** Live h:mm:ss until the next prayer, ticking each second. */
export function Countdown({ around, className = "" }: { around: Moment[]; className?: string }) {
  const { digits } = useNumber();
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const next = nextPrayer(around);
  const secs = Math.max(0, Math.round(next.minutesLeft * 60));
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  const text = `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return (
    <span className={`tabular-nums ${className}`} role="timer" aria-live="off" dir="ltr">
      {localizeDigits(text, digits)}
    </span>
  );
}
