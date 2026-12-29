import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { CURATED, DEFAULT_RECITER, DEFAULT_WARSH, WARSH, type SurahReciter } from "./reciters";

export interface Repeat {
  mode: "off" | "ayah" | "range";
  times: number; // total plays per cycle (1 = no repeat)
  // The range, in the ayah numbers of the recording that plays.
  from: number;
  to: number;
  /** The surah the range is of. */
  surah?: number;
  /** Seconds of silence before each repeat (memorization: time to recite it back). */
  gap?: number;
}

export interface QueueItem {
  surah: number;
  reciterId: string;
}

export interface PlayerState {
  // preferences (persisted)
  /**
   * The default reciter: what plays from the reader, Home and the index, what Settings shows and what downloads
   * are offered for. Only an explicit choice changes it (picker, "Use for reading"), never playing from Listen.
   */
  reciterId: string;
  /** The same, while the text on screen is that of Warsh. */
  warshReciterId: string;
  /** mp3quran reciters chosen from the library are remembered here so they can be resolved by id. */
  extraReciters: Record<string, SurahReciter>;
  speed: number;
  volume: number;
  autoContinue: boolean;
  /** Where the listener stopped, to carry on from after the app was closed; null once a recitation came to its end. */
  stopped: { surah: number; reciterId: string; ayah: number | null; warshAyah: number | null; seconds: number; continuous: boolean } | null;
  // session
  /** The reciter of what is loaded (a Listen recording, or a fallback for a surah the default lacks); null when idle. */
  playingId: string | null;
  /** "Play all" from a reciter's page: go on to the next surah even with auto-continue off. */
  continuous: boolean;
  status: "idle" | "loading" | "playing" | "paused" | "error";
  surah: number | null;
  ayah: number | null;
  /** A recording of Warsh: the ayah's number there (`ayah` is then the Hafs ayah it begins with, as links and saves use). */
  warshAyah: number | null;
  word: number | null;
  position: number;
  duration: number;
  repeat: Repeat;
  repeatLeft: number;
  sleep: { mode: "off" | "time" | "surah"; until?: number; minutes?: number };
  queue: QueueItem[];
  expanded: boolean;
  pickerOpen: boolean;
  set: (p: Partial<PlayerState>) => void;
}

// The position moves several times a second and none of it is kept: only a real change is written to the device.
let written: string | null = null;
const onlyChanges = {
  getItem: (k: string) => (written = localStorage.getItem(k)),
  setItem: (k: string, v: string) => {
    if (v !== written) localStorage.setItem(k, (written = v));
  },
  removeItem: (k: string) => {
    written = null;
    localStorage.removeItem(k);
  },
};

export const usePlayer = create<PlayerState>()(
  persist(
    (set) => ({
      reciterId: DEFAULT_RECITER,
      warshReciterId: DEFAULT_WARSH,
      extraReciters: {},
      speed: 1,
      volume: 1,
      autoContinue: true,
      stopped: null,
      playingId: null,
      continuous: false,
      status: "idle",
      surah: null,
      ayah: null,
      warshAyah: null,
      word: null,
      position: 0,
      duration: 0,
      repeat: { mode: "off", times: 3, from: 1, to: 1 },
      repeatLeft: 0,
      sleep: { mode: "off" },
      queue: [],
      expanded: false,
      pickerOpen: false,
      set: (p) => set(p),
    }),
    {
      name: "rahiquna-player",
      storage: createJSONStorage(() => onlyChanges),
      version: 1,
      partialize: (s) => ({
        reciterId: s.reciterId,
        warshReciterId: s.warshReciterId,
        extraReciters: s.extraReciters,
        speed: s.speed,
        volume: s.volume,
        autoContinue: s.autoContinue,
        stopped: s.stopped,
        // Remember range, count and pause for next time, but always start with repeat off.
        repeat: { ...s.repeat, mode: "off" as const },
      }),
      // A default that can no longer be resolved (an old backup, a library entry that was dropped) goes back to
      // the house default, so the name shown, the audio played and the downloads offered always agree.
      merge: (persisted, current) => {
        const p = { ...current, ...(persisted as Partial<PlayerState>) };
        if (![...CURATED, ...WARSH].some((r) => r.id === p.reciterId) && !p.extraReciters?.[p.reciterId]) p.reciterId = DEFAULT_RECITER;
        if (!WARSH.some((r) => r.id === p.warshReciterId) && !p.extraReciters?.[p.warshReciterId]) p.warshReciterId = DEFAULT_WARSH;
        const last = p.stopped?.reciterId;
        if (last && ![...CURATED, ...WARSH].some((r) => r.id === last) && !p.extraReciters?.[last]) p.stopped = null;
        return p;
      },
    },
  ),
);
