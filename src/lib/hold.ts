import { useRef } from "react";
import { haptic } from "@/lib/haptics";

const HOLD = 450;

/** When something was last held: the tap that ends it is not a tap on the page. */
export const held = { at: 0 };

/** Lifting the finger that held an ayah would tap whatever the sheet has just put under it: a bookmark, the audio… */
function ignoreRelease() {
  const on = { capture: true, passive: false };
  const done = (e: TouchEvent) => {
    if (e.cancelable) e.preventDefault(); // no click follows
    removeEventListener("touchend", done, on);
    removeEventListener("touchcancel", done, on);
  };
  addEventListener("touchend", done, on);
  addEventListener("touchcancel", done, on);
}

/**
 * Hold an ayah for its actions, wherever it is read. `find` gives what to do for the element under the finger (null:
 * nothing to hold there). With a mouse, `rightClick` does the same at once.
 */
export function useHold(find: (target: HTMLElement) => (() => void) | null, rightClick = false) {
  const hold = useRef<{ timer: ReturnType<typeof setTimeout>; x: number; y: number } | null>(null);
  const cancel = () => {
    clearTimeout(hold.current?.timer);
    hold.current = null;
  };
  return {
    onPointerDown: (e: React.PointerEvent) => {
      cancel();
      if (e.pointerType === "mouse") return;
      const open = find(e.target as HTMLElement);
      if (!open) return;
      hold.current = {
        x: e.clientX,
        y: e.clientY,
        timer: setTimeout(() => {
          hold.current = null;
          held.at = Date.now();
          ignoreRelease();
          haptic("medium");
          open();
        }, HOLD),
      };
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (hold.current && Math.hypot(e.clientX - hold.current.x, e.clientY - hold.current.y) > 10) cancel();
    },
    onPointerUp: cancel,
    onPointerCancel: cancel,
    onContextMenu: (e: React.MouseEvent) => {
      const mouse = (e.nativeEvent as unknown as PointerEvent).pointerType === "mouse";
      if (mouse && !rightClick) return;
      const open = find(e.target as HTMLElement);
      if (!open) return;
      e.preventDefault();
      if (mouse) open();
    },
  };
}
