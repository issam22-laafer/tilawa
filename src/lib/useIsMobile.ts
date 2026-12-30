import { useSyncExternalStore } from "react";

/**
 * Phone layout: narrower than 768px, or a touch device in landscape that is still phone-sized
 * (short and narrow). Updates on resize and rotation. Never sniffs the user agent.
 */
const QUERY = "(max-width: 767px), (pointer: coarse) and (max-height: 500px) and (max-width: 950px)";
const mq = typeof window !== "undefined" ? matchMedia(QUERY) : null;
const touch = typeof window !== "undefined" ? matchMedia("(pointer: coarse)") : null;

/** The mushaf is open: it takes the whole screen of a tablet too, as it does on a phone (Layout.tsx). */
let book = false;
const listeners = new Set<() => void>();
export function setBookOpen(open: boolean) {
  if (open === book) return;
  book = open;
  listeners.forEach((cb) => cb());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  mq?.addEventListener("change", cb);
  touch?.addEventListener("change", cb);
  return () => {
    listeners.delete(cb);
    mq?.removeEventListener("change", cb);
    touch?.removeEventListener("change", cb);
  };
}
export const isMobileNow = () => !!mq?.matches || (book && !!touch?.matches);
export function useIsMobile() {
  return useSyncExternalStore(subscribe, isMobileNow, () => false);
}
