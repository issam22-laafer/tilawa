/**
 * The Radix dropdown menu, with one change: on touch it opens on a tap, not on the finger going down.
 *
 * Radix opens its trigger on pointerdown. On a phone that fires the moment a swipe starts, so scrolling a filter
 * row sideways (Listen, Library) or a list up and down over a "⋯" button opened menus by accident. On touch and pen
 * the trigger now waits for the click, which the browser only sends for a tap, never after a scroll. Mouse and
 * keyboard behave exactly as before.
 *
 * Use it like the Radix module: `import * as Menu from "@/components/ui/dropdown"`.
 */
import * as Radix from "@radix-ui/react-dropdown-menu";
import { createContext, forwardRef, useContext, useRef, useState } from "react";

export * from "@radix-ui/react-dropdown-menu";

const TapContext = createContext<{ toggle: () => void } | null>(null);

export function Root({ open: openProp, defaultOpen, onOpenChange, ...props }: Radix.DropdownMenuProps) {
  const [inner, setInner] = useState(defaultOpen ?? false);
  const open = openProp ?? inner;
  const openRef = useRef(open);
  openRef.current = open;
  const setOpen = (o: boolean) => {
    if (openProp === undefined) setInner(o);
    onOpenChange?.(o);
  };
  return (
    <TapContext.Provider value={{ toggle: () => setOpen(!openRef.current) }}>
      <Radix.Root {...props} open={open} onOpenChange={setOpen} />
    </TapContext.Provider>
  );
}

export const Trigger = forwardRef<HTMLButtonElement, Radix.DropdownMenuTriggerProps>(function Trigger({ onPointerDown, onClick, ...props }, ref) {
  const tap = useContext(TapContext);
  const touch = useRef(false);
  return (
    <Radix.Trigger
      ref={ref}
      {...props}
      onPointerDown={(e) => {
        onPointerDown?.(e);
        touch.current = e.pointerType !== "mouse";
        // Default prevented: Radix skips its open-on-pointerdown (and the swipe still scrolls).
        if (touch.current && tap) e.preventDefault();
      }}
      onClick={(e) => {
        onClick?.(e);
        if (touch.current && tap) tap.toggle();
        touch.current = false;
      }}
    />
  );
});
