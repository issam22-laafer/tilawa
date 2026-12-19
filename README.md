# رحيقنا · Rahiquna

Quran, hadith and prayer times. No sign-up, no ads. Read and listen to the Quran, hadith, prayer
times and adhan, adhkar. Arabic-first (RTL), with English and French. No backend, no account:
everything personal is stored on the device.

The name comes from ﴿يُسْقَوْنَ مِن رَّحِيقٍ مَّخْتُومٍ﴾ (المطففين ٢٥): pure, sealed nectar.

Live: https://rahiquna.com (the old address, tilawa-website.vercel.app, hands visitors and their data over;
see [docs/domain-move.md](docs/domain-move.md)).

> The brand (names, taglines, domain, storage prefix) lives in `src/config/brand.ts`; the logo files are in
> `public/brand/` (from the design kit). `npm run assets` rebuilds the icons, favicon.ico and OG image from them.

Full guide to the app and how it works: [docs/GUIDE.md](docs/GUIDE.md).

## Develop

```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck
npm run build      # outputs dist/ (incl. service worker)

# one-off data builds (output is committed; the app never needs these sources at runtime)
npm run build:quran    # public/data: chapters, juz, 114 surahs, search text — validates 6236 ayahs
npm run build:cities   # public/data/cities.json (GeoNames + Wikidata Arabic names)
npm run check:morocco  # on-device times vs Aladhan method 21, ±1 min, 5 cities × 30 days
npm run assets -- --screenshots http://localhost:4173/   # icons, favicon.ico, OG image, manifest screenshots
```

## Offline

After one visit (or installing), this works with no connection:

| | How |
|---|---|
| App shell, all pages, fonts, icons | precached by `src/sw.ts` (Workbox, `injectManifest`) |
| Whole Quran, surah/juz lists, Basmala rules | `public/data/quran/*.json`, precached |
| Quran text search | Web Worker over `public/data/search/quran-clean.json` |
| Prayer times (any day/month), Hijri, Qibla | computed on the device (adhan-js, `Intl` islamic-umalqura, great-circle bearing) |
| City search, naming a GPS fix | bundled `cities.json` (lazy, cached); Open-Meteo/BigDataCloud only add to it online |
| Adhkar, tasbih, bookmarks, notes, khatma, settings | bundled JSON + localStorage/IndexedDB |
| Adhan while the app is open; reminders when closed | bundled short adhan; 30-day `.ics` with alarms for the phone calendar |
| Translations, Tafsir al-Muyassar | Settings → Offline (alquran.cloud editions → IndexedDB) |
| Recitations | Settings → Offline / reader / reciter page (Cache Storage `rahiquna-audio-v1`, Range requests) |

Precache ≈ 4.4 MB (≈ 193 entries): app JS/CSS, Arabic + Latin font subsets, icons, Quran data
(1.6 MB), search text (0.75 MB), short adhan. Screenshots, the cities list and the full adhan load on demand.

Caching: `rahiquna-data-v1` CacheFirst (on-demand `/data`), `rahiquna-api-v1` StaleWhileRevalidate (tafsir, translations,
word meanings, timings, catalogues; 200 entries / 60 days), NetworkOnly for Open-Meteo, BigDataCloud
and Aladhan, `rahiquna-audio-v1` CacheFirst for downloads only. Updates never auto-reload: a "new version"
line appears and reloads when tapped.

Audio hosts checked for CORS (needed to store full, range-servable responses):
download.quranicaudio.com ✓, everyayah.com ✓, cdn.mp3quran.net ✓ — **cdn.islamic.network ✗**, so
those reciters stream online only. Downloads use plain `fetch` with progress/cancel/retry; the
Background Fetch API is not used.

Web push and scheduled notifications need a server, so the adhan plays only while the app is open
(checked on a Web Worker tick and on tab visibility); the `.ics` export gives system reminders.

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
| api.quran.com v4 | bundled Uthmani text (build time), translations, tafsir, word meanings, timed recitations |
| api.alquran.cloud | search text (build time), Tafsir al-Jalalayn, downloadable translations/Muyassar |
| mp3quran.net | reciter library, full-surah audio |
| cdn.islamic.network, everyayah.com | per-ayah audio for some reciters |
| adhan-js (MIT) | on-device prayer times (Aladhan method ids; Morocco verified against method 21) |
| GeoNames (CC BY 4.0), Wikidata (CC0) | bundled city list and Arabic city names |
| Open-Meteo geocoding, BigDataCloud | city search, place name from GPS |
| hisnmuslim.com API | Hisn al-Muslim chapters |

Bundled: morning/evening adhkar from
[Seen-Arabic/Morning-And-Evening-Adhkar-DB](https://github.com/Seen-Arabic/Morning-And-Evening-Adhkar-DB)
(MIT, `src/data/adhkar/LICENSE-Seen-Arabic.txt`); two CC0 adhan recordings from Wikimedia Commons
(`public/audio/CREDITS.txt`); Amiri Quran font (OFL).

Quran text, adhkar and tafsir are never typed by hand. They always come from the sources above.

## Deploy

Vercel, using `vercel.json`: SPA rewrites, cache headers, permanent redirects
`/sorah/:id → /surah/:id` and `/PrayerTimes → /prayer-times`, and a host-conditioned rewrite that serves
`moved.html` (the data hand-off) on the old host. Domain steps: [docs/domain-move.md](docs/domain-move.md).
