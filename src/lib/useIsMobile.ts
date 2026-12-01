import { useSyncExternalStore } from "react";

/**
 * Phone layout: narrower than 768px, or a touch device in landscape that is still phone-sized
 * (short and narrow). Updates on resize and rotation. Never sniffs the user agent.
 */
const QUERY = "(max-width: 767px), (pointer: coarse) and (max-height: 500px) and (max-width: 950px)";
const mq = typeof window !== "undefined" ? matchMedia(QUERY) : null;

function subscribe(cb: () => void) {
  mq?.addEventListener("change", cb);
  return () => mq?.removeEventListener("change", cb);
}
export const isMobileNow = () => !!mq?.matches;
export function useIsMobile() {
  return useSyncExternalStore(subscribe, isMobileNow, () => false);
}
