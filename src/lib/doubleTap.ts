/** What has a tap of its own: two quick ones there are meant for it. */
const CONTROLS = "a,button,input,textarea,select,label,summary,[role=button],[role=switch],[role=slider],[role=option],[role=tab],[role^=menuitem],[contenteditable=true]";
const OPEN = "[role=dialog],[role=alertdialog],[role=menu],[role=listbox]";

/** Runs on two quick taps or clicks at one spot of the page, or Esc when nothing is open for it to close. Returns what ends it. */
export function onDoubleTap(run: () => void): () => void {
  type Spot = { t: number; x: number; y: number };
  let down: Spot | undefined;
  let last: Spot | undefined;
  const near = (a: Spot, b: Spot, px: number) => Math.hypot(a.x - b.x, a.y - b.y) <= px;
  const forget = () => (down = last = undefined);
  const onDown = (e: PointerEvent) => {
    // A second finger (a pinch) or another button of the mouse is no tap.
    if (!e.isPrimary || e.button !== 0) return void forget();
    down = { t: e.timeStamp, x: e.clientX, y: e.clientY };
  };
  const onUp = (e: PointerEvent) => {
    const at = { t: e.timeStamp, x: e.clientX, y: e.clientY };
    const tap = down && at.t - down.t <= 300 && near(at, down, 12) && !(e.target instanceof Element && e.target.closest(CONTROLS));
    if (!tap) return void forget();
    if (last && at.t - last.t <= 400 && near(at, last, 40)) {
      forget();
      run();
    } else last = at;
  };
  const onKey = (e: KeyboardEvent) => {
    const typing = e.target instanceof Element && e.target.closest("input,textarea,select,[contenteditable=true]");
    if (e.key === "Escape" && !typing && !document.querySelector(OPEN)) run();
  };
  addEventListener("pointerdown", onDown, true);
  addEventListener("pointerup", onUp, true);
  addEventListener("pointercancel", forget, true);
  addEventListener("keydown", onKey, true);
  return () => {
    removeEventListener("pointerdown", onDown, true);
    removeEventListener("pointerup", onUp, true);
    removeEventListener("pointercancel", forget, true);
    removeEventListener("keydown", onKey, true);
  };
}
