import { lazy, useState, type ComponentProps, type ComponentType } from "react";
import { isCrawler } from "./visitor";

const waiting: (() => Promise<unknown>)[] = [];

/**
 * React.lazy for screens and panels that are fetched ahead of time. React holds back for 300 ms whatever comes out of
 * a Suspense boundary, even when its code is already here: a panel opened that much after the tap. Once loaded, this
 * draws the component at once, without the boundary.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyNow<C extends ComponentType<any>>(load: () => Promise<{ default: C }>) {
  let ready: C | undefined;
  let started: Promise<{ default: C }> | undefined;
  const start = () =>
    (started ??= load().then(
      (m) => ((ready = m.default), m),
      (e) => {
        started = undefined; // offline, or a new version: the next try asks again
        throw e;
      },
    ));
  const Lazy = lazy(start) as unknown as C;
  waiting.push(start);
  return function LazyNow(props: ComponentProps<C>) {
    // Chosen once: changing it while open would throw away the panel's state.
    const [Now] = useState<ComponentType<ComponentProps<C>>>(() => ready ?? Lazy);
    return <Now {...props} />;
  };
}

/** Fetches every screen and panel, one at a time while the page is idle, so none of them is waited for later. */
export function loadAhead() {
  if (isCrawler) return;
  const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200));
  const next = () => {
    const start = waiting.shift();
    if (start)
      void start()
        .catch(() => {})
        .then(() => idle(next));
  };
  idle(next);
}
