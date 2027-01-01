/**
 * Who opens the page. A crawler that draws pages (Ahrefs' did, a million requests in a day) keeps nothing between two of them: the offline
 * copy (some 390 files) and the other pages' code would be fetched again for every page it opens, and never used.
 */
const AGENT = typeof navigator === "undefined" ? "" : navigator.userAgent.replace(/cubot/gi, ""); // Cubot makes phones
export const isCrawler = /HeadlessChrome|bot\b|crawl|spider|slurp|lighthouse/i.test(AGENT);

const SIGNS = ["pointerdown", "keydown", "touchstart", "wheel"] as const;

/** Calls back at the first sign of a person: a touch, a key, the wheel. Returns what stops waiting. */
export function whenUsed(run: () => void) {
  const stop = () => SIGNS.forEach((s) => window.removeEventListener(s, go));
  const go = () => {
    stop();
    run();
  };
  SIGNS.forEach((s) => window.addEventListener(s, go, { passive: true }));
  return stop;
}
