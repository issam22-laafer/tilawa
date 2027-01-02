#!/usr/bin/env node
/**
 * Self-check for search visibility. Always: every route in App.tsx is answered by the host (a prerendered page, a
 * rewrite or a redirect in vercel.json), and unknown addresses aren't. After a build, also every page in dist/.
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { BRAND } from "../src/config/brand.ts";
import { computeTimings } from "../src/lib/prayer/calc.ts";
import { fileFor, seoPages } from "./seo-pages.mjs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const vercel = JSON.parse(read("vercel.json"));
const pages = seoPages(BRAND.nameAr);
const paths = new Set(pages.map((p) => p.path));
assert.equal(paths.size, pages.length, "two pages share an address");

/** The subset of Vercel's source patterns used here: ":name" and ":name(regex)". */
const toRegex = (source) => new RegExp(`^${source.replace(/:\w+(\([^)]*\))?/g, (_, re) => re ?? "([^/]+)")}$`);
/** What the host answers for a path: "page", "shell", "redirect" or 404 (same order as Vercel: redirects, files, rewrites). */
export function answer(path) {
  if (vercel.redirects.some((r) => toRegex(r.source).test(path))) return "redirect";
  if (paths.has(path)) return "page";
  return vercel.rewrites.some((r) => !r.has && toRegex(r.source).test(path)) ? "shell" : 404;
}

// With cleanUrls, a destination ending in .html doesn't exist on Vercel: every such rewrite is a 404.
for (const r of vercel.rewrites) assert.ok(!r.destination.endsWith(".html"), `rewrite to ${r.destination} is a 404 with cleanUrls`);

const SAMPLE = { "prayer-times/:city": "/prayer-times/casablanca", "surah/:id": "/surah/2", "surah/:id/:ayah": "/surah/2/255", "juz/:n": "/juz/30", "mushaf/:page?": "/mushaf/50", "adhkar/:slug": "/adhkar/hisn-27", "sunan/:slug": "/sunan/fajr", "duas/:slug": "/duas/distress", "listen/:id": "/listen/123", "hadith/:book": "/hadith/bukhari", "hadith/:book/section/:n": "/hadith/nasai/section/2", "hadith/:book/:number": "/hadith/bukhari/1", "sorah/:id": "/sorah/2" };
const routes = [...read("src/app/App.tsx").matchAll(/<Route path="([^"]+)"/g)].map((m) => m[1]).filter((r) => r !== "*" && !r.startsWith("dev/"));
assert.ok(routes.length > 20, "routes not found in App.tsx");
for (const r of routes) {
  const path = r.includes(":") ? SAMPLE[r] : `/${r}`;
  assert.ok(path, `add a sample address for the new route ${r}`);
  assert.notEqual(answer(path), 404, `${path} is a 404 on the host: add it to scripts/seo-pages.mjs or to vercel.json`);
}
for (const p of ["/nope", "/surah/999", "/surah/2/x", "/juz/31", "/hadith/nope", "/adhkar/nope", "/sunan/nope", "/duas/nope", "/prayer-times/nope"]) assert.equal(answer(p), 404, `${p} should be a 404`);

// City pages carry times built on this machine: right even if its timezone data still has Morocco on GMT+1 (liveZone).
assert.equal(computeTimings(33.588, -7.611, "Africa/Casablanca", { y: 2026, m: 12, d: 21 }, { method: 21, school: 0, latitudeRule: null, tune: {} }).Dhuhr, "12:34", "Casablanca's clock is off");

for (const key of ["title", "description"]) {
  const seen = new Map();
  for (const p of pages) {
    assert.ok(!/undefined|null|\{\{|\(\)/.test(p[key]), `${p.path}: broken ${key}: ${p[key]}`);
    // Two hadiths can open with the same words; titles are always unique.
    if (key === "title") assert.ok(!seen.has(p.title), `same title on ${p.path} and ${seen.get(p.title)}`);
    seen.set(p[key], p.path);
  }
}

// The favicon Google shows: a square PNG over 48px, declared on the home page and really there.
const favicon = /<link rel="icon" type="image\/png"[^>]*href="([^"]+)"/.exec(read("index.html"))?.[1];
assert.ok(favicon, "index.html has no PNG favicon for search results");
const png = readFileSync(new URL(`../public${favicon}`, import.meta.url));
assert.equal(png.toString("latin1", 1, 4), "PNG", `${favicon} is not a PNG`);
assert.ok(png.readUInt32BE(16) === png.readUInt32BE(20) && png.readUInt32BE(16) > 48, `${favicon} must be square and over 48px`);

const dist = new URL("../dist/", import.meta.url);
if (existsSync(new URL("app.html", dist))) {
  const origin = /<loc>(https:\/\/[^/]+)\//.exec(read("dist/sitemap.xml"))[1];
  for (const p of pages) {
    const html = readFileSync(new URL(p.path === "/" ? "index.html" : fileFor(p.path), dist), "utf8");
    assert.equal(html.match(/<h1>/g)?.length, 1, `${p.path}: one h1`);
    assert.equal(html.match(/<link rel="canonical" href="([^"]+)"/)?.[1], `${origin}${p.path}`, `${p.path}: canonical`);
    assert.ok(html.includes(`href="${favicon}"`), `${p.path}: favicon`);
    assert.ok(!html.includes('name="robots"'), `${p.path}: must be indexable`);
    for (const [, ld] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(ld);
    for (const [, href] of html.matchAll(/<a href="([^"]+)"/g)) assert.notEqual(answer(href), 404, `${p.path} links to ${href}, a 404`);
  }
  assert.ok(!read("dist/app.html").includes("canonical\" href"), "the app shell must not name a canonical page");
  assert.ok(read("dist/404.html").includes("noindex"), "404 page must be noindex");
  assert.equal(read("dist/sitemap.xml").match(/<loc>/g).length, pages.length, "sitemap lists every page");
  console.log(`seo ok: ${routes.length} routes answered, ${pages.length} built pages checked`);
} else console.log(`seo ok: ${routes.length} routes answered (run after a build to check the pages too)`);
