/** The Warsh ayah in which a Hafs ayah begins (in its own file: scripts/check-warsh.ts runs it under plain Node). */
export const warshAt = <T extends { to: number }>(surah: T[], hafsAyah: number) => surah.find((v) => v.to >= hafsAyah) ?? surah[surah.length - 1];

/**
 * What to explain for a Hafs ayah while reading Warsh: the Warsh ayah it is in, whole (`from`–`to`, in Hafs numbers), and
 * every Warsh ayah those numbers fall in (one ayah of Hafs can be two of Warsh, or the other way round).
 */
export function warshGroup<T extends { from: number; to: number }>(surah: T[], hafsAyah: number) {
  const { from, to } = warshAt(surah, hafsAyah);
  return { from, to, list: surah.filter((v) => v.from <= to && v.to >= from) };
}
