import { createLucideIcon } from "lucide-react";

/** A dome with its crescent, for the sunnah prayers. */
export const Mosque = createLucideIcon("Mosque", [
  ["path", { d: "M12 2v3", key: "finial" }],
  ["path", { d: "M5 13c0-4 4.5-5 7-8 2.5 3 7 4 7 8Z", key: "dome" }],
  ["path", { d: "M4 21v-8h16v8Z", key: "hall" }],
  ["path", { d: "M10 21v-3a2 2 0 0 1 4 0v3", key: "door" }],
]);

/** The Kaaba with its band, for Hajj and Umrah. */
export const Kaaba = createLucideIcon("Kaaba", [
  ["path", { d: "M12 3 4 6.5v11L12 21l8-3.5v-11Z", key: "cube" }],
  ["path", { d: "M4 6.5 12 10l8-3.5", key: "top" }],
  ["path", { d: "M12 10v11", key: "edge" }],
  ["path", { d: "m4 10.5 8 3.5 8-3.5", key: "band" }],
]);

/**
 * Rahiquna's own concept icon that Lucide lacks (kit: assets/Icons/tasbih.svg): a string of prayer beads.
 * The kit's other concept icons are Lucide's own (mushaf = BookOpen, listen = Headphones, prayer-time = Clock,
 * qibla = Compass, adhan = Bell, bookmark = Bookmark, hadith = ScrollText).
 */
export const Tasbih = createLucideIcon("Tasbih", [
  ["circle", { cx: "12", cy: "4.5", r: "1.6", key: "b1" }],
  ["circle", { cx: "17.3", cy: "6.7", r: "1.6", key: "b2" }],
  ["circle", { cx: "19.5", cy: "12", r: "1.6", key: "b3" }],
  ["circle", { cx: "17.3", cy: "17.3", r: "1.6", key: "b4" }],
  ["circle", { cx: "6.7", cy: "6.7", r: "1.6", key: "b5" }],
  ["circle", { cx: "4.5", cy: "12", r: "1.6", key: "b6" }],
  ["circle", { cx: "6.7", cy: "17.3", r: "1.6", key: "b7" }],
  ["path", { d: "M12 18v4", key: "tassel" }],
  ["circle", { cx: "12", cy: "18.5", r: "1.2", key: "knot" }],
]);
