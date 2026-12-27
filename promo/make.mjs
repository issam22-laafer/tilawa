#!/usr/bin/env node
/** Puts a film together: node promo/make.mjs stills en 3.2 8 … | film en | sound en | join en; the whole tour with FILM=tour before it, its short cut with FILM=short, the site's Quran section with FILM=quran, its upright reel with FILM=reel, the listening section's with FILM=reel-listen, that of reciting aloud and the habits with FILM=reel-new. */
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
const [what, lang, ...rest] = process.argv.slice(2);
const at = (f) => fileURLToPath(new URL(f, import.meta.url));
const cut = process.env.FILM, upright = !!cut?.startsWith("reel"), site = cut === "quran" || upright, tour = cut === "tour" || cut === "short" || site;
const film = (await import(tour ? "./tour-timeline.mjs" : "./timeline.mjs")).timeline(lang, cut);
/** The names of what is made. */
const its = tour ? `${cut}-${lang}` : lang;
const FPS = 30, WORKERS = Number(process.env.WORKERS ?? 1);
const read = (f, dir = "shots") => JSON.parse(readFileSync(at(`build/${dir}-${lang}/${f}.json`), "utf8"));
const made = () => {
  if (!tour) return { ...film, B: read("boxes"), T: read("texts") };
  if (site) {
    const all = readdirSync(at(`build/${its}`)).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(at(`build/${its}/${f}`), "utf8")));
    return { ...film, cut, ...Object.fromEntries(["boxes", "urls", "seqs"].map((k) => [k, Object.assign({}, ...all.map((x) => x[k]))])) };
  }
  const popup = read("boxes-popup", "tour");
  return { ...film, B: { page: read("boxes-page", "tour").boxes, popup: popup.boxes, old: read("boxes") }, T: popup.texts };
};

async function stage() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/chromium", args: ["--allow-file-access-from-files", "--force-color-profile=srgb", ...(process.env.FLAGS?.split(" ") ?? [])] });
  const page = await browser.newPage({ viewport: upright ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 } });
  page.on("pageerror", (e) => console.error("page:", e.message));
  await page.addInitScript((x) => (globalThis.FILM = x), made());
  await page.goto(new URL(site ? "site.html" : tour ? "tour.html" : "film.html", import.meta.url).href);
  await page.evaluate(() => window.ready);
  return { browser, frame: async (t) => { await page.evaluate((x) => window.render(x), t); return page.screenshot({ type: "jpeg", quality: 96, timeout: 8000 }); } };
}
const encoder = (args) => { const p = spawn("ffmpeg", ["-v", "error", "-y", ...args], { stdio: ["pipe", "inherit", "inherit"] }); return { write: (b) => new Promise((r) => (p.stdin.write(b) ? r() : p.stdin.once("drain", r))), done: () => new Promise((r, no) => { p.on("close", (c) => (c ? no(new Error(`ffmpeg ${c}`)) : r())); p.stdin.end(); }) }; };

if (what === "stills") {
  const s = await stage();
  const dir = process.env.OUT ?? at("build/stills");
  mkdirSync(dir, { recursive: true });
  for (const t of rest) writeFileSync(`${dir}/${its}-${Number(t).toFixed(2).padStart(5, "0")}.jpg`, await s.frame(Number(t)));
  await s.browser.close();
}
if (what === "time") {
  // How long each moment takes to draw: a slow one holds everything up.
  const s = await stage(), slow = [];
  for (let t = Number(rest[0] ?? 0); t < Number(rest[1] ?? film.A.length); t += Number(rest[2] ?? 0.5)) { const a = Date.now(); await s.frame(t); slow.push(`${t.toFixed(2)}:${Date.now() - a}`); }
  console.log(lang, slow.join(" "));
  await s.browser.close();
}
if (what === "film") {
  const frames = Math.round(film.A.length * FPS), size = Math.ceil(frames / WORKERS), t0 = Date.now();
  const parts = await Promise.all(Array.from({ length: WORKERS }, async (_, w) => {
    const file = at(`build/part-${its}-${w}.mp4`);
    let s = await stage();
    // The browser now and then stops answering: a new one takes over at the same frame.
    const frame = async (t, left = 4) => { try { return await s.frame(t); } catch (e) { if (!left) throw e; console.log(lang, w, "again at", t); await s.browser.close(); s = await stage(); return frame(t, left - 1); } };
    const e = encoder(["-f", "image2pipe", "-framerate", `${FPS}`, "-c:v", "mjpeg", "-i", "-", "-vf", "scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-crf", "15", "-threads", "4", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", file]);
    for (let f = w * size; f < Math.min(frames, (w + 1) * size); f++) await e.write(await frame(f / FPS));
    await e.done();
    await s.browser.close();
    return file;
  }));
  writeFileSync(at(`build/parts-${its}.txt`), parts.map((p) => `file '${p}'`).join("\n"));
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", at(`build/parts-${its}.txt`), "-c", "copy", at(`build/picture-${its}.mp4`)]);
  parts.forEach((p) => rmSync(p));
  console.log(lang, frames, "frames", Math.round((Date.now() - t0) / 1000), "s");
}
if (what === "sound") {
  const RATE = 48000;
  const load = (f) => { const b = execFileSync("ffmpeg", ["-v", "error", "-i", at(`build/${f}.mp3`), "-ac", "1", "-ar", `${RATE}`, "-f", "f32le", "-"], { maxBuffer: 1 << 28 }); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
  const peak = (a) => a.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
  const n = Math.round(film.A.length * RATE), voice = new Float32Array(n), fx = new Float32Array(n);
  // Each take at the same loudness, with one gain from its first word to its last: one that follows the voice is heard breathing.
  const level = (f) => 10 ** ((-16.5 - Number(/I:\s+(-[\d.]+) LUFS\s+Threshold/.exec(spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", at(`build/${f}.mp3`), "-af", "ebur128", "-f", "null", "-"], { encoding: "utf8" }).stderr)[1])) / 20);
  const edge = 0.03 * RATE, spoken = {};
  for (const { file = `voice-${lang}`, from, to, at: when } of film.pieces) {
    const { said, gain } = (spoken[file] ??= { said: load(file), gain: level(file) });
    const a = Math.round(from * RATE), len = Math.min(Math.round((to - from) * RATE), said.length - a), o = Math.round(when * RATE);
    for (let i = 0; i < len; i++) voice[o + i] += gain * said[a + i] * Math.min(1, i / edge, (len - i) / edge);
  }
  const cache = {};
  for (const { name, at: when, peak: db, speed, stop: after } of film.effects) {
    // From where it is first heard, so that it falls on its moment; a whoosh is centred on it instead.
    const c = (cache[name] ??= (() => { const a = load(`fx-${name}`), top = peak(a); return { a, top, start: name === "birds" || name === "typing" ? 0 : name === "whoosh" ? Math.max(0, a.findIndex((x) => Math.abs(x) > top * 0.9) - 0.12 * RATE) : Math.max(0, a.findIndex((x) => Math.abs(x) > top * 0.12) - 60) }; })());
    const g = 10 ** ((db + 3) / 20) / c.top, o = Math.round(when * RATE), stop = after ? after * RATE : name === "typing" ? (film.A.note - when + 0.1) * RATE : name === "birds" ? Math.min(6.8, film.A.listenAt - when + 0.3) * RATE : 1e9;
    const len = Math.min((c.a.length - c.start) / speed - 1, stop), soft = name === "birds" ? 0.8 * RATE : name === "typing" ? 0.25 * RATE : 0.02 * RATE, first = name === "birds" ? 0.8 * RATE : 24;
    for (let i = 0; i < len && o + i < n; i++) { const p = c.start + i * speed, k = Math.floor(p); if (o + i >= 0) fx[o + i] += (c.a[k] + (c.a[k + 1] - c.a[k]) * (p - k)) * g * Math.min(1, i / first, (len - i) / soft); }
  }
  const pcm = (f, a) => writeFileSync(at(`build/${f}-${its}.f32`), Buffer.from(a.buffer));
  pcm("voice", voice); pcm("fx", fx);
  const raw = (f) => ["-f", "f32le", "-ar", `${RATE}`, "-ac", "1", "-i", at(`build/${f}-${its}.f32`)];
  execFileSync("ffmpeg", ["-v", "error", "-y", ...raw("voice"), ...raw("fx"), "-filter_complex", `[0]alimiter=limit=0.8:attack=2:release=60:level=false[v];[v][1]amix=inputs=2:normalize=0,alimiter=limit=0.84:level=false,aformat=channel_layouts=stereo[a]`, "-map", "[a]", at(`build/sound-${its}.wav`)]);
  const stamp = (t) => new Date(t * 1000).toISOString().slice(11, 23).replace(".", ",");
  writeFileSync(at(`rahiquna-${its}.srt`), film.captions.map((c, i) => `${i + 1}\n${stamp(c.from)} --> ${stamp(Math.min(c.to, film.A.length))}\n${(c.text ?? c.words.map((w) => w[0]).join(" "))}\n`).join("\n"));
}
if (what === "join") execFileSync("ffmpeg", ["-v", "error", "-y", "-i", at(`build/picture-${its}.mp4`), "-i", at(`build/sound-${its}.wav`), "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-shortest", "-movflags", "+faststart", at(`rahiquna-${its}.mp4`)]);
