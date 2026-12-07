import { readFileSync } from "node:fs";

/** Light (:root), dark (.dark) and sepia colour tokens from src/styles/index.css, for build-time use (manifest, icons). */
export function readTokens() {
  const css = readFileSync(new URL("../src/styles/index.css", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  const pick = (selector) => {
    const start = css.indexOf(`\n${selector} {\n`);
    const body = start < 0 ? "" : css.slice(start, css.indexOf("\n}", start));
    return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2].toUpperCase()]));
  };
  const light = pick(":root");
  return { light, dark: { ...light, ...pick(".dark") }, sepia: { ...light, ...pick('[data-theme="sepia"]') } };
}
