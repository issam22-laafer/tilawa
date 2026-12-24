/** When everything happens. The voice is cut between words, laid out again with room to breathe, and every movement and sound hangs on a spoken word. */
import { readFileSync } from "node:fs";
import { CAPTIONS } from "./script.mjs";

/** Silence added: before a scene, after some of its words, and at its end. */
const ROOM = {
  en: { blank: [0.7, {}, 0.45], ask: [0, {}, 0.8], meet: [0, { 1: 0.2, 8: 0.3 }, 0.6], prayer: [0.25, { 8: 0.35 }, 1.1], listen: [0.1, { 6: 0.75 }, 0.95], remind: [0.1, { 1: 0.35 }, 0.95], yours: [0.1, { 2: 0.6, 6: 0.55 }, 0.75], end: [0.1, { 0: 0.3 }, 2.5] },
  ar: { blank: [0.7, {}, 0.45], ask: [0, {}, 0.8], meet: [0, { 1: 0.2, 4: 0.3 }, 0.6], prayer: [0.25, { 8: 0.35 }, 1.1], listen: [0.1, { 7: 0.6 }, 0.85], remind: [0.1, { 1: 0.35 }, 0.95], yours: [0.1, { 2: 0.6, 5: 0.5 }, 0.75], end: [0.1, { 0: 0.3 }, 2.5] },
};
/** The words (by their place in the scene) that things happen on. */
const ON = {
  en: { many: 7, began: 5, ayah: 8, name: 1, verse: 3, dua: 5, hadith: 8, fresh: 9, again: 12, sun: 1, month: 12, count: 5, adhkar: 12, tasbih: 15, note: 4, noteDua: 11, when: 12, dark: 2, l0: 3, l1: 4, l2: 6, no0: 7, no1: 9, no2: 13, add: 1, today: 5 },
  ar: { many: 5, began: 2, ayah: 5, name: 1, verse: 2, dua: 3, hadith: 4, fresh: 5, again: 8, sun: 3, month: 10, count: 5, adhkar: 9, tasbih: 10, note: 3, noteDua: 7, when: 8, dark: 2, l0: 3, l1: 4, l2: 5, no0: 6, no1: 8, no2: 10, add: 1, today: 4 },
};
const SCENE_OF = { many: "blank", began: "ask", ayah: "ask", name: "meet", verse: "meet", dua: "meet", hadith: "meet", fresh: "meet", again: "meet", sun: "prayer", month: "prayer", count: "listen", adhkar: "listen", tasbih: "listen", note: "remind", noteDua: "remind", when: "remind", dark: "yours", l0: "yours", l1: "yours", l2: "yours", no0: "yours", no1: "yours", no2: "yours", add: "end", today: "end" };

export function timeline(lang) {
  const read = (f) => JSON.parse(readFileSync(new URL(`build/${f}`, import.meta.url), "utf8"));
  const heard = read(`heard-${lang}.json`).words.filter((w) => w.type === "word");
  const scenes = {}, pieces = [], captions = [];
  let i = 0, clock = 0;
  for (const [id, lines] of Object.entries(CAPTIONS[lang])) {
    const [before, after, end] = ROOM[lang][id];
    const start = clock;
    clock += before;
    const words = [];
    const n = lines.join(" ").split(" ").length;
    let from = heard[i].start - 0.08;
    let at = clock;
    for (let k = 0; k < n; k++, i++) {
      const w = heard[i];
      words.push([at + w.start - from, at + w.end - from]);
      if (after[k] || k === n - 1) {
        // Cut in the middle of the silence, or just past the last word.
        const to = k === n - 1 ? Math.min(w.end + 0.2, (heard[i + 1]?.start ?? 1e9) - 0.06) : (w.end + heard[i + 1].start) / 2;
        pieces.push({ from: Math.max(0, from), to, at: at + Math.max(0, -from) });
        clock = at + (to - from) + (after[k] ?? 0);
        [from, at] = [to, clock];
      }
    }
    clock += end;
    scenes[id] = { start, end: clock, words };
    let k = 0;
    for (const text of lines) {
      const parts = text.split(" ");
      captions.push({ scene: id, from: words[k][0], to: words[k + parts.length - 1][1], words: parts.map((x, j) => [x, words[k + j][0]]) });
      k += parts.length;
    }
  }
  if (i !== heard.length) throw new Error(`${lang}: ${i} words shown, ${heard.length} heard`);
  captions.forEach((c, k) => (c.to = Math.min(c.to + 0.5, (captions[k + 1]?.from ?? 1e9) - 0.08)));

  const A = {};
  for (const [k, w] of Object.entries(ON[lang])) A[k] = scenes[SCENE_OF[k]].words[w][0];
  for (const [k, s] of Object.entries(scenes)) A[`${k}At`] = s.start;
  A.length = Math.ceil(clock * 30) / 30;
  // Tabs: the first by hand, then more and more of them, quicker and quicker.
  A.first = scenes.blank.words[2][0] + 0.45;
  A.tabs = Array.from({ length: 11 }, (_, k) => A.many + 1.15 * (k / 10) ** 0.75);
  A.close = A.askAt + 0.05;
  A.open = A.began - 0.05;
  A.rewind = A.prayerAt - 0.1;
  A.sunFrom = Math.max(A.sun - 0.1, A.rewind + 0.65);
  A.monthOpen = A.month + 0.25;
  A.play = scenes.listen.words[0][0] + 0.45;
  A.voices = A.count - 0.4;
  A.back = A.adhkar - 0.75;
  A.taps = Array.from({ length: 6 }, (_, k) => A.tasbih + 0.05 + k * 0.2);
  A.choices = [0, 1].map((k) => A.when + 0.45 + k * 0.5);
  A.press = A.today + 0.15;

  /** [effect, when, loudest peak in dB, speed] */
  const F = [
    ["click", A.first, -14], ["pop", A.first + 0.03, -19],
    ...A.tabs.map((t, k) => ["pop", t, -17 + k * 0.3, 0.92 + k * 0.035]),
    ["whoosh", A.close + 0.2, -22, 1.15],
    ["click", A.open, -12], ["bloom", A.open + 0.05, -15], ["drop", A.ayah, -13],
    ["whoosh", A.verse + 0.05, -23], ["whoosh", A.dua, -22, 1.1], ["whoosh", A.hadith, -22, 1.2],
    ["click", A.fresh, -14], ["pop", A.fresh + 0.05, -15], ["click", A.again, -14], ["pop", A.again + 0.05, -15, 1.12],
    ["whoosh", A.rewind + 0.25, -20, 0.85], ["birds", A.sunFrom - 0.5, -21],
    ["click", A.monthOpen, -12], ["page", A.monthOpen + 0.05, -13],
    ["whoosh", A.listenAt + 0.15, -22], ["click", A.play, -12],
    ["click", A.voices - 0.05, -14], ["page", A.voices, -16, 1.15],
    ["whoosh", A.back + 0.2, -22, 1.1], ["pop", A.adhkar, -19],
    ...A.taps.map((t, k) => ["bead", t, -11 + (k === 5 ? 1 : 0), 0.97 + (k % 3) * 0.04]), ["drop", A.taps[5] + 0.12, -17, 1.1],
    ["whoosh", A.remindAt + 0.2, -23, 0.95], ["typing", A.remindAt + 0.25, -21],
    ["notify", A.note, -10], ["notify", A.noteDua - 0.05, -13, 1.08],
    ...A.choices.map((t) => ["toggle", t, -14]),
    ["whoosh", A.yoursAt + 0.2, -23], ["toggle", A.dark, -10], ["bloom", A.dark + 0.03, -20, 1.2],
    ["whoosh", A.l0, -20], ["whoosh", A.l1, -20, 1.1], ["whoosh", A.l2, -20, 1.2],
    ["pop", A.no0, -14, 0.9], ["pop", A.no1, -14, 1], ["pop", A.no2, -12, 1.12], ["drop", A.no2 + 0.1, -18],
    ["whoosh", A.endAt + 0.15, -21, 0.9], ["drop", scenes.end.words[0][0] + 0.05, -13], ["bloom", scenes.end.words[0][0], -19],
    ["pop", A.add, -14], ["click", A.press, -11], ["drop", A.press + 0.3, -17, 0.92],
  ].map(([name, at, peak, speed = 1]) => ({ name, at, peak, speed }));
  return { lang, scenes, pieces, captions, A, effects: F };
}
if (process.argv[1]?.endsWith("timeline.mjs")) for (const l of ["en", "ar"]) { const t = timeline(l); console.log(l, t.A.length, Object.entries(t.scenes).map(([k, s]) => `${k} ${s.start.toFixed(1)}`).join(", ")); }
