import { createLucideIcon } from "lucide-react";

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
