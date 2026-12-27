import { useQuery } from "@tanstack/react-query";
import { getJson } from "./api/http";
import type { Riwaya } from "@/features/settings/store";

/**
 * Which part of a hizb begins with an ayah, as a printed mushaf says in its margin: public/data/quarters.json
 * (scripts/build-quarters.ts). The sajdahs and the saktahs are signs of the text itself (signs.ts).
 */
export type Quarters = Record<Riwaya, Record<string, number>>;

let kept: Promise<Quarters> | undefined;
export const loadQuarters = () =>
  (kept ??= getJson<Quarters>("/data/quarters.json").catch((e: unknown) => {
    kept = undefined; // allow retry after a failure
    throw e;
  }));

/** A part of a hizb, in eighths from its beginning; -1 for an eighth of which the text doesn't say which one it is. */
export interface Part {
  hizb: number;
  part: number;
}
export const partOf = (eighth: number | undefined, hizb: number): Part | undefined => (eighth == null ? undefined : eighth < 0 ? { hizb, part: -1 } : { hizb: Math.floor(eighth / 8) + 1, part: eighth % 8 });
/** A juz is two hizbs: it begins with the first of them. */
export const juzStart = (p: Part) => (p.part === 0 && p.hizb % 2 === 1 ? (p.hizb + 1) / 2 : null);

/** The part that begins with an ayah (its own number in the riwayah shown). */
export function useQuarter(riwaya: Riwaya, key: string, hizb: number) {
  const { data } = useQuery({ queryKey: ["quarters"], queryFn: loadQuarters, staleTime: Infinity, networkMode: "always" });
  return partOf(data?.[riwaya][key], hizb);
}
