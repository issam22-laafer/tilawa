#!/usr/bin/env node
/**
 * Tells Bing (whose index ChatGPT search and Copilot also draw on), Yandex and others which pages changed: npm run indexnow,
 * after a deploy that changed pages. Reads the live sitemap. Google doesn't take part; it uses the sitemap (docs/SEO.md).
 * The key isn't a secret: it proves ownership by being served at /{key}.txt (public/).
 */
const KEY = "0ff594204dd999fac0ea33bed3e96511";
const SITE = (process.env.VITE_SITE_URL || "https://www.rahiquna.com").replace(/\/$/, "");

const xml = await fetch(`${SITE}/sitemap.xml`).then((r) => (r.ok ? r.text() : Promise.reject(new Error(`sitemap: ${r.status}`))));
const served = await fetch(`${SITE}/${KEY}.txt`).then((r) => r.text());
if (served.trim() !== KEY) throw new Error(`${SITE}/${KEY}.txt isn't live yet: deploy first`);
const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList }),
});
console.log(`IndexNow: ${res.status} ${res.statusText} for ${urlList.length} pages`);
if (!res.ok) process.exit(1);
