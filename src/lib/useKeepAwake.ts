import { useEffect } from "react";

/** The screen stays on while nobody touches it: reciting from memory, or reading a page of the mushaf. */
export function useKeepAwake(on: boolean) {
  useEffect(() => {
    if (!on || !("wakeLock" in navigator)) return;
    let lock: { release: () => Promise<void> } | undefined;
    let over = false;
    const ask = () => {
      if (document.visibilityState === "visible")
        navigator.wakeLock
          .request("screen")
          .then((l) => (over ? void l.release() : (lock = l)))
          .catch(() => {});
    };
    ask();
    // The system takes it back whenever the page is hidden.
    document.addEventListener("visibilitychange", ask);
    return () => {
      over = true;
      document.removeEventListener("visibilitychange", ask);
      void lock?.release().catch(() => {});
    };
  }, [on]);
}
