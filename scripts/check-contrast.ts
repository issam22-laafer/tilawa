#!/usr/bin/env -S node --experimental-strip-types
/**
 * WCAG contrast check for the colour tokens in src/styles/index.css (both themes).
 * Text pairs must reach 4.5:1, controls / icons / bars 3:1. Exits 1 on any failure.
 * Follows var() aliases, so --accent, --ornament, --primary… are checked through what they point to.
 *
 *   npm run check:contrast
 */
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const css = readFileSync(fileURLToPath(new URL("../src/styles/index.css", import.meta.url)), "utf8")
  .replace(/\r\n/g, "\n")
  .replace(/\/\*[\s\S]*?\*\//g, "");

/** Declarations of every top-level rule whose selector list contains `selector`, in source order. */
function declarations(selector: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [, sel, body] of css.matchAll(/(^|\n)([^{}@\n][^{}]*?)\{([^{}]*)\}/g).map((m) => [m[0], m[2], m[3]] as const)) {
    // The selector is what follows the previous statement (e.g. an @custom-variant line).
    if (!sel.split(";").pop()!.split(",").some((s) => s.trim() === selector)) continue;
    for (const [, k, v] of body.matchAll(/--([\w-]+):\s*([^;]+);/g)) out[k] = v.trim();
  }
  return out;
}
const light = declarations(":root");
const dark = { ...light, ...declarations(".dark") };

function resolve(t: Record<string, string>, name: string, depth = 0): string | null {
  const v = t[name];
  if (!v || depth > 8) return null;
  const alias = v.match(/^var\(--([\w-]+)\)$/);
  if (alias) return resolve(t, alias[1], depth + 1);
  return /^#[0-9a-fA-F]{6}$/.test(v) ? v : null;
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
const SECTIONS = ["quran", "hadith", "prayer", "adhkar", "library"];
const PAIRS: Pair[] = [
  ["ink", "bg", TEXT, "body text"],
  ["muted", "bg", TEXT, "secondary text, labels"],
  ["ink", "surface", TEXT, "text on cards and sheets"],
  ["muted", "surface", TEXT, "secondary text on cards and sheets"],
  ["ink", "surface-2", TEXT, "selected ayah, deep-link highlight"],
  ["muted", "surface-2", TEXT, "secondary text on a selected row"],
  ["ink", "recite-wash", TEXT, "playing ayah text"],
  ["recite-text", "recite-wash", TEXT, "recited words on the playing ayah"],
  ["ornament", "bg", TEXT, "ayah-number ornaments"],
  ["ornament", "recite-wash", TEXT, "ornament inside the playing ayah"],
  ["isnad", "bg", TEXT, "chain of narrators"],
  ["on-primary", "primary", TEXT, "primary button text"],
  ["success", "bg", TEXT, "success text"],
  ["warn", "bg", TEXT, "warning text"],
  ["error", "bg", TEXT, "error text"],
  ["warn", "warn-tint", TEXT, "weak-grade badge"],
  ["error", "error-tint", TEXT, "fabricated-grade badge, danger"],
  ["bg", "ink", TEXT, "toast text (inverted)"],
  ["on-primary", "ink", TEXT, "text on the neutral tile (light theme)"],
  ["toast-accent", "ink", TEXT, "toast action (inverted)"],
  ...SECTIONS.flatMap((s): Pair[] => [
    [s, "bg", TEXT, `${s}: text, links, active labels`],
    [s, "surface", TEXT, `${s}: text on cards`],
    [`on-${s}-tint`, `${s}-tint`, TEXT, `${s}: selected chip, current row, badge`],
    ["ink", `${s}-tint`, TEXT, `${s}: body text on the tint`],
    ["on-primary", s, TEXT, `${s}: text on the glazed tile (light theme)`],
  ]),
  ["line", "bg", UI, "input borders, control outlines"],
  ["line", "surface", UI, "control outlines on sheets"],
  ["muted", "bg", UI, "icons"],
  ["recite", "bg", UI, "playing-ayah bar"],
  ["recite", "surface", UI, "mini-player progress"],
  ["primary", "bg", UI, "switch on, slider fill, focus ring"],
];

let failed = 0;
for (const [name, t] of [
  ["light", light],
  ["dark", dark],
] as const) {
  console.log(`\n${name}`);
  for (const [fg, bg, min, what] of PAIRS) {
    const a = resolve(t, fg);
    const b = resolve(t, bg);
    if (!a || !b) {
      console.log(`  ?    ${fg} on ${bg}: token missing or not a #rrggbb value`);
      failed++;
      continue;
    }
    const r = ratio(a, b);
    const ok = r >= min;
    if (!ok) failed++;
    console.log(`  ${ok ? "ok  " : "FAIL"} ${r.toFixed(2).padStart(5)} ≥ ${min}  ${fg} on ${bg} — ${what}`);
  }
}
// Colours live only in the tokens file: any #rgb / #rrggbb in other source files is a failure.
const SRC = fileURLToPath(new URL("../src", import.meta.url));
for (const file of readdirSync(SRC, { recursive: true, encoding: "utf8" })) {
  if (!/\.(tsx?|css)$/.test(file) || file.replace(/\\/g, "/") === "styles/index.css") continue;
  for (const [i, line] of readFileSync(`${SRC}/${file}`, "utf8").split("\n").entries()) {
    // A colour stands alone; anchors such as "/prayer-times#calc" are glued to a word or path.
    if (/(?<![\w/-])#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?\b/.test(line)) {
      console.log(`  FAIL raw colour in src/${file}:${i + 1}`);
      failed++;
    }
  }
}

if (failed) {
  console.error(`\n${failed} check(s) failed.`);
  process.exit(1);
}
console.log("\nAll pairs pass.");
