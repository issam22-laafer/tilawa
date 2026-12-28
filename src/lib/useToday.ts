import { useEffect, useState } from "react";

/** "2026-12-28" in the phone's own calendar. */
export const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Today's date, still right on a page left open past midnight. */
export function useToday() {
  const [day, setDay] = useState(() => localDay());
  useEffect(() => {
    const check = () => setDay(localDay());
    const timer = setInterval(check, 30_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  return day;
}
