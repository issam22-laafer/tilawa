// The colours the user chose, and the picture behind the new tab page. Both pages wear the colours; base.css has the original ones.

/** What can be coloured, in the order of the settings. "sun" is only on the new tab page. */
export const COLORS = ["text", "quran", "muted", "accent", "bg", "surface", "line", "sun"];
/** As in base.css: check-extension.mjs compares the two. */
export const ORIGINAL = {
  light: { text: "#1e1c18", quran: "#1e1c18", muted: "#5c554b", accent: "#2b5d4a", bg: "#ece6da", surface: "#f4efe6", line: "#82796a", sun: "#c98f2b" },
  dark: { text: "#ece6d9", quran: "#ece6d9", muted: "#a49d8f", accent: "#86bfa2", bg: "#141412", surface: "#1c1b18", line: "#736c60", sun: "#e0b060" },
};
/** Ready-made colours, for the light and the dark theme. "paper" is the original. */
export const PALETTES = {
  paper: { light: {}, dark: {} },
  white: { light: { bg: "#ffffff", surface: "#f5f6f7", text: "#17191c", quran: "#17191c", muted: "#565c64", accent: "#17694a" }, dark: { bg: "#000000", surface: "#121212", text: "#f2f2f2", quran: "#f2f2f2", muted: "#a3a3a3", accent: "#6fd0a2" } },
  sky: { light: { bg: "#e9f0f6", surface: "#f6fafd", text: "#152433", quran: "#152433", muted: "#4a5c6e", accent: "#1f5f96" }, dark: { bg: "#0d1620", surface: "#152230", text: "#e3edf6", quran: "#e3edf6", muted: "#93a7ba", accent: "#7fb8e8" } },
  garden: { light: { bg: "#e6efe4", surface: "#f4f9f2", text: "#16261b", quran: "#16261b", muted: "#4b5f50", accent: "#23663c" }, dark: { bg: "#0d1a13", surface: "#14251b", text: "#e2eee4", quran: "#e2eee4", muted: "#93aa99", accent: "#7ccb93" } },
  rose: { light: { bg: "#f6e9e7", surface: "#fdf6f5", text: "#2e1a1c", quran: "#2e1a1c", muted: "#6d5053", accent: "#963a4c" }, dark: { bg: "#1b1113", surface: "#27191c", text: "#f4e5e6", quran: "#f4e5e6", muted: "#b59a9d", accent: "#eb9dac" } },
  violet: { light: { bg: "#eeeaf5", surface: "#f9f7fd", text: "#211a30", quran: "#211a30", muted: "#5b5170", accent: "#5b3f99" }, dark: { bg: "#13101c", surface: "#1d182b", text: "#ebe6f6", quran: "#ebe6f6", muted: "#a59cba", accent: "#b9a2ee" } },
  gold: { light: { bg: "#f5ecd6", surface: "#fcf7ea", text: "#2b2110", quran: "#2b2110", muted: "#665636", accent: "#80570c" }, dark: { bg: "#17130a", surface: "#231d10", text: "#f3ead4", quran: "#f3ead4", muted: "#b0a283", accent: "#e2b75a" } },
};

/** The ready-made backgrounds of the new tab page. "custom" is the user's own picture, kept as `wallpaperImage`. */
export const WALLPAPERS = {
  dawn: "linear-gradient(165deg, #f6d79b 0%, #e7a579 46%, #9d5f63 100%)",
  meadow: "linear-gradient(165deg, #bfd8b4 0%, #5f9b78 55%, #2b5d4a 100%)",
  dusk: "linear-gradient(165deg, #d4dbe8 0%, #8094b2 46%, #3d4b6b 100%)",
  sand: "linear-gradient(165deg, #f1e8d7 0%, #ddcdae 60%, #c6b088 100%)",
  night: "radial-gradient(130% 95% at 50% -12%, #2a4a3e 0%, #18251f 55%, #0e1512 100%)",
};

/** The settings that only change how the pages look: nothing is written again on them. */
export const LOOK = ["colors", "wallpaper", "fade", "blur"];

// ——— Colours ———

const rgb = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
const isColor = (c) => /^#[0-9a-f]{6}$/i.test(c ?? "");
/** `part` of `b` over `a`. */
export const mix = (a, b, part) => `#${rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * part).toString(16).padStart(2, "0")).join("")}`;
const light = (hex) => rgb(hex).map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
export function contrast(a, b) {
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

export const isDark = (s) => s.theme === "dark" || (s.theme === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
/** The user's own colours for one theme: those that are colours. */
const chosen = (s, theme) => Object.fromEntries(Object.entries(s.colors?.[theme] ?? {}).filter(([k, v]) => COLORS.includes(k) && isColor(v)));
/** All the colours of one theme. Those left alone follow the ones chosen: the Quran's words the text, the cards the page, the secondary text both. */
export function colorsOf(s, theme) {
  const mine = chosen(s, theme);
  const { bg, text } = { ...ORIGINAL[theme], ...mine };
  return { ...ORIGINAL[theme], ...(mine.text && { quran: text }), ...(mine.bg && { surface: mix(bg, text, 0.06) }), ...((mine.bg || mine.text) && { muted: mix(text, bg, 0.25) }), ...mine };
}
/** Which of them can hardly be read, on the page or on its cards. */
export const unreadable = (c) => ["text", "quran", "muted", "accent"].filter((k) => Math.min(contrast(c[k], c.bg), contrast(c[k], c.surface)) < (k === "text" || k === "quran" ? 4.5 : 3));

/** The variables of base.css for one theme; the ones between two colours follow what was chosen. */
function variables(s, theme) {
  const mine = chosen(s, theme);
  const c = colorsOf(s, theme);
  const page = mine.bg || mine.surface || mine.text;
  return {
    "--text": mine.text && c.text,
    "--quran": (mine.quran || mine.text) && c.quran,
    "--muted": (mine.muted || mine.bg || mine.text) && c.muted,
    "--faint": (mine.muted || mine.bg || mine.text) && c.muted,
    "--accent": mine.accent && c.accent,
    "--bg": mine.bg && c.bg,
    "--surface": (mine.surface || mine.bg) && c.surface,
    "--gold": mine.sun && c.sun,
    "--line": mine.line ? c.line : page && mix(c.bg, c.text, 0.5),
    "--border": mine.line ? mix(c.bg, c.line, 0.45) : page && mix(c.bg, c.text, 0.13),
    "--hover": page && mix(c.surface, c.text, 0.07),
    "--tint": (mine.accent || page) && mix(c.bg, c.accent, 0.14),
    "--on-accent": mine.accent && (contrast("#ffffff", c.accent) >= contrast("#141412", c.accent) ? "#ffffff" : "#141412"),
  };
}
const NAMES = Object.keys(variables({}, "light"));

/** Puts the colours on the page, and keeps them for theme.js, which can't wait for chrome.storage. */
export function wearColors(s) {
  const root = document.documentElement;
  const [day, night] = ["light", "dark"].map((theme) => variables(s, theme));
  const kept = {};
  for (const name of NAMES) {
    // Where only one theme has a colour of its own, the other keeps the original.
    if (day[name] || night[name]) kept[name] = `light-dark(${day[name] || `var(${name}-day)`}, ${night[name] || `var(${name}-night)`})`;
    if (kept[name]) root.style.setProperty(name, kept[name]);
    else root.style.removeProperty(name);
  }
  localStorage.setItem("colors", JSON.stringify(kept));
}

// ——— The picture ———

/**
 * How much of the page's own colour goes over the picture, in hundredths: `fade`, or when it is "auto" the least that lets
 * the text, small or in the main colour, be read on it. `tones`: colours of the picture, from its darkest to its lightest.
 */
export function fadeOf(s, tones) {
  if (s.fade !== "auto") return s.fade;
  const c = colorsOf(s, isDark(s) ? "dark" : "light");
  const read = (behind) => Math.min(contrast(behind, c.text), contrast(behind, c.quran)) >= 5 && contrast(behind, c.accent) >= 3;
  let fade = 30;
  while (fade < 90 && !tones.every((tone) => read(mix(tone, c.bg, fade / 100)))) fade += 2;
  return fade;
}
/** The tones of a ready-made background: the colours it is made of. */
export const tonesOf = (image) => image.match(/#[0-9a-f]{6}/gi) ?? [];

/** The user's picture, small enough to keep, and its tones without the few extreme points. */
export async function readPicture(file) {
  const bitmap = await createImageBitmap(file);
  const draw = (largest) => {
    const k = Math.min(1, largest / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * k));
    canvas.height = Math.max(1, Math.round(bitmap.height * k));
    const pen = canvas.getContext("2d");
    pen.fillStyle = "#fff"; // under a transparent picture
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return [canvas, pen];
  };
  const [small, pen] = draw(48);
  const { data } = pen.getImageData(0, 0, small.width, small.height);
  const dots = [];
  for (let i = 0; i < data.length; i += 4) dots.push(`#${[...data.slice(i, i + 3)].map((v) => v.toString(16).padStart(2, "0")).join("")}`);
  dots.sort((a, b) => light(a) - light(b));
  const tones = [0.04, 0.25, 0.5, 0.75, 0.96].map((part) => dots[Math.floor((dots.length - 1) * part)]);
  // An extension may keep 10 MB in all: a picture that is still heavy is made smaller.
  let image;
  for (const largest of [2560, 1920, 1280]) if ((image = draw(largest)[0].toDataURL("image/jpeg", 0.86)).length < 4_000_000) break;
  bitmap.close();
  return { wallpaperImage: image, wallpaperTones: tones };
}
