import { useState } from "react";
import { useDayPhase } from "@/features/home/Today";
import { FIVE, type Prayer5 } from "@/features/prayer/prayerStore";

/**
 * The adhkar after the prayer are said five times a day: each prayer has a count of its own, the one that came last to
 * begin with. After midnight that is still Isha, of the night before: apart from the Isha of the new day.
 */
export function useAfterPrayer() {
  const { now, fajr, dhuhr, asr, maghrib, isha } = useDayPhase();
  const night = now < fajr;
  const last: Prayer5 = night || now >= isha ? "Isha" : now >= maghrib ? "Maghrib" : now >= asr ? "Asr" : now >= dhuhr ? "Dhuhr" : "Fajr";
  const [chosen, choose] = useState<Prayer5 | null>(null);
  /** The name its counts are kept under. */
  const trackOf = (p: Prayer5) => `after-prayer@${p === "Isha" && night ? "night" : p}`;
  // A page left open until the next prayer goes on to it, unless another was chosen.
  return { prayers: FIVE, prayer: chosen ?? last, choose, trackOf };
}
