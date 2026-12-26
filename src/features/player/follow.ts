/** Ayah following during playback: which reciters can, and which ayah a moment of the audio belongs to. */

export interface AyahTiming {
  timestamp_from: number;
  timestamp_to: number;
}

/**
 * Index of the ayah being recited at `ms`. In the short silence between two ayahs (which belongs to neither
 * timing) it stays on the ayah that just ended; before the first ayah it is the first. It used to fall back to
 * the last ayah of the surah there, so the highlight and the reader's scroll jumped to the end and back.
 */
export function ayahIndexAt(timings: readonly AyahTiming[], ms: number): number {
  let started = 0;
  for (let i = 0; i < timings.length; i++) {
    if (ms < timings[i].timestamp_from) break;
    if (ms < timings[i].timestamp_to) return i;
    started = i;
  }
  return started;
}

/**
 * Following works with timed recordings (quran.com, ayah and word; the Warsh ones of mp3quran, ayah) and one-file-per-ayah
 * recordings (ayah). The rest of mp3quran's full-surah files can play but cannot follow.
 */
export const followsAyah = (r: { engine: string; read?: number }) => r.engine === "segments" || r.engine === "ayah" || r.read != null;
