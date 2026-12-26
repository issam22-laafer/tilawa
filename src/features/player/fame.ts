import { normalizeArabic } from "@/lib/arabic-normalize";
import { CURATED } from "./reciters";

/** A reciter by first and last name, whatever the spacing of "عبد" or the names between. */
const nameKey = (name: string) => {
  const parts = normalizeArabic(name).replace(/^شيخ /, "").replace(/(^| )عبد /g, "$1عبد").split(" ");
  return `${parts[0]}|${parts[parts.length - 1]}`;
};
const FAME = [...new Set(CURATED.map((r) => nameKey(r.name_ar)))];

/** Place of a reciter among the well-known ones (the curated list's order); the others come after, in their own order. */
export const fameRank = (name_ar: string) => {
  const i = FAME.indexOf(nameKey(name_ar));
  return i < 0 ? FAME.length : i;
};
