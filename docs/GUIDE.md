# App guide

What the app is, how each part works, and where to find it in the code. For setup commands see the
[README](../README.md).

The product name is not written anywhere in the code. It comes from [`src/config/app.json`](../src/config/app.json)
(Arabic name, Latin name, slug, `siteUrl`). This guide calls it "the app".

---

## 1. What it is

An Arabic-first website for reading and listening to the Quran, prayer times and adhkar, with
English and French as well. It has:

- **No backend, no account and no ads.** Everything personal stays on the device.
- **Installable as an app (PWA).** After one visit it works without internet: the whole Quran,
  prayer times, adhkar, tasbih, bookmarks and notes.
- **Public data only.** It reads public APIs at runtime or uses data bundled at build time.

### Design rules

**Design language: Zellige.** Moroccan glazed tilework: warm paper and ink for reading, and glazed
tiles in each section's colour carrying a faint khatam (8-point star) lattice. Every page opens with
its tile (`PageHeader`), Home is a wall of tiles (next prayer, continue reading, adhkar), the surah
title is a tile frame, and section headings carry a small zellige diamond. Shapes are soft: 20px
cards, 24px tiles and sheets, pill buttons, pill segmented controls (a raised white thumb on a sand
track) and a floating capsule tab bar with a pill behind the active tab. The Quran text itself stays
calm: paper, ink and the gold ornaments.
**Layout.** Desktop and tablets navigate with a fixed side rail on the start edge
(`components/layout/Header.tsx`; 88px icon rail, 256px with labels from 1280px, width in `--rail-w`);
phones keep the floating tab bar. Home is a bento grid: greeting + search, a 2×2 prayer tile with the
five times, continue / adhkar / khatma tiles, tint tiles for quick access, the ayah of the day under a
gold zellige band, then hadith and surahs side by side. Index lists (surahs, juz, chapters, saved…) are
card grids (`.tile-list`) with the number in a khatam star (`.list-num`); destination cards use
`.tint-tile` (section tint, white icon wells).
**Paper and ink stay dominant; each section owns one hue, used only for accents** (active tab, page
icon, chips, badges, progress, links in that section). Full palette and contrast pairs:
[`docs/UI-REFACTOR.md`](UI-REFACTOR.md#3-tokens).

| Section | Hue | Covers |
|---|---|---|
| Quran (+ Listen, primary buttons) | green `--quran` | reader, index, juz, search, reciters |
| Hadith | lapis `--hadith` | books, sections, the Prophet's quoted words |
| Prayer | teal `--prayer` | times, next prayer, calendar, qibla |
| Adhkar | plum `--adhkar` | adhkar, tasbih, memorization mode |
| Library | terracotta `--library` | saved (bookmark markers), notes, history, review, khatma |
| Recitation | gold `--recite*` | **only** what is being recited now (playing ayah, mini-player progress, active reciter) and the ayah-number ornaments |

- **How a page gets its hue:** `data-section="…"` on a container re-points `--accent`, `--accent-tint`
  and `--on-tint` (`<main>` takes it from the URL; tabs, header links, Home cards, More and Settings
  groups set their own). Use `text-accent` / `bg-accent-tint` and the hue follows. Primary buttons use
  `--primary` (always green). Never write a colour in a component: `npm run lint` fails on raw hex.
- **States on an ayah:** playing = gold wash + gold bar on the inline-start edge; bookmarked = a small
  terracotta marker; menu open / deep link = `--surface-2`. They never share a colour.
- **Fonts:**
  - Amiri for headings and surah names
  - Amiri Quran for the Quran text
  - IBM Plex Sans Arabic for the interface
  - Noto Naskh Arabic for tafsir

  All fonts are self-hosted.
- **Where the rules live:** the tokens are CSS variables in [`src/styles/index.css`](../src/styles/index.css),
  mapped into Tailwind (`bg-bg`, `text-ink`, `text-accent`, `bg-recite-wash`…). The status bar, the
  manifest and the icon generator read them from the same file (`scripts/tokens.mjs`).
- **Icons:** used only where words don't fit, at stroke 1.6, never inside a container.
- **Motion:** colour and opacity transitions of 250ms or less.

### Building blocks (use these; don't restyle by hand)

Every page is built from the same pieces. If a page needs something these don't cover, add it here
first rather than writing one-off classes.

| Need | Use | Where |
|---|---|---|
| Page wrapper | `className="page"` (same space under the header everywhere); `page max-w-[760px]` for reading pages, aligned to the start edge, never centred | `styles/index.css` |
| Page title | `PageHeader` (title, `subtitle`, `actions`); a back crumb above it with `BackLink` | `components/ui/Page.tsx` |
| Section heading | `SectionHeader` with `className="mt-12"` (48px between sections); optional "more" link | `components/ui/Page.tsx` |
| Small group label | 13px semibold muted (`Group` title, filter labels) | `components/mobile/Grouped.tsx` |
| Action | `Button` / `buttonClass`: `primary` (one per view), `secondary`, `ghost`, `danger`; sizes `sm`/`md` | `components/ui/Button.tsx` |
| Icon-only action | `IconButton` (aria-label + tooltip) | `components/ui/IconButton.tsx` |
| Navigation in text | `.link` (underlined) with `Fwd` / `BackArrow`; never for actions | `styles/index.css`, `components/ui/Fwd.tsx` |
| Tappable block | `.card` (20px, hairline, surface) | `styles/index.css` |
| Glazed tile | `.hero-surface` (section hue + khatam lattice; tokens re-pointed so anything on it stays readable) and `.hero-well` (frosted icon square) | `styles/index.css` |
| Section icon | `IconBadge` (round, section tint + hue; sizes sm/md/lg): page titles, tiles, rows, category cards | `components/ui/IconBadge.tsx` |
| Search | `SearchField` (filled rounded field, focus ring in the section hue) | `components/ui/SearchField.tsx` |
| Text / number input | `.input` (same filled field) | `styles/index.css` |
| List | `.list-row` (+ `.list-row-link` when the row is a link), `.list-num`, `.list-title`, `.list-meta`, or `ListRow` | `styles/index.css`, `components/ui/Page.tsx` |
| Settings-style menu | `Group` + `Row` (icon, label, value, chevron) | `components/mobile/Grouped.tsx` |
| View tabs | `TAB_LIST` + `TAB` (underline tabs) | `components/ui/tabStyle.ts` |
| Choosing a value | `SegmentedControl` (2–4 options) or `Chip` (filters) | `components/ui/Controls.tsx`, `Chip.tsx` |
| Sticky toolbar | `.sticky-bar` | `styles/index.css` |
| Sheet / dialog | `Sheet` (bottom sheet on phones; `side`/`center`/`bottom` on desktop) | `components/ui/Sheet.tsx` |
| Confirmation | `ConfirmSheet` (Cancel, then the action on the end side; `danger` for destructive) | `components/ui/Sheet.tsx` |
| Menu / popover | `MENU`, `MENU_ITEM`, `MENU_SEPARATOR`, `POPOVER` | `components/ui/menuStyle.ts` |
| Previous / next | `PrevNext` | `components/ui/Page.tsx` |
| Load error | `LoadErrorOrOffline` (offline note, or error + Retry button) | `components/ui/OfflineNote.tsx` |
| Empty state | `EmptyState` | `components/ui/Page.tsx` |

Radii: 8px menu items · 14px inputs · 20px cards and floating panels · 24px tiles and sheets · full for
buttons, chips, segmented controls, search and the tab bar. Every overlay uses the `--backdrop` colour.

---

## 2. Pages

| Route | Page | File |
|---|---|---|
| `/` | Home: date + next prayer, continue reading + adhkar, quick tiles, ayah and hadith of the day, recent surahs | `routes/Home.tsx`, `features/home/*` |
| `/quran` (`?tab=surahs\|juzs\|saved`, `?type=meccan\|medinan`, `?order=revelation`) | Surah and juz index, saved ayahs, search by name or in the Quran text | `routes/QuranIndex.tsx` |
| `/surah/:id` and `/surah/:id/:ayah` | Reader | `routes/Surah.tsx`, `features/quran/reader/*` |
| `/mushaf` and `/mushaf/:page` | The mushaf, page by page (1 to 604) | `routes/Mushaf.tsx`, `features/mushaf/*`, `lib/mushaf.ts` |
| `/juz/:n` | One juz: its surah ranges, start reading, previous/next juz | `routes/Juz.tsx` |
| `/search?q=` | Search page (same results as Ctrl K, plus every ayah-text match) | `routes/Search.tsx`, `features/search/useSearchItems.ts` |
| `/prayer-times` | Today's times, calculation and adhan settings | `routes/PrayerTimes.tsx` |
| `/prayer-times/calendar` | Monthly table, print, .ics and CSV export | `routes/PrayerCalendar.tsx` |
| `/prayer-times/qibla` | Qibla compass | `routes/Qibla.tsx` |
| `/adhkar` and `/adhkar/:slug` | Adhkar categories and the dhikr counter | `routes/Adhkar.tsx`, `routes/AdhkarCategory.tsx` |
| `/sunan` and `/sunan/:slug` | The sunnahs by subject, each with its hadith | `routes/Sunan.tsx`, `routes/SunanCategory.tsx` |
| `/tasbih` | Tasbih counter with daily totals | `routes/Tasbih.tsx` |
| `/library` | Bookmarks, notes, history, favourite reciters, khatma planner | `routes/Library.tsx` |
| `/listen` and `/listen/:id` | Reciter library (mp3quran) and a reciter's surahs | `routes/Listen.tsx`, `routes/ReciterPage.tsx` |
| `/settings` | Language, theme, digits, reading defaults, backup | `routes/Settings.tsx` |
| `/settings/offline` | Offline downloads and storage | `routes/OfflineDownloads.tsx` |
| `/about` | About and data sources | `routes/About.tsx` |
| `/continue` | Redirects to the last-read ayah (PWA shortcut) | `app/App.tsx` |
| `/sorah/:id`, `/PrayerTimes` | Old URLs, which redirect to the new ones | `app/App.tsx`, `vercel.json` |
| anything else | 404 page | `routes/NotFound.tsx` |

Every route except Home is lazy-loaded. The shared layout in `app/Layout.tsx` provides:

- the side rail (desktop) or app bar and tab bar (phones)
- the footer
- the offline line
- the player bar
- the command palette (Ctrl+K)
- the city picker
- toasts
- the update line
- the install dialog
- the adhan scheduler

---

## 3. How each part works

### 3.1 Quran text and reader

- **Where the text comes from.** The whole mushaf is bundled in `public/data/` and precached by the
  service worker. The text is never typed by hand, and the reader never calls an API to show it.
  - `chapters.json`, `juz.json`: metadata.
  - `quran/001.json` … `114.json`: one file per surah. Each ayah holds its `text_uthmani`, page,
    juz, hizb and sajdah. Each file is a few KB to about 150 KB.
  - `search/quran-clean.json`: the text without diacritics, used for search.
- **How the data is built.** The data was produced once by `scripts/build-quran-data.ts` from
  quran.com and alquran.cloud. The script refuses to write anything if:
  - the total isn't 6236 ayahs
  - a surah's count doesn't match `chapters.json`
  - the Basmala is merged into ayah 1 (except in al-Fatiha, where it *is* ayah 1)
- **Words.** Highlighting the word being recited needs the same word positions as quran.com.
  `splitWords()` in `lib/quran-words.ts` rebuilds them from the text: pause marks join the
  neighbouring word. The build script checks this for all 6236 ayahs and stores an explicit word
  list for the 15 ayahs where the rule doesn't apply.
- **Loading.** `lib/quran-local.ts` loads these files. The TanStack Query hooks in
  `lib/api/quran.ts` (`useChapters`, `useChapterVerses`, `useVerse`…) wrap them.
- **Basmala.** It is shown as a separate header for every surah except 1 and 9.
- **Two views.**
  - *Ayah mode*: ayahs separated by rules, with an optional translation under each one.
  - *Mushaf mode*: continuous text with page breaks taken from the word page numbers.
- **Tapping a word** shows its meaning. Word meanings are an online extra
  (`useWordMeanings`), fetched only when needed.
- **Ayah actions** (hover on desktop, the "⋯" menu on touch screens):
  - play from here
  - bookmark
  - note
  - copy with the reference
  - share
  - make an image
  - tafsir

  The full set of icons mounts only for the ayah you are interacting with, which keeps long
  surahs fast.
- **Tafsir drawer.** It offers 7 Arabic tafsirs from quran.com, Jalalayn from alquran.cloud, and
  Ibn Kathir in English. Al-Muyassar is read from a downloaded pack when one exists.
- **Reading settings:**
  - Quran font and size
  - translations (0–2)
  - word-by-word
  - a row that opens memorization mode
  - follow the recitation
  - auto-scroll
  - digits
- **Memorization mode (وضع الحفظ والمراجعة)** — `features/quran/reader/MemoSheet.tsx`, `memo.tsx`.
  Entry points: the eye-off button in the reader toolbar / phone app bar (one tap), "اختبر حفظك من
  هنا" in the ayah menu, the الحفظ tile on Home and row on More (`/continue?memo=1`), and a switch in
  the player sheet. One panel holds:
  - hide style: all · first word · first letters · blur (tap an ayah to reveal it; press and hold or
    the word button reveals word by word)
  - hide while reciting (tasmee'): the recited ayah stays hidden and is revealed once recited
  - repeat ayah / range with a pause between repeats (`features/player/RepeatControls.tsx`, shared
    with the player sheet)
  - self-check "أتقنتها / تحتاج مراجعة" under each revealed ayah, saved per ayah; "needs review" ayahs
    are listed in Library → للمراجعة
  The state shows as a plum "وضع الحفظ ×" chip with a one-tap exit. Settings persist (`useSettings`:
  `hideText`, `memoStyle`, `memoHideWhileReciting`, `memoSelfCheck`).
- **Riwayah (رواية المصحف)** — Hafs or Warsh, in Settings › Reading and in the reader's display panel (`riwaya`).
  - `WarshView.tsx` shows the Warsh text ayah by ayah or continuous, with its own ayah numbers and pages. Tafsir, ayah
    image, copy, notes, translations, memorization, listening and downloads all work in it.
  - Tafsir and translations come by Hafs number. `warshGroup()` in `lib/warsh-place.ts` finds the Hafs ayahs a Warsh ayah
    covers; the tafsir panel names the Hafs number when it differs.
  - Listening: 11 complete Warsh recordings (`WARSH` in `features/player/reciters.ts`) follow the ayah, with mp3quran's
    timings (`fetchReadTimings`). The Warsh reciter is remembered apart from the Hafs one (`warshReciterId`).
  - Faulty recordings, for every riwayah: some files of islamic.network and everyayah.com are cut short or go on into the
    next ayah. `WHOLE` (another folder has it whole) and `JOINED` (the next ayah is not played again) in
    `features/player/reciters.ts` hold them; the extension has its own list, `FAULTY` in `extension/reciters.js`.
  - Hafs only: tasmee' by voice, review sessions, word meanings, tajweed colours, word highlighting and search.
  - Links, bookmarks and the last place read keep the Hafs numbers in both, so changing the riwayah loses nothing.
    `lib/warsh.ts` gives the Warsh ayah for a Hafs one: `/surah/2/255` opens Warsh 253.
  - Text and font: King Fahd Complex, version 10. Built once by `scripts/build-warsh-data.ts` into
    `public/data/warsh-10b.json`; `scripts/check-warsh.ts` fails if a letter changes. A new version needs a new file name
    (the service worker keeps `/data` files for good).
- **Tasmee' by voice (سمّع بصوتك)** — `features/recite/`, built on Tilawa (tilawa.dev, MIT, `@tilawa/core`).
  The reader recites into the microphone; each word shows as it is said, and words left out, changed or skipped are
  marked at once, and named in the bar; the list opens by itself at the end. Entry points: the microphone in the search
  fields (home on large screens, Quran index, search page, search palette), in the reading toolbar (the ⋯ menu on
  phones), the big button of the memorization panel, and "سمّع بصوتك من هنا" in the ayah menu.
  - **Any surah:** from a search field, or when another surah than the open one is recited, the surah is recognised and
    its page opens at that ayah (`recitation.ts`; `ReciteBar.tsx` is on every page).
  - **Two marks:** red (`.recite-mistake`) for a mistake, amber (`.recite-doubt`) for "check this word", when the engine
    heard something else but isn't sure. Changed words are often amber.
  - **Pronunciation notes** (`reciteSounds`, off by default): vowels, letters, shadda, madd, ghunna, qalqalah, always
    amber. Off because expert reciters got about one needless note a minute.
  - The first time it downloads about 40 MB of models from tilawa.dev (cache `rahiquna-recite-v1`), and the page keeps
    the code that runs them (`rahiquna-recite-code-v1`); then it works offline. Both are removed in Settings › Offline.
  - All of it runs on the device: no audio and no usage counts are sent (`telemetry: false`).
  - Hafs only; not for fast recitation or children's voices; it checks tajweed only with the notes on, and it can be wrong.
  - `logic.ts` turns the engine's events into what is shown (tested by `scripts/check-recite.ts`, which also checks that
    Tilawa and the reader split all 6,236 ayahs into the same words: run it after updating either).
- **Keyboard:**
  - ←/→ for previous/next surah
  - J/K for next/previous ayah
  - Space to play or pause
  - B to bookmark
  - T to open the tafsir
- **Last read.** The ayah at the top of the screen is saved automatically, together with the
  furthest point reached in each surah. The index shows that progress as "٤٥ / ١١٠".
- **Rendering.** The first 30 ayahs render at once and the rest render in idle time.

### 3.2 Search

- **Surah search** (index and palette) matches names with diacritics stripped and letters
  normalised (أ/إ/آ→ا, ة→ه, ى→ي), plus transliterations and numbers. The normalisation is in
  `lib/arabic-normalize.ts`.
- **Search in the Quran text** runs in a Web Worker (`workers/search.worker.ts`) over the bundled
  clean text. It is a normalised substring scan, so that "الصبر" also finds "بالصبر". It works
  offline.
- **Command palette (Ctrl+K).** You can type a surah, a juz, a reference like `2:255`, a word from
  the Quran, or a page name.
- **Search field.** All search inputs use `components/ui/SearchField.tsx`: an underline, a search
  icon and a clear button. Escape clears the text before it closes a dialog.

### 3.3 Audio player

One `<audio>` element serves the whole app (`features/player/engine.ts`). Its UI state comes only
from the element's own events. The bar appears only while something is loaded.

There are three ways to play, defined in `features/player/reciters.ts`:

| Engine | Source | Highlights |
|---|---|---|
| `segments` | quran.com: one file per surah plus timings for each ayah and word | ayah and word |
| `ayah` | one file per ayah (islamic.network, everyayah) | ayah |
| `surah` | mp3quran.net, one file per surah | none |

- **Controls:**
  - previous/next ayah and surah
  - seek
  - speed 0.75–1.5×
  - repeat each ayah N times, or a range N times
  - sleep timer
  - volume
  - continue into the next surah
  - queue
- **Media Session.** Lock-screen and headphone controls work.
- **Preloading.** Only the current file plays, and only the next ayah file is preloaded, never a
  whole surah's worth.
- **Reciter picker.** It holds a curated, de-duplicated list with Arabic names, plus the mp3quran
  catalogue. You can mark favourites.
- **Offline.** Downloaded surahs play from the device, with seeking. Their timings are saved with
  them, so highlighting still works. A surah that isn't downloaded says it needs internet.

### 3.4 Prayer times

- **Calculation.** Times are computed **on the device** with the
  [adhan](https://github.com/batoulapps/adhan-js) library (`lib/prayer/calc.ts`), so they work
  offline for any day.
- **Method by country.** The method is chosen automatically from the country
  (`lib/prayer/methods.ts`), and you can override it. Morocco uses 19°/17° with Dhuhr and Maghrib
  +5 min.
- **Asr** uses the same formula as Aladhan, so the times agree with official tables.
- **Morocco check.** `npm run check:morocco` compares 30 days in 5 Moroccan cities against
  Aladhan's method 21. Every prayer must be within ±1 minute.
- **Settings:**
  - Asr school
  - high-latitude rule
  - offsets in minutes for each prayer
  - Hijri date adjustment of ±2 days
  - 12 or 24-hour clock
- **Location.** One stored place serves the whole app (`features/prayer/locationStore.ts`). A
  manual choice is never replaced by GPS.
  - *City search*: the bundled `public/data/cities.json` (6,555 cities with Arabic names) works
    offline, and Open-Meteo adds results when online.
  - *GPS*: the place is named by BigDataCloud when online, or by the nearest bundled city when
    offline.
- **Hijri date.** `Intl` with the Umm al-Qura calendar.
- **Qibla.** A great-circle bearing to the Kaaba. On phones there is a compass
  (DeviceOrientation, which asks for permission on iOS).
- **Adhan** (`features/prayer/AdhanScheduler.tsx`). It plays only **while the app is open**,
  because web push needs a server. A Web Worker tick and a re-check when the tab becomes visible
  keep it on time. For reminders while the app is closed, "add to calendar" exports 30 days as an
  .ics file with an alarm for each prayer, which the phone's calendar then fires.

### 3.5 Adhkar and tasbih

- **Morning and evening** adhkar are bundled from the MIT-licensed
  Seen-Arabic dataset, with their hadith sources (`src/data/adhkar/`).
- **Hisn al-Muslim** chapters come from the public hisnmuslim.com API. They are cached once opened.
- **Counters.** You tap the counter under each dhikr. The count turns green when complete and the
  page moves on to the next dhikr. Progress resets every day.
- **Tasbih** has presets, custom dhikr and a history of daily totals.
- **Sunnahs** (`/sunan`): the hadiths come from the six books in fawazahmed0/hadith-api (public domain). The four Sunan
  give only hadiths that Al-Albani graded sahih or hasan; where another grader called one weak, the card says so. Five are
  from other books, with their source.

### 3.6 Library and khatma

- **Bookmarks** can be sorted into collections.
- **Notes** are attached to ayahs and are searchable.
- **History** lists recent reading, and favourite reciters are kept here too.
- **Khatma planner** (`features/library/khatma.ts`):
  - Choose a target date.
  - The 604 pages are spread over the remaining days to give each day's wird.
  - You can mark today done, see your streak, and use "continue" to jump to the exact page start.

### 3.7 Settings and data

- **Panel and page.** The header gear opens a quick panel; `/settings` has everything.
- **Digits.** Arabic-Indic (٠١٢٣) or Western (0123). The default follows the language.
- **Backup.** Export and import a JSON backup of all saved data.
- **Clear data.** "Clear all data" wipes local storage, IndexedDB and caches.

### 3.8 Offline and installing (PWA)

- **Service worker** (`src/sw.ts`, Workbox with `injectManifest`):

  | What | Strategy |
  |---|---|
  | App shell, JS/CSS, fonts, icons, Quran data, search text, default adhan | precache (about 4.3 MB) |
  | Navigations | `index.html`, so deep links open offline |
  | Other `/data` files (cities) | `data-v1`, CacheFirst |
  | Tafsir, translations, word meanings, timings, catalogues | `api-v1`, StaleWhileRevalidate, 200 entries / 60 days |
  | Open-Meteo, BigDataCloud, Aladhan | network only |
  | Downloaded audio | `audio-v1`, CacheFirst with Range requests (seeking works) |

- **Downloads** (`lib/offline.ts`, Settings → Offline). Each item shows progress, cancel, retry and
  delete. The app asks the browser to keep this storage from being cleared automatically, and
  shows how much space is used.
  - *Translations and Tafsir al-Muyassar*: one request each, stored in IndexedDB.
  - *Recitations*: a single surah, or the whole mushaf with its size shown first. Only hosts
    that allow CORS can be downloaded; cdn.islamic.network reciters stream online only.
- **Updates.** The app never reloads by itself. A quiet "new version" line appears, and tapping it
  updates.
- **Install** (`features/pwa/*`). The install icon in the header, and the links in the menu, footer
  and settings, open the app's own dialog. "Install" then hands over to the browser's final
  confirmation. On browsers with no install prompt (iPhone/iPad, Safari on Mac, Firefox), the
  dialog shows that browser's steps.
- **Offline line.** When the device is offline, a line under the header says so. Anything that
  needs the network explains it inline instead of loading forever.

### 3.9 Languages and direction

- **Languages.** Arabic (default, RTL), English and French (LTR). The strings are in
  `src/lib/i18n/{ar,en,fr}.json`.
- **Loading.** Arabic ships with the app, and English and French load when selected.
- **Before first paint.** An inline script in `index.html` sets `lang`, `dir` and the theme, so the
  wrong theme never flashes.
- **Radix.** The Radix components get the reading direction through `DirectionProvider`.

---

## 4. Data on the device

Everything personal is saved in the browser. Nothing is sent anywhere.

| Key (localStorage, Zustand persist) | Contents |
|---|---|
| `<slug>-settings` | language, theme, digits, clock, Quran font and size, translations, tafsir, reader mode |
| `<slug>-location` | current place and recent places |
| `<slug>-prayer` | method, school, offsets, Hijri adjustment, adhan settings |
| `<slug>-library` | last read, progress, history, bookmarks, collections, notes, favourite reciters |
| `<slug>-khatma` | khatma plan |
| `<slug>-adhkar`, `<slug>-tasbih` | today's dhikr counts, tasbih counts and history |
| `<slug>-player` | reciter, speed, volume, continue-to-next |
| `<slug>-downloads` | list of downloaded items |
| `<slug>-pwa` | whether the iOS install hint was dismissed |

Other storage:

- **IndexedDB:** the query cache (so content seen online opens instantly), downloaded text packs,
  and saved recitation timings.
- **Cache Storage:** the service-worker caches listed above.

The storage prefix is `rahiquna` (`src/config/brand.ts`): localStorage `rahiquna-<store>`, IndexedDB
`rahiquna-db`, caches `rahiquna-*-v1`. The older `rahiqna-*` and `tilawa-*` keys (and the `rahiqna-db` database and `rahiqna-*` caches) are moved once on start (`src/lib/storage.ts`,
guarded by `rahiquna:migrated-v1`), and old backups (`app: "rahiqna"` or `"tilawa"`) still import. Changing the prefix again
needs the same kind of migration, or users would lose their data.

---

## 5. Code map

```
src/
  app/           App.tsx (routes, theme/lang, scroll memory), Layout.tsx (shell)
  routes/        one file per page
  features/
    home/        hero, prayer row, continue/adhkar columns, index
    quran/       index rows, saved list, reader/ (ayah block, mushaf, popover, tafsir, notes, settings)
    player/      engine, store, reciters, downloads, bar, sheet, picker
    prayer/      location, settings, calculation UI, adhan scheduler, city dialog
    adhkar/      data loading and day counters
    sunan/       sunnahs by subject, card, sunnah of the day
    library/     bookmarks/notes store, khatma
    settings/    settings store, backup
    image/       ayah image generator (canvas)
    pwa/         install dialog, update and install lines
  components/    header, footer, command palette, ui/ (IconButton, Sheet, SearchField, Controls, Toast…)
  lib/
    api/         quran, prayer, mp3quran, geocode clients
    prayer/      calc (adhan-js), methods, ics
    quran-local.ts, quran-words.ts, cities.ts, offline.ts, format.ts, i18n/
  workers/       search.worker.ts, clock.worker.ts
  config/        app.json (name, slug, site URL)
  sw.ts          service worker
public/
  data/          bundled Quran, search text, cities
  audio/         default adhans (CC0)
  icons/, screenshots/, fonts/
scripts/         build-quran-data, build-cities, check-morocco-method, generate-assets
```

---

## 6. Everyday tasks

| Task | How |
|---|---|
| Run locally | `npm install`, then `npm run dev` |
| Check types | `npm run typecheck` |
| Production build | `npm run build` (output in `dist/`, service worker included) |
| Rename the app | edit `src/config/app.json`, run `npm run assets`, update brand wording in the i18n files, and migrate the storage keys (§4) |
| Change the domain | `siteUrl` in `app.json`, or `VITE_SITE_URL` at build time (sitemap, canonical, OG) |
| Rebuild the Quran data | `npm run build:quran` (validates before writing) |
| Rebuild the cities list | `npm run build:cities` |
| Verify Morocco times | `npm run check:morocco [year] [month]` |
| Add a UI string | add the key to `ar.json`, `en.json` and `fr.json` |
| Add a reciter | add it to `CURATED` in `features/player/reciters.ts` |

### Deploying

The app is hosted on Vercel and configured by `vercel.json`:

- SPA rewrites and cache headers
- permanent redirects for the old URLs

Builds use Node 22, set by `engines` in `package.json`, because Vite 7 fails on Node 18. Only the
website project should be connected. The old `server` project no longer has a folder.

---

## 7. Known limits

- **Adhan.** It sounds only while the app is open. Use the calendar export for reminders when the
  app is closed.
- **Installing.** iPhone/iPad, Safari on Mac and Firefox have no one-tap install, so the dialog
  shows manual steps.
- **Downloads.** Reciters hosted on cdn.islamic.network can't be downloaded, because that host
  sends no CORS headers.
- **Online-only features:** word meanings, other tafsirs, quran.com translations and the reciter
  catalogue. Each is cached once viewed.
- **Fonts.** The Quran text uses Amiri Quran, not the KFGQPC font.
