import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEFAULT_RECITER, type SurahReciter } from "./reciters";

export interface Repeat {
  mode: "off" | "ayah" | "range";
  times: number; // total plays per cycle (1 = no repeat)
  from: number;
  to: number;
  /** Seconds of silence before each repeat (memorization: time to recite it back). */
  gap?: number;
}

export interface QueueItem {
  surah: number;
  reciterId: string;
}

export interface PlayerState {
  // preferences (persisted)
  reciterId: string;
  /** mp3quran reciters chosen from the library are remembered here so they can be resolved by id. */
  extraReciters: Record<string, SurahReciter>;
  speed: number;
  volume: number;
  autoContinue: boolean;
  // session
  status: "idle" | "loading" | "playing" | "paused" | "error";
  surah: number | null;
  ayah: number | null;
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

export const usePlayer = create<PlayerState>()(
  persist(
    (set) => ({
      reciterId: DEFAULT_RECITER,
      extraReciters: {},
      speed: 1,
      volume: 1,
      autoContinue: true,
      status: "idle",
      surah: null,
      ayah: null,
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
      name: "rahiqna-player",
      version: 1,
      partialize: (s) => ({
        reciterId: s.reciterId,
        extraReciters: s.extraReciters,
        speed: s.speed,
        volume: s.volume,
        autoContinue: s.autoContinue,
        // Remember range, count and pause for next time, but always start with repeat off.
        repeat: { ...s.repeat, mode: "off" as const },
      }),
    },
  ),
);
