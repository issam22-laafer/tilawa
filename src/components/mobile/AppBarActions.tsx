import { useLayoutEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useChrome } from "@/components/layout/nav";
import { useIsMobile } from "@/lib/useIsMobile";

/**
 * A page's own actions, in the phone app bar (search and the language make room for them). Nothing on desktop,
 * where the page shows them beside its title.
 */
export function AppBarActions({ children }: { children: ReactNode }) {
  const mobile = useIsMobile();
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (!mobile) return setSlot(null);
    setSlot(document.getElementById("appbar-actions"));
    useChrome.setState((s) => ({ actions: s.actions + 1 }));
    return () => useChrome.setState((s) => ({ actions: s.actions - 1 }));
  }, [mobile]);
  return slot ? createPortal(children, slot) : null;
}
