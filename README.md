# تلاوة · Tilawa

Read and listen to the Quran, prayer times, adhkar. Arabic-first (RTL), with English and French.
No backend, no account: everything personal is stored on the device.

Live: https://tilawa-website.vercel.app

## Develop

```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck
npm run build      # outputs dist/ (incl. service worker)
```

## Stack

Vite · React 19 · TypeScript · React Router · Tailwind v4 (colours are CSS variables, see
`src/styles/index.css`) · TanStack Query (persisted to IndexedDB) · Zustand (persisted to
localStorage) · i18next · Radix primitives · lucide-react · vite-plugin-pwa (custom `src/sw.ts`).

```
src/
  app/          App routes, layout
  routes/       one file per page (code-split)
  features/     quran/reader, player, prayer, adhkar, library, settings, image, home
  components/   header/footer, command palette, ui primitives
  lib/          api clients, i18n, formatting, Arabic normalisation, offline downloads
  data/         ayah-of-the-day keys, bundled adhkar (MIT)
```

## Data sources (all public, called from the browser)

| Source | Used for |
|---|---|
| api.quran.com v4 | surah list, Uthmani text with words, translations, tafsir, timed recitations |
| api.alquran.cloud | text search, Tafsir al-Jalalayn |
| mp3quran.net | reciter library, full-surah audio |
| cdn.islamic.network, everyayah.com | per-ayah audio for some reciters |
| api.aladhan.com | prayer times, monthly calendar (method chosen by country) |
| Open-Meteo geocoding, BigDataCloud | city search, place name from GPS |
| hisnmuslim.com API | Hisn al-Muslim chapters |

Bundled: morning/evening adhkar from
[Seen-Arabic/Morning-And-Evening-Adhkar-DB](https://github.com/Seen-Arabic/Morning-And-Evening-Adhkar-DB)
(MIT, `src/data/adhkar/LICENSE-Seen-Arabic.txt`); two CC0 adhan recordings from Wikimedia Commons
(`public/audio/CREDITS.txt`); Amiri Quran font (OFL).

Quran text, adhkar and tafsir are never typed by hand. They always come from the sources above.

## Deploy

Vercel, using `vercel.json`: SPA rewrites, cache headers, and permanent redirects
`/sorah/:id → /surah/:id` and `/PrayerTimes → /prayer-times`.
