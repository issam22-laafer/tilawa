#!/usr/bin/env -S node --experimental-strip-types
/**
 * WCAG contrast check for the colour tokens in src/styles/index.css (light, dark, sepia).
 * Text pairs must reach 4.5:1, controls / icons / bars / decoration 3:1. Exits 1 on any failure.
 * Follows var() aliases, so --success, --toast-accent… are checked through what they point to.
 *
 *   npm run check:contrast
 */
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const css = readFileSync(fileURLToPath(new URL("../src/styles/index.css", import.meta.url)), "utf8")
  .replace(/\r\n/g, "\n")
  .replace(/\/\*[\s\S]*?\*\//g, "")
  // Media-query overrides (prefers-contrast, breakpoints) are not the base themes.
  .replace(/@media[^{;]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "");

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
const sepia = { ...light, ...declarations('[data-theme="sepia"]') };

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
const SURFACES = ["bg", "surface", "surface-2"];
const HUES = ["green", "honey", "teal", "plum", "lapis", "terra"];
const PAIRS: Pair[] = [
  ...SURFACES.flatMap((s): Pair[] => [
    ["text", s, TEXT, `body text on ${s}`],
    ["text-2", s, TEXT, `secondary text on ${s}`],
    ["text-3", s, TEXT, `captions on ${s}`],
  ]),
  // Inputs sit on the page or on cards and sheets, never on the --surface-2 track.
  ["border-input", "bg", UI, "input outlines"],
  ["border-input", "surface", UI, "input outlines on cards and sheets"],
  ["text", "surface-3", TEXT, "text on pressed rows"],
  ["text", "mark", TEXT, "search match"],
  ["text", "honey-tint", TEXT, "deep-linked ayah (honey highlight)"],
  ["honey", "bg", TEXT, "ayah-of-the-day label, hasan grade"],
  ["honey", "surface", TEXT, "hasan grade on cards"],
  ["text", "warning-tint", TEXT, "warning note text"],
  ["honey", "honey-tint", UI, "note icon"],
  ["warning", "warning-tint", UI, "warning note icon"],
  ["musk", "musk-tint", TEXT, "hadith of the day label, isnad and source"],
  ["text", "musk-tint", TEXT, "hadith of the day text"],
  ["green", "musk-tint", TEXT, "links and badges inside the hadith of the day"],
  ["gold", "bg", UI, "ornaments (decoration only)"],
  ["success", "bg", TEXT, "success text"],
  ["warning", "bg", TEXT, "warning text"],
  ["danger", "bg", TEXT, "error text"],
  ["danger", "surface", TEXT, "error text in fields"],
  ["warning", "warning-tint", TEXT, "weak-grade badge"],
  ["danger", "danger-tint", TEXT, "danger badge"],
  ["on-accent", "danger", TEXT, "icon on a danger tile (Settings › delete data)"],
  ["text", "surface-2", TEXT, "icon on a quiet app-page tile (neutral)"],
  ["bg", "text", TEXT, "toast text (inverted)"],
  ["toast-accent", "text", TEXT, "toast action (inverted)"],
  ...HUES.flatMap((h): Pair[] => [
    ...SURFACES.map((s): Pair => [h, s, TEXT, `${h}: text, links, active labels on ${s}`]),
    [h, `${h}-tint`, TEXT, `${h}: selected chip, tonal button, badge`],
    ["text", `${h}-tint`, TEXT, `${h}: body text on the tint`],
    ["text-2", `${h}-tint`, TEXT, `${h}: secondary text on a tinted panel`],
    ["on-accent", h, TEXT, `${h}: filled button label`],
  ]),
];

let failed = 0;
for (const [name, t] of [
  ["light", light],
  ["dark", dark],
  ["sepia", sepia],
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
    if (/(?<![\w/-])#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?\b/.test(line) || /rgba?\(/.test(line)) {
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
