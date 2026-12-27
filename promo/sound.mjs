#!/usr/bin/env node
/** The voice (ElevenLabs v4, with the time of every letter) and the sound effects: node promo/sound.mjs voice en | node promo/sound.mjs effects. The key is ELEVENLABS_KEY in .env. */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { SCRIPT, VOICES } from "./script.mjs";
const root = new URL("..", import.meta.url);
process.loadEnvFile(new URL(".env", root));
const out = (f) => new URL(`promo/build/${f}`, root);
mkdirSync(out(""), { recursive: true });
async function ask(path, body) {
  const res = await fetch(`https://api.elevenlabs.io/v1/${path}`, { method: "POST", headers: { "xi-api-key": process.env.ELEVENLABS_KEY, ...(body instanceof FormData ? {} : { "content-type": "application/json" }) }, body: body instanceof FormData ? body : JSON.stringify(body) });
  if (!res.ok) throw new Error(`${path} ${res.status} ${(await res.text()).slice(0, 400)}`);
  return res;
}
const [what, lang] = process.argv.slice(2);
if (what === "voice") {
  const inputs = [{ voice_id: VOICES[lang][0], text: SCRIPT[lang].map((x) => x.say).join("\n\n") }];
  const data = await (await ask("text-to-dialogue/with-timestamps", { model_id: "eleven_v4", inputs, language_code: lang })).json();
  writeFileSync(out(`voice-${lang}.mp3`), Buffer.from(data.audio_base64, "base64"));
  writeFileSync(out(`voice-${lang}.json`), JSON.stringify({ alignment: data.alignment }));
  const a = data.alignment;
  console.log(lang, "letters", a.characters.length, "ends", a.character_end_times_seconds.at(-1));
  const form = new FormData();
  form.set("model_id", "scribe_v2");
  form.set("language_code", lang);
  form.set("file", new Blob([readFileSync(out(`voice-${lang}.mp3`))]), "v.mp3");
  const heard = await (await ask("speech-to-text", form)).json();
  writeFileSync(out(`heard-${lang}.json`), JSON.stringify(heard));
  console.log(heard.text);
}
/** Sound effects only: nothing that plays notes. */
const EFFECTS = {
  click: ["Single crisp computer mouse click, close, dry, no reverb", 0.5],
  pop: ["Single soft rounded user interface pop, short, dry, no melody", 0.5],
  whoosh: ["Soft airy whoosh passing by, smooth fabric-like air movement, short, no music", 1],
  drop: ["Single clear water drop falling into still water, close, gentle short echo", 1.6],
  bloom: ["Soft rising swell of air opening up, like a big page of paper unfolding, gentle, no music, no melody", 1.6],
  birds: ["Quiet morning outdoors ambience, light breeze and a few distant birds, natural, no music", 7],
  page: ["Single sheet of thick paper sliding out and settling on a wooden desk", 1],
  notify: ["Two soft quick taps of a fingertip on hollow wood, notification alert, dry, no melody", 0.7],
  bead: ["Single wooden prayer bead clicking against another bead, close, dry", 0.5],
  toggle: ["Single soft light switch click, close, dry", 0.5],
  typing: ["Calm laptop keyboard typing in a quiet office, steady", 3.5],
};
if (what === "effects")
  await Promise.all(
    Object.entries(EFFECTS).filter(([k]) => !lang || k === lang).map(async ([name, [text, duration_seconds]], i) => {
      await new Promise((r) => setTimeout(r, Math.floor(i / 3) * 4000));
      const res = await ask("sound-generation", { text, duration_seconds, prompt_influence: 0.6, model_id: "eleven_text_to_sound_v2" });
      writeFileSync(out(`fx-${name}.mp3`), Buffer.from(await res.arrayBuffer()));
    }),
  );
/** A take that opens on a light "wa" loses it: these say a word before, which is then cut off in the silence after it. */
const LEAD = { "quran-ar-memo": "حسنًا!", "quran-ar-search": "حسنًا!", "quran-ar-end": "حسنًا!" };
function without(lead, a, file) {
  const n = a.characters.indexOf("]") + 2 + lead.length, RATE = 16000, STEP = 160;
  const b = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-ac", "1", "-ar", `${RATE}`, "-f", "f32le", "-"], { maxBuffer: 1 << 28 }), pcm = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  const loud = (i) => { let s = 0; for (let k = 0; k < STEP; k++) s += pcm[i * STEP + k] ** 2; return s / STEP; };
  // The last silent instant before the first word that stays.
  let i = Math.floor((a.character_start_times_seconds[n + 1] * RATE) / STEP) + 4;
  const first = Math.floor((a.character_end_times_seconds[n - 2] * RATE) / STEP);
  while (i > first && !Array.from({ length: 6 }, (_, k) => loud(i - k)).every((x) => x < 1e-5)) i--;
  if (i <= first) throw new Error(`No silence after "${lead}"`);
  const at = ((i - 3) * STEP) / RATE;
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", file, "-ss", `${at}`, "-c:a", "libmp3lame", "-b:a", "192k", `${file}.cut.mp3`]);
  renameSync(`${file}.cut.mp3`, file);
  a.characters.splice(0, n);
  for (const k of ["character_start_times_seconds", "character_end_times_seconds"]) a[k] = a[k].slice(n).map((t) => Math.max(0, t - at));
}
/** The tour, its short cut, the Quran section or its reel, a file for each chapter: node promo/sound.mjs tour|short|quran|reel en [chapter] */
if (what === "tour" || what === "short" || what === "quran" || what?.startsWith("reel")) {
  const { SHORT, TOUR, read } = await import("./tour-script.mjs"), { QURAN, REEL, REEL_LISTEN, REEL_NEW } = await import("./quran-script.mjs");
  const only = process.argv[4]?.split(",");
  const chapters = ({ tour: TOUR, short: SHORT, quran: QURAN, reel: REEL, "reel-listen": REEL_LISTEN, "reel-new": REEL_NEW })[what][lang].map(read).filter((c) => !only || only.includes(c.id));
  await Promise.all([0, 1].map(async (lane) => {
    for (const c of chapters.filter((_, i) => i % 2 === lane)) {
      const lead = LEAD[`${what}-${lang}-${c.id}`], file = out(`${what}-${lang}-${c.id}.mp3`);
      const data = await (await ask("text-to-dialogue/with-timestamps", { model_id: "eleven_v4", inputs: [{ voice_id: VOICES[lang][0], text: lead ? c.say.replace(/^(\[.*?\]) /, `$1 ${lead} `) : c.say }], language_code: lang })).json();
      writeFileSync(file, Buffer.from(data.audio_base64, "base64"));
      if (lead) without(lead, data.alignment, fileURLToPath(file));
      writeFileSync(out(`${what}-${lang}-${c.id}.json`), JSON.stringify(data.alignment));
      const said = data.alignment.characters.join("").replace(/\[[^\]]*\]/g, " ").split(/\s+/).filter(Boolean).length;
      console.log(lang, c.id, data.alignment.character_end_times_seconds.at(-1).toFixed(1), "s", said === c.words.length ? "words match" : `WORDS ${said} for ${c.words.length}`);
    }
  }));
}
