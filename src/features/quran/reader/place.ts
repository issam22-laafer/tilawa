import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { isBookPath } from "@/components/layout/nav";
import { useRecite } from "@/features/recite/store";
import { useSettings, type Riwaya } from "@/features/settings/store";
import { pageOfAyah } from "@/lib/mushaf";

/** The text on the page: the riwayah chosen, but tasmee' by voice shows the Hafs text it follows. */
export function useShownRiwaya(): Riwaya {
  const chosen = useSettings((s) => s.riwaya);
  const recite = useRecite((s) => s.status !== "off" && s.status !== "intro");
  return recite ? "hafs" : chosen;
}

/** To an ayah (its Hafs number) in the view that is open: its page in the mushaf book, otherwise its place in the surah. */
export function useGoToAyah() {
  const navigate = useNavigate();
  return useCallback(
    async (surah: number, ayah: number, riwaya: Riwaya = "hafs") => {
      const surahUrl = `/surah/${surah}/${ayah}`;
      const { pathname } = window.location;
      if (!isBookPath(pathname)) return void navigate(surahUrl, { replace: pathname.startsWith("/surah/") });
      const page = await pageOfAyah(riwaya, surah, ayah);
      // Left meanwhile: stay where the reader went.
      if (isBookPath(window.location.pathname)) navigate(`/mushaf/${page}`, { replace: true, state: { keepScroll: true, flash: `${surah}:${ayah}` } });
    },
    [navigate],
  );
}
