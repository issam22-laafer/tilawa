#!/usr/bin/env -S node --experimental-strip-types
/**
 * WCAG contrast check for the colour tokens in src/styles/index.css (both themes).
 * Text pairs must reach 4.5:1, controls / icons / input borders 3:1. Exits 1 on any failure.
 *
 *   npm run check:contrast
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const css = readFileSync(fileURLToPath(new URL("../src/styles/index.css", import.meta.url)), "utf8");

function block(selector: string): Record<string, string> {
  const m = css.match(new RegExp(`^${selector.replace(".", "\\.")} \\{([\\s\\S]*?)^\\}`, "m"));
  if (!m) throw new Error(`No ${selector} block`);
  const out: Record<string, string> = {};
  for (const [, k, v] of m[1].matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})/g)) out[k] = v;
  return out;
}
const lum = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

/** [foreground, background, minimum, what] */
type Pair = [string, string, number, string];
const TEXT = 4.5;
const UI = 3;
const PAIRS: Pair[] = [
  ["ink", "bg", TEXT, "body text"],
  ["muted", "bg", TEXT, "secondary text, inactive nav, labels"],
  ["faint", "bg", TEXT, "meta text"],
  ["accent", "bg", TEXT, "accent text, links in prose, next prayer"],
  ["error", "bg", TEXT, "error text"],
  ["warn", "bg", TEXT, "warning text"],
  ["ink", "surface", TEXT, "text on sheets / sticky bars"],
  ["muted", "surface", TEXT, "secondary text on sheets"],
  ["faint", "surface", TEXT, "meta text on sheets"],
  ["accent", "surface", TEXT, "accent text on sheets"],
  ["on-tint", "accent-tint", TEXT, "selected option / current row"],
  ["tint-accent", "accent-tint", TEXT, "next prayer cell, playing word, bars on the tint"],
  ["tint-muted", "accent-tint", TEXT, "label inside a selected row"],
  ["ink", "highlight", TEXT, "deep-linked ayah, search match"],
  ["on-accent", "accent", TEXT, "primary button text"],
  ["bg", "ink", TEXT, "toast text (inverted)"],
  ["toast-accent", "ink", TEXT, "toast action (inverted)"],
  ["line", "bg", UI, "input borders, control outlines"],
  ["line", "surface", UI, "control outlines on sheets"],
  ["muted", "bg", UI, "icons"],
  ["accent", "bg", UI, "switch on, slider fill, focus ring"],
  ["on-accent", "accent", UI, "switch knob on"],
];

let failed = 0;
for (const [name, sel] of [
  ["light", ":root"],
  ["dark", ".dark"],
] as const) {
  const t = block(sel);
  console.log(`\n${name}`);
  for (const [fg, bg, min, what] of PAIRS) {
    if (!t[fg] || !t[bg]) {
      console.log(`  ?    ${fg} on ${bg}: token missing`);
      failed++;
      continue;
    }
    const r = ratio(t[fg], t[bg]);
    const ok = r >= min;
    if (!ok) failed++;
    console.log(`  ${ok ? "ok  " : "FAIL"} ${r.toFixed(2).padStart(5)} ≥ ${min}  ${fg} on ${bg} — ${what}`);
  }
}
if (failed) {
  console.error(`\n${failed} pair(s) below the target.`);
  process.exit(1);
}
console.log("\nAll pairs pass.");
