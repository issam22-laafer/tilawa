/** The Warsh ayah in which a Hafs ayah begins (in its own file: scripts/check-warsh.ts runs it under plain Node). */
export const warshAt = <T extends { to: number }>(surah: T[], hafsAyah: number) => surah.find((v) => v.to >= hafsAyah) ?? surah[surah.length - 1];
