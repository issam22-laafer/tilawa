#!/usr/bin/env -S node --experimental-strip-types
/**
 * Builds src/styles/warsh-dot.css: a small font of our own with the signs of Warsh that the Complex's font of version 10
 * puts elsewhere than the printed mushaf of Madinah does. In print an eased or changed hamza is a dot with its vowel over
 * it; version 10 has the dot at the top of an alef over the vowel, as for an alef that joins, and after a waw or a ya it
 * drops the dot on the line. 96 words have such a sign, and 23:44 and 2:71 one that version 10 has no form for.
 * The Complex's font of 2026 has them as printed, but writes the whole text otherwise, and its licence allows no change to
 * it. So the letters stay those of version 10 (lib/warsh-place.ts, warshDrawn), and these few strokes are drawn here, as
 * large as version 10 has its other signs. They are part of the styles: never missing offline.
 * The app also has the font as a file, for the widgets.
 *
 *   node --experimental-strip-types scripts/build-warsh-dot.ts
 */
import { existsSync, writeFileSync } from "node:fs";

const UNITS = 1000;
/** Those of the font it stands in, so a line keeps its height. */
const ASCENT = 1160;
const DESCENT = 574;

type Point = { x: number; y: number; on: boolean };
/** A circle in eight curves: on the circle every 45 degrees, and between them where the tangents meet. */
const dot = (x: number, y: number, r = 75): Point[] =>
  Array.from({ length: 16 }, (_, i) => {
    const angle = (-i * Math.PI) / 8;
    const d = i % 2 ? r / Math.cos(Math.PI / 8) : r;
    return { x: Math.round(x + d * Math.cos(angle)), y: Math.round(y + d * Math.sin(angle)), on: i % 2 === 0 };
  });
/** The ring of a sukun: the line round the hole goes the other way. */
const ring = (x: number, y: number): Point[][] => [dot(x, y, 78), dot(x, y, 46).reverse()];
const shape = (...points: [x: number, y: number, on?: boolean][]): Point[] => points.map(([x, y, on = true]) => ({ x, y, on }));
/** The slanted stroke of a fatha or a kasra, from its lower left corner. */
const stroke = (x: number, y: number) => shape([x - 1, y - 2], [x + 22, y + 55], [x + 216, y + 129], [x + 197, y + 76]);

/**
 * Each stands after its letter (to its left), and goes back over it as far as it needs to: 0 is where the letter ends.
 * `advance` is the room it takes there.
 */
const SIGNS: Record<number, { advance: number; contours: Point[][] }> = {
  // The dot after the alef of 23:44.
  0x2022: { advance: 120, contours: [dot(79, 360, 76)] },
  // Over an alef with its dot: a fatha, and the small alef.
  0x2380: { advance: 30, contours: [stroke(0, 839)] },
  0x2384: { advance: 30, contours: [shape([-28, 628], [22, 585, false], [24, 500], [24, 440, false], [-14, 374], [-24, 377], [-8, 440, false], [-14, 500], [-20, 555, false], [-54, 592])] },
  // Under an alef with its dot: a kasra.
  0x2381: { advance: 0, contours: [stroke(29, -262)] },
  // Over a waw, and from the end of "li'alla" over its ya: a dot and its fatha.
  0x2382: { advance: 0, contours: [dot(125, 273), stroke(-10, 391)] },
  0x2383: { advance: 0, contours: [dot(744, 273), stroke(609, 391)] },
  // Before an alef: the line where a hamza was dropped, and the dot of a changed hamza with its fatha.
  0x2385: { advance: 135, contours: [shape([-1, 37], [1, 93], [192, 93], [190, 37])] },
  0x2386: { advance: 205, contours: [dot(105, 147), stroke(-3, 284)] },
  // After the ra of 2:71: a small alef, a hamza over it and a sukun over that.
  0x2387: {
    advance: 186,
    contours: [
      shape([104, 206], [134, 258], [194, 190, false], [196, 100], [194, 22, false], [148, -22], [160, 40, false], [156, 90], [150, 156, false]),
      shape([30, 296], [40, 336], [92, 350], [50, 372, false], [50, 412], [58, 482, false], [130, 482], [190, 480, false], [186, 412], [148, 418], [146, 444, false], [122, 442], [92, 438, false], [94, 408], [100, 370, false], [160, 372], [222, 380], [216, 338], [120, 330, false]),
      ...ring(114, 624),
    ],
  },
};

const u16 = (...n: number[]) => Buffer.concat(n.map((x) => (Buffer.from([(x >> 8) & 255, x & 255]))));
const u32 = (...n: number[]) => Buffer.concat(n.map((x) => u16(x >>> 16, x & 0xffff)));
const even = (b: Buffer) => Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4)]);

const codes = Object.keys(SIGNS).map(Number).sort((a, b) => a - b);
const boxOf = (points: Point[]) => [Math.min(...points.map((p) => p.x)), Math.min(...points.map((p) => p.y)), Math.max(...points.map((p) => p.x)), Math.max(...points.map((p) => p.y))];
const drawn = codes.map((code) => {
  const { advance, contours } = SIGNS[code];
  const points = contours.flat();
  const box = boxOf(points);
  const deltas = (of: "x" | "y") => u16(...points.map((p, i) => p[of] - (i ? points[i - 1][of] : 0)));
  const ends = contours.map((_, i) => contours.slice(0, i + 1).flat().length - 1);
  return { advance, box, points: points.length, contours: contours.length, data: even(Buffer.concat([u16(contours.length, ...box, ...ends, 0), Buffer.from(points.map((p) => (p.on ? 1 : 0))), deltas("x"), deltas("y")])) };
});
const box = [0, 1, 2, 3].map((i) => (i < 2 ? Math.min : Math.max)(...drawn.map((g) => g.box[i])));
const widest = Math.max(...drawn.map((g) => g.advance));
const starts = drawn.reduce((l, g) => [...l, l[l.length - 1] + g.data.length], [0]);

// One segment for each run of codes.
const runs = codes.reduce<[number, number, number][]>((l, code, i) => {
  const last = l[l.length - 1];
  if (last && last[1] === code - 1) last[1] = code;
  else l.push([code, code, i + 1]);
  return l;
}, []);
const count = runs.length + 1;
const power = 2 ** Math.floor(Math.log2(count));
const cmap4 = u16(4, 16 + 8 * count, 0, count * 2, power * 2, Math.log2(power), (count - power) * 2, ...runs.map((r) => r[1]), 0xffff, 0, ...runs.map((r) => r[0]), 0xffff, ...runs.map(([from, , glyph]) => (glyph - from) & 0xffff), 1, ...Array(count).fill(0));
const utf16 = (s: string) => Buffer.from(s, "utf16le").swap16();
const names = [[1, "Rahiquna Signs"], [2, "Regular"], [3, "Rahiquna Signs 2"], [4, "Rahiquna Signs"], [5, "Version 2.0"], [6, "RahiqunaSigns"]] as const;
let at = 0;
const records = names.map(([id, s]) => {
  const length = s.length * 2;
  at += length;
  return u16(3, 1, 0x409, id, length, at - length);
});
const tables: Record<string, Buffer> = {
  "OS/2": Buffer.concat([u16(4, widest, 400, 5, 0, 650, 700, 0, 140, 650, 700, 0, 480, 50, 300, 0), Buffer.alloc(10), u32(0, 0, 0, 0), Buffer.from("RHQN"), u16(0x40, codes[0], codes[codes.length - 1], ASCENT, -DESCENT, 0, ASCENT, DESCENT), u32(0, 0), u16(0, 0, 0, 0, 0)]),
  cmap: Buffer.concat([u16(0, 1, 3, 1), u32(12), cmap4]),
  glyf: Buffer.concat(drawn.map((g) => g.data)),
  head: Buffer.concat([u32(0x10000, 0x20000, 0, 0x5f0f3cf5), u16(3, UNITS), Buffer.alloc(16), u16(...box, 0, 8, 2, 1, 0)]),
  hhea: Buffer.concat([u32(0x10000), u16(ASCENT, -DESCENT, 0, 500, box[0], 0, box[2], 1, 0, 0), Buffer.alloc(8), u16(0, drawn.length + 1)]),
  hmtx: u16(500, 0, ...drawn.flatMap((g) => [g.advance, g.box[0]])),
  loca: u32(0, ...starts),
  maxp: Buffer.concat([u32(0x10000), u16(drawn.length + 1, Math.max(...drawn.map((g) => g.points)), Math.max(...drawn.map((g) => g.contours)), 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0)]),
  name: Buffer.concat([u16(0, names.length, 6 + 12 * names.length), ...records, ...names.map(([, s]) => utf16(s))]),
  post: u32(0x30000, 0, 0, 0, 0, 0, 0, 0),
};
const sum = (b: Buffer) => {
  let s = 0;
  for (let i = 0; i < b.length; i += 4) s = (s + Buffer.concat([b.subarray(i, i + 4), Buffer.alloc(3)]).readUInt32BE(0)) >>> 0;
  return s;
};
const list = Object.entries(tables);
let offset = 12 + 16 * list.length;
const directory: Buffer[] = [];
const body: Buffer[] = [];
for (const [tag, b] of list) {
  directory.push(Buffer.from(tag.padEnd(4)), u32(sum(b), offset, b.length));
  const padded = Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4)]);
  body.push(padded);
  offset += padded.length;
}
const font = Buffer.concat([u32(0x10000), u16(list.length, 128, 3, 16 * list.length - 128), ...directory, ...body]);
const head = 12 + 16 * list.length + list.slice(0, list.findIndex(([t]) => t === "head")).reduce((s, [, b]) => s + b.length + ((4 - (b.length % 4)) % 4), 0);
font.writeUInt32BE((0xb1b0afba - sum(font)) >>> 0, head + 8);

const hex = (code: number) => code.toString(16).toUpperCase();
writeFileSync(
  new URL("../src/styles/warsh-dot.css", import.meta.url),
  `/* Generated by scripts/build-warsh-dot.ts: a few signs of Warsh as printed, a font of our own beside the Complex's. */
@font-face {
  font-family: "Warsh Dot";
  src: url(data:font/ttf;base64,${font.toString("base64")}) format("truetype");
  unicode-range: ${runs.map(([from, to]) => `U+${hex(from)}${to > from ? `-${hex(to)}` : ""}`).join(", ")};
}
`,
);
const widgets = new URL("../android/app/src/main/res/font/", import.meta.url);
if (existsSync(widgets)) writeFileSync(new URL("w_warsh_signs.ttf", widgets), font);
console.log(`✓ warsh-dot.css: a font of ${font.length} bytes`);
