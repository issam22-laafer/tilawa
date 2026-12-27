/** When everything in the tour happens, from the times of the voice's own letters. */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { SHORT, TOUR, read } from "./tour-script.mjs";
import { BEATS, ITEMS, ROOM, SHORT_BEATS, SHORT_ITEMS } from "./tour-beats.mjs";
import { QURAN, REEL, REEL_LISTEN, REEL_NEW } from "./quran-script.mjs";
import * as quran from "./quran-beats.mjs";
import * as reel from "./reel-beats.mjs";
import * as listening from "./reel-listen-beats.mjs";
import * as fresh from "./reel-new-beats.mjs";

/** When each word is said: the text without its directions, cut at the spaces. */
function wordTimes({ characters, character_start_times_seconds: from, character_end_times_seconds: to }) {
  const words = [];
  let word, note = false;
  characters.forEach((c, i) => {
    if (c === "[") note = true;
    if (!note && /\S/.test(c)) word = { from: word?.from ?? from[i], to: to[i] };
    else if (word) word = void words.push(word);
    if (c === "]") note = false;
  });
  if (word) words.push(word);
  return words;
}

/** The takes are never cut in a sentence. Between two of them, where nothing is heard, a little more silence may go. */
const RATE = 16000, STEP = 160;
function listen(file) {
  const b = execFileSync("ffmpeg", ["-v", "error", "-i", fileURLToPath(new URL(`build/${file}.mp3`, import.meta.url)), "-ac", "1", "-ar", `${RATE}`, "-f", "f32le", "-"], { maxBuffer: 1 << 28 });
  const a = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  const loud = Array.from({ length: Math.floor(a.length / STEP) }, (_, i) => { let s = 0; for (let k = 0; k < STEP; k++) s += a[i * STEP + k] ** 2; return 10 * Math.log10(s / STEP + 1e-12); });
  /** The middle of the longest silence between two times, if there is one of a tenth of a second. */
  const quiet = (from, to) => {
    let best = [0, 0], start = -1;
    for (let i = Math.floor((from * RATE) / STEP), end = Math.ceil((to * RATE) / STEP); i <= end; i++) {
      if (i < end && loud[i] < -52) { if (start < 0) start = i; } else if (start >= 0) { if (i - start > best[1] - best[0]) best = [start, i]; start = -1; }
    }
    return best[1] - best[0] >= 10 ? ((best[0] + best[1]) / 2) * (STEP / RATE) : undefined;
  };
  return { length: a.length / RATE, quiet };
}

/** Of each film: its words, its scenes, its lists, its silences, and how long a title stays before the voice. */
const CUTS = {
  tour: { SCRIPT: TOUR, ALL: BEATS, LISTS: ITEMS, ROOM, title: 0.4 },
  short: { SCRIPT: SHORT, ALL: SHORT_BEATS, LISTS: SHORT_ITEMS, ROOM, title: 0.1 },
  quran: { SCRIPT: QURAN, ALL: quran.BEATS, LISTS: {}, ROOM: quran.ROOM, title: 0.9 },
  reel: { SCRIPT: REEL, ALL: reel.BEATS, LISTS: {}, ROOM: reel.ROOM, title: 0.1 },
  "reel-listen": { SCRIPT: REEL_LISTEN, ALL: listening.BEATS, LISTS: {}, ROOM: listening.ROOM, title: 0.1 },
  "reel-new": { SCRIPT: REEL_NEW, ALL: fresh.BEATS, LISTS: {}, ROOM: fresh.ROOM, title: 0.1 },
};
/** `cut` is "tour", "short" (a minute and a half, without the titles between the chapters) or "quran" (the site's Quran section) or an upright "reel" of a minute and a half (of the Quran section, "reel-listen", or "reel-new": what was added). */
export function timeline(lang, cut = "tour") {
  const upright = cut.startsWith("reel"), short = cut === "short" || upright, site = cut === "quran" || upright, { SCRIPT, ALL, LISTS, ROOM, title } = CUTS[cut];
  const A = {}, pieces = [], captions = [], chapters = [];
  let clock = 0.35;
  for (const c of SCRIPT[lang].map(read)) {
    const times = wordTimes(JSON.parse(readFileSync(new URL(`build/${cut}-${lang}-${c.id}.json`, import.meta.url), "utf8")));
    if (times.length !== c.words.length) throw new Error(`${lang} ${c.id}: ${times.length} words said, ${c.words.length} written`);
    A[`${c.id}@`] = clock - (chapters.length ? 0.1 : 0.35);
    clock += c.title ? title : 0.1;
    chapters.push({ id: c.id, title: c.title, at: A[`${c.id}@`] });
    const file = `${cut}-${lang}-${c.id}`, take = listen(file);
    let from = Math.max(0, times[0].from - 0.3), at = clock;
    const said = [];
    c.words.forEach((w, i) => {
      const more = i && w.begins ? Math.max(0, ...w.on.map((k) => ROOM[k] ?? 0)) : 0;
      const cut = more ? take.quiet(times[i - 1].to - 0.1, times[i].from + 0.05) : undefined;
      if (cut) {
        pieces.push({ file, from, to: cut, at });
        at += cut - from + more;
        from = cut;
      }
      said.push([at + times[i].from - from, at + times[i].to - from]);
      for (const k of w.on) { if (k in A) throw new Error(`Two moments "${k}"`); A[k] = said[i][0]; }
    });
    const to = Math.min(take.length, times.at(-1).to + 0.5);
    pieces.push({ file, from, to, at });
    clock = at + to - from + (short ? 0.05 : 0.35);
    for (const line of new Set(c.words.map((w) => w.line))) {
      const ids = c.words.flatMap((w, i) => (w.line === line ? [i] : []));
      captions.push({ scene: c.id, from: said[ids[0]][0], to: said[ids.at(-1)][1], text: ids.map((i) => c.words[i].shown).join(" ") });
    }
  }
  captions.forEach((c, k) => (c.to = Math.min(c.to + 0.5, (captions[k + 1]?.from ?? 1e9) - 0.08)));
  A.length = Math.ceil((clock + 1.9) * 30) / 30;

  const beats = ALL.filter(([, , what]) => what.not !== lang).map(([on, more, what]) => { if (A[on] === undefined) throw new Error(`No moment "${on}" in ${lang}`); return { t: A[on] + more, on, ...what }; });
  // A chapter opens on its title, until its first picture.
  if (!short) for (const c of chapters) if (c.title) beats.push({ t: c.at, stage: "title", chapter: c.id, sfx: ["whoosh", -20, 0.95] });
  beats.sort((a, b) => a.t - b.t);
  const items = Object.entries(LISTS[lang] ?? {}).flatMap(([chapter, list]) => Object.entries(list).map(([k, text]) => ({ chapter, text, t: A[k] - 0.1 })));
  const F = (name, at, peak, speed = 1, stop) => ({ name, at, peak, speed, stop });
  const effects = [
    ...beats.flatMap((b) => [
      ...(b.sfx ? [F(b.sfx[0], b.t, b.sfx[1], b.sfx[2], b.sfx[3])] : []),
      ...(b.click ? [F(b.fx ?? "click", b.t, (b.fx === "bead" ? -11 : -13) - (b.quiet ?? 0))] : b.fx ? [F(b.fx, b.t, -12 - (b.quiet ?? 0))] : []),
      ...(b.card || b.keysCard ? [F("notify", b.t, -11)] : []),
    ]),
    ...(site ? [] : [F("typing", A.note - 0.4, -20, 1, 0.9), F("notify", A.note + 0.6, -10), F("notify", A.dua2 + 0.15, -12, 1.08),
    F("bloom", A.dark, -20, 1.2), F("whoosh", A.ar, -20), F("whoosh", A.en, -20, 1.1), F("whoosh", A.fr, -20, 1.2)]),
  ];
  if (!site) effects.find((x) => x.name === "birds").stop = (A.next ?? A.month) - A.sun + 1.2;
  return { lang, chapters, pieces, captions, A, beats, items, effects };
}
if (process.argv[1]?.endsWith("tour-timeline.mjs")) for (const l of /quran|reel/.test(process.env.FILM) ? ["ar"] : ["en", "fr", "ar"]) { const t = timeline(l, process.env.FILM); console.log(l, t.A.length.toFixed(1), t.chapters.map((c) => `${c.id} ${c.at.toFixed(1)}`).join(", ")); }
