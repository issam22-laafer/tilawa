#!/usr/bin/env -S node --experimental-strip-types
/**
 * One-off build of public/data/cities.json for offline city search and naming GPS positions.
 * Source: GeoNames cities5000 (CC BY 4.0, https://www.geonames.org) — Moroccan places with
 * population ≥ 5,000 plus world cities ≥ 100,000, each with its IANA timezone. Arabic names come from
 * Wikidata labels (matched by GeoNames id, CC0); GeoNames' own Arabic alternate names are the fallback.
 *
 *   node --experimental-strip-types scripts/build-cities.ts
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(new URL("../public/data/cities.json", import.meta.url));
const dir = mkdtempSync(join(tmpdir(), "geonames-"));
const zip = join(dir, "cities5000.zip");

const res = await fetch("https://download.geonames.org/export/dump/cities5000.zip");
if (!res.ok) throw new Error(`GeoNames HTTP ${res.status}`);
writeFileSync(zip, Buffer.from(await res.arrayBuffer()));
execFileSync("unzip", ["-o", "-q", zip, "-d", dir]);

const ARABIC = /[ء-ي]/;
const PERSIAN = /[پچژگکیۀ]/; // prefer Arabic spellings over Persian/Urdu ones

const tzs: string[] = [];
const tzIndex = new Map<string, number>();
type Row = [string, string, string, number, number, number]; // [latin, arabic, cc, lat, lng, tzIdx]
const rows: { r: Row; pop: number; id: string }[] = [];

for (const line of readFileSync(join(dir, "cities5000.txt"), "utf8").split("\n")) {
  if (!line) continue;
  const f = line.split("\t");
  const [id, name, alt, lat, lng, cc] = [f[0], f[1], f[3], f[4], f[5], f[8]];
  const pop = Number(f[14]);
  const tz = f[17];
  if (!tz || !(cc === "MA" ? pop >= 5000 : pop >= 100000)) continue;
  const arabic = (alt ?? "").split(",").find((a) => ARABIC.test(a) && !PERSIAN.test(a)) ?? "";
  if (!tzIndex.has(tz)) {
    tzIndex.set(tz, tzs.length);
    tzs.push(tz);
  }
  rows.push({ id, r: [name, arabic, cc, +Number(lat).toFixed(3), +Number(lng).toFixed(3), tzIndex.get(tz)!], pop });
}

// Official Arabic labels from Wikidata, in batches.
const labels = new Map<string, string>();
for (let i = 0; i < rows.length; i += 300) {
  const ids = rows.slice(i, i + 300).map((x) => `"${x.id}"`).join(" ");
  const query = `SELECT ?gid ?l WHERE { VALUES ?gid { ${ids} } ?item wdt:P1566 ?gid ; rdfs:label ?l . FILTER(LANG(?l) = "ar") }`;
  for (let attempt = 1; ; attempt++) {
    const r = await fetch(`https://query.wikidata.org/sparql?query=${encodeURIComponent(query)}`, {
      headers: { accept: "application/sparql-results+json", "user-agent": "quran-pwa-build-script/1.0" },
    });
    if (r.ok) {
      const d = (await r.json()) as { results: { bindings: { gid: { value: string }; l: { value: string } }[] } };
      for (const b of d.results.bindings) if (!labels.has(b.gid.value)) labels.set(b.gid.value, b.l.value);
      break;
    }
    if (attempt >= 4) throw new Error(`Wikidata HTTP ${r.status}`);
    await new Promise((res) => setTimeout(res, 3000 * attempt));
  }
  process.stdout.write(`\rWikidata ${Math.min(i + 300, rows.length)}/${rows.length}`);
}
console.log();
for (const x of rows) {
  const l = labels.get(x.id);
  if (l && !PERSIAN.test(l)) x.r[1] = l;
}

// Moroccan names the sources lack or misspell ("تنجه" for Tangier made a search for "طنجة" find nothing).
const FIXES: Record<string, string> = {
  "Tangier": "طنجة",
  "Berrechid": "برشيد",
  "Al Fqih Ben Çalah": "الفقيه بن صالح",
  "El Kelaa des Srarhna": "قلعة السراغنة",
  "Ben Guerir": "بن جرير",
  "Figuig": "فجيج",
};
for (const x of rows) if (x.r[2] === "MA" && FIXES[x.r[0]]) x.r[1] = FIXES[x.r[0]];

// Larger cities first, so a plain substring search ranks them ahead of small namesakes.
rows.sort((a, b) => b.pop - a.pop);
const out = JSON.stringify({ source: "GeoNames (CC BY 4.0)", tz: tzs, cities: rows.map((x) => x.r) });
writeFileSync(OUT, out);
const ma = rows.filter((x) => x.r[2] === "MA").length;
console.log(`✓ ${rows.length} cities (${ma} in Morocco, ${rows.filter((x) => x.r[1]).length} with Arabic names), ${(out.length / 1024).toFixed(0)} KB`);
if (out.length > 1.5 * 1024 * 1024) throw new Error("cities.json exceeds 1.5 MB");
