import { useRef } from "react";

/** The same array as last time while its items are the same: a list built at every render no longer redraws what gets it. */
export function useStable<T>(list: T[]): T[] {
  const last = useRef(list);
  if (last.current !== list && (last.current.length !== list.length || list.some((x, i) => x !== last.current[i]))) last.current = list;
  return last.current;
}
