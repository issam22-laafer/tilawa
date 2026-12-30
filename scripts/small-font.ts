/**
 * Writes a small TrueType font of our own: used by build-warsh-dot.ts and build-pause-signs.ts, which say what it is for.
 */
export type Point = { x: number; y: number; on: boolean };
export type Glyphs = Record<number, { advance: number; contours: Point[][] }>;

const u16 = (...n: number[]) => Buffer.concat(n.map((x) => (Buffer.from([(x >> 8) & 255, x & 255]))));
const u32 = (...n: number[]) => Buffer.concat(n.map((x) => u16(x >>> 16, x & 0xffff)));
const even = (b: Buffer) => Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4)]);

const boxOf = (points: Point[]) => (points.length ? [Math.min(...points.map((p) => p.x)), Math.min(...points.map((p) => p.y)), Math.max(...points.map((p) => p.x)), Math.max(...points.map((p) => p.y))] : [0, 0, 0, 0]);

/**
 * `units` to the em, `ascent` and `descent` of a line. `letters`: signs that Unicode counts as marks stand here on their
 * own, each with its room; the tables GDEF and GPOS say so, or a text engine gives a mark no width and moves it.
 */
export function smallFont({ name, version, units, ascent, descent, glyphs, credit, letters = false }: { name: string; version: string; units: number; ascent: number; descent: number; glyphs: Glyphs; credit?: string; letters?: boolean }) {
  const codes = Object.keys(glyphs).map(Number).sort((a, b) => a - b);
  const drawn = codes.map((code) => {
    const { advance, contours } = glyphs[code];
    const points = contours.flat();
    const box = boxOf(points);
    const deltas = (of: "x" | "y") => u16(...points.map((p, i) => p[of] - (i ? points[i - 1][of] : 0)));
    const ends = contours.map((_, i) => contours.slice(0, i + 1).flat().length - 1);
    return { advance, box, points: points.length, contours: contours.length, data: !points.length ? Buffer.alloc(0) : even(Buffer.concat([u16(contours.length, ...box, ...ends, 0), Buffer.from(points.map((p) => (p.on ? 1 : 0))), deltas("x"), deltas("y")])) };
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
  const plain = name.replaceAll(" ", "");
  const names: [number, string][] = [...(credit ? ([[0, credit]] as [number, string][]) : []), [1, name], [2, "Regular"], [3, `${name} ${parseFloat(version)}`], [4, name], [5, `Version ${version}`], [6, plain], ...(credit ? ([[13, "This Font Software is licensed under the SIL Open Font License, Version 1.1."], [14, "https://openfontlicense.org"]] as [number, string][]) : [])];
  let at = 0;
  const records = names.map(([id, s]) => {
    const length = s.length * 2;
    at += length;
    return u16(3, 1, 0x409, id, length, at - length);
  });
  const tables: Record<string, Buffer> = {
    "OS/2": Buffer.concat([u16(4, widest, 400, 5, 0, 650, 700, 0, 140, 650, 700, 0, 480, 50, 300, 0), Buffer.alloc(10), u32(0, 0, 0, 0), Buffer.from("RHQN"), u16(0x40, codes[0], codes[codes.length - 1], ascent, -descent, 0, ascent, descent), u32(0, 0), u16(0, 0, 0, 0, 0)]),
    cmap: Buffer.concat([u16(0, 1, 3, 1), u32(12), cmap4]),
    glyf: Buffer.concat(drawn.map((g) => g.data)),
    head: Buffer.concat([u32(0x10000, parseFloat(version) * 0x10000, 0, 0x5f0f3cf5), u16(3, units), Buffer.alloc(16), u16(...box, 0, 8, 2, 1, 0)]),
    hhea: Buffer.concat([u32(0x10000), u16(ascent, -descent, 0, 500, box[0], 0, box[2], 1, 0, 0), Buffer.alloc(8), u16(0, drawn.length + 1)]),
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
  if (letters) {
    tables.GDEF = u16(1, 0, 12, 0, 0, 0, /* classes */ 2, 1, 1, drawn.length, 1);
    tables.GPOS = u16(1, 0, 10, 12, 14, /* no scripts, features or lookups */ 0, 0, 0);
  }
  const list = Object.entries(tables).sort(([a], [b]) => (a < b ? -1 : 1));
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
  return { font, runs };
}

const hex = (code: number) => code.toString(16).toUpperCase();
/** The font as part of the styles: never missing offline. */
export const fontFace = (family: string, { font, runs }: ReturnType<typeof smallFont>) => `@font-face {
  font-family: "${family}";
  src: url(data:font/ttf;base64,${font.toString("base64")}) format("truetype");
  unicode-range: ${runs.map(([from, to]) => `U+${hex(from)}${to > from ? `-${hex(to)}` : ""}`).join(", ")};
}
`;
