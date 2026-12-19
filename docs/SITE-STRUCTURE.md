# رحيقنا · Rahiquna: site structure, paths and routes

How the website is organised: the two layouts, the navigation, every URL (with its parameters and
the file that renders it), redirects and the source folders.

Sources of truth, if this file and the code ever disagree:

| What | File |
|---|---|
| Route table | `src/app/App.tsx` |
| Navigation (sections, tabs, extras, back rule) | `src/components/layout/nav.ts` |
| Server redirects and rewrites | `vercel.json` |
| PWA shortcuts | `vite.config.js` (manifest `shortcuts`) |

---

## 1. Layouts

Every page renders inside `src/app/Layout.tsx`, which chooses one of two shells:

| Shell | When | Navigation | File |
|---|---|---|---|
| **Phone app shell** | width < 768px, or a phone in landscape | top app bar (back button, title, actions) + full-width five-tab bar at the bottom | `src/components/mobile/MobileShell.tsx` |
| **Desktop / tablet** | everything else | fixed side rail on the start edge (right in Arabic). 88px icons with short labels; 256px with full labels from 1280px wide | `src/components/layout/Header.tsx` |

Both shells provide the offline line, the mini player, the Ctrl K command palette, the city picker,
toasts, the update and install prompts, and the adhan scheduler. Only desktop shows the footer
(`src/components/layout/Footer.tsx`).

`<main>` gets `data-section="…"` from the URL, so each page takes its section's colour:

| Section | Colour |
|---|---|
| quran, listen | green |
| prayer | teal |
| adhkar | plum |
| hadith | lapis |
| library | terracotta |

---

## 2. Navigation map

```
Rahiquna
├── Home                               /
├── Quran (القرآن الكريم)               /quran
│   ├── Surah reader                   /surah/:id[/:ayah]
│   ├── Juz                            /juz/:n
│   └── Search                         /search?q=
├── Prayer times (مواقيت الصلاة)        /prayer-times
│   ├── Monthly calendar               /prayer-times/calendar
│   └── Qibla                          /prayer-times/qibla
├── Adhkar (الأذكار)                    /adhkar
│   ├── Category / dhikr counter       /adhkar/:slug
│   └── Tasbih                         /tasbih
├── Listen (الاستماع)                   /listen
│   └── Reciter                        /listen/:id
├── Hadith (الأحاديث النبوية)           /hadith
│   ├── Book                           /hadith/:book
│   ├── Book section (chapter)         /hadith/:book/section/:n
│   └── One hadith                     /hadith/:book/:number
├── Library (مكتبتي)                    /library?tab=
├── More (phones only)                 /more
├── Settings                           /settings
│   └── Offline downloads              /settings/offline
└── About                              /about
```

### Where each destination appears

| Destination | Desktop rail | Phone tab bar | Phone "More" page | Home |
|---|---|---|---|---|
| Home | ✓ | ✓ (tab 1) | | |
| Quran | ✓ | ✓ (tab 2) | | continue tile |
| Prayer times | ✓ | ✓ (tab 3) | | prayer tile |
| Adhkar | ✓ | ✓ (tab 4) | | adhkar tile |
| Hadith | ✓ | under More | ✓ | hadith of the day |
| Listen | ✓ | under More (tab 5) | ✓ | quick tile |
| Library | ✓ | under More | ✓ (saved, notes, history) | quick tile |
| Memorization (`/continue?memo=1`) | ✓ wide screens | | ✓ | quick tile |
| Tasbih | ✓ wide screens | | ✓ | quick tile |
| Qibla | ✓ wide screens | | ✓ | quick tile |
| Khatma (`/library?tab=khatma`) | ✓ wide screens | | ✓ | khatma tile (desktop), quick tile (phone) |
| Downloads | | | ✓ | |
| Settings | gear button (quick panel, links to `/settings`) | app bar gear on Home | ✓ | |
| About | footer | | ✓ | |
| Search | rail button (Ctrl K) | app bar magnifier | | search box |

### Which phone tab is active

The tab comes from the pathname alone (`tabOf()` in `nav.ts`):

| Tab | Paths |
|---|---|
| Home | `/` |
| Quran | `/quran`, `/surah/*`, `/juz/*`, `/search` |
| Prayer | `/prayer-times/*` |
| Adhkar | `/adhkar/*`, `/tasbih` |
| More | `/more`, `/settings/*`, `/about`, `/listen/*`, `/library`, `/hadith/*` |
| none | 404 |

### Back rule

Back goes to the previous in-app page. When there is none (a link opened in a new tab), it goes to
the page's parent and replaces the history entry (`useGoBack()` / `parentOf()`):

| From | Parent |
|---|---|
| `/surah/:id[/:ayah]` | `/quran` |
| `/juz/:n` | `/quran?tab=juzs` |
| `/tasbih` | `/adhkar` |
| `/search` | `/` |
| `/library`, `/settings`, `/about`, `/listen`, `/hadith` | `/more` |
| `/hadith/:book/:number`, `/hadith/:book/section/:n` | `/hadith/:book` |
| anything else | one path segment up (`/listen/7` → `/listen`, `/prayer-times/qibla` → `/prayer-times`) |

---

## 3. Routes

All routes except Home are lazy-loaded. Paths are relative to the site root.

### Home

| Path | Page | File |
|---|---|---|
| `/` | Greeting and search box. Tile grid: next prayer with countdown and the five times, continue reading, adhkar of the moment, khatma (desktop). Then quick-access tiles, the ayah of the day, the hadith of the day and popular or recent surahs. | `src/routes/Home.tsx`, `src/features/home/*` |

### Quran

| Path | Page | Parameters | File |
|---|---|---|---|
| `/quran` | Surah index, juz index, saved ayahs; search by surah name or number | `?tab=surahs` (default) \| `juzs` \| `saved` (`juz` accepted as an alias)<br>`?type=meccan` \| `medinan`<br>`?order=revelation` \| `length` \| `length-asc`<br>`?mode=text&q=…` (old link: redirects to `/search?q=…`) | `src/routes/QuranIndex.tsx` |
| `/surah/:id` | Reader, from the start of surah `:id` (1–114) | `?memo=1` opens memorization mode with its panel<br>`?tafsir=1` opens the tafsir; `?tafsir=<id>` also selects that tafsir source | `src/routes/Surah.tsx`, `src/features/quran/reader/*` |
| `/surah/:id/:ayah` | Reader, scrolled to and highlighting ayah `:ayah` | same as above | same |
| `/juz/:n` | One juz (1–30): the surah ranges it covers, start reading, previous/next juz | — | `src/routes/Juz.tsx` |
| `/search` | Search: surah names, references like `2:255`, and words in the Quran text | `?q=<query>` | `src/routes/Search.tsx`, `src/features/search/*` |

### Prayer

| Path | Page | Parameters | File |
|---|---|---|---|
| `/prayer-times` | Today's times, next prayer, location, calculation method, adhan settings, tools | `#calc` opens the calculation settings<br>`#adhan` scrolls to the adhan settings | `src/routes/PrayerTimes.tsx`, `src/features/prayer/*` |
| `/prayer-times/calendar` | Monthly table with print, .ics and CSV export | — | `src/routes/PrayerCalendar.tsx` |
| `/prayer-times/qibla` | Qibla compass | — | `src/routes/Qibla.tsx` |

### Adhkar

| Path | Page | Parameters | File |
|---|---|---|---|
| `/adhkar` | Main categories, tasbih card, and every Hisn al-Muslim chapter (searchable) | — | `src/routes/Adhkar.tsx` |
| `/adhkar/:slug` | One category with a counter per dhikr; progress is saved per day | `:slug` = `morning`, `evening`, `after-prayer`, `sleep`, `waking`, or `hisn-<chapter id>` (e.g. `hisn-27`) | `src/routes/AdhkarCategory.tsx`, `src/features/adhkar/*` |
| `/tasbih` | Tasbih counter with presets and daily totals | — | `src/routes/Tasbih.tsx` |

### Listen

| Path | Page | File |
|---|---|---|
| `/listen` | Reciter library (mp3quran) with filters; optional `?riwayah=<id>`, `?style=murattal\|mujawwad\|muallim`, `?full=1`, `?sort=az` | `src/routes/Listen.tsx` |
| `/listen/:id` | One reciter: details, every surah to play or download | `src/routes/ReciterPage.tsx` |

### Hadith

| Path | Page | Parameters | File |
|---|---|---|---|
| `/hadith` | Hadith of the day and the list of books | — | `src/routes/HadithHome.tsx` |
| `/hadith/:book` | One book: its sections, or its hadiths for the short books | `:book` = book key, e.g. `nawawi`, `bukhari` | `src/routes/HadithBook.tsx` |
| `/hadith/:book/section/:n` | One section (chapter) of a book | `?h=<number>` scrolls to and highlights that hadith | `src/routes/HadithSection.tsx` |
| `/hadith/:book/:number` | One hadith with previous/next | — | `src/routes/HadithItem.tsx`, `src/features/hadith/*` |

The six-book collections load from the hadith API. The 40-hadith books (Nawawi, Qudsi, Dehlawi) are
bundled and work offline.

### Library, app pages

| Path | Page | Parameters | File |
|---|---|---|---|
| `/library` | Personal data, stored on the device only | `?tab=saved` (default) \| `notes` \| `history` \| `reciters` \| `review` \| `khatma` | `src/routes/Library.tsx`, `src/features/library/*` |
| `/more` | Phone "More" tab: destination tiles, then the app pages | — | `src/routes/More.tsx` |
| `/settings` | Every setting, in groups: appearance, reading, listening, prayer, data, app | `#appearance`, `#reading`, `#listening`, `#prayer`, `#data`, `#app` | `src/routes/Settings.tsx` |
| `/settings/offline` | Offline downloads and storage use | — | `src/routes/OfflineDownloads.tsx` |
| `/about` | About, privacy, data sources | — | `src/routes/About.tsx` |
| any other path | 404 page | — | `src/routes/NotFound.tsx` |

---

## 4. Redirects, shortcuts and server rules

| URL | Goes to | Handled in |
|---|---|---|
| `/continue` | the last-read ayah `/surah/:id/:ayah`, or `/surah/1`; keeps the query (e.g. `?memo=1`) | `src/app/App.tsx` |
| `/sorah/:id` (old) | `/surah/:id`, permanent | `vercel.json` (301) and `App.tsx` |
| `/PrayerTimes` (old) | `/prayer-times`, permanent | `vercel.json` (301) and `App.tsx` |
| `/quran?mode=text&q=…` (old) | `/search?q=…` | `src/routes/QuranIndex.tsx` |
| `/quran?tab=juz` | treated as `?tab=juzs` | `src/routes/QuranIndex.tsx` |
| any path on `tilawa-website.vercel.app` (old host) | `moved.html`: carries the visitor's data to `https://rahiquna.com{same path}` in `#transfer=…`, or offers a backup file | `vercel.json` (host rewrite), `moved.html`, `src/lib/storage.ts` |
| `#transfer=<payload>` on any page | merged into this device's data, fragment removed, toast shown | `src/lib/storage.ts` (`receiveTransfer`), `src/main.tsx` |

**PWA shortcuts** (long-press on the installed app icon): `/quran`, `/prayer-times`, `/adhkar`, `/continue`, `/tasbih`.

**Development builds only:** `/dev/ui` shows the component gallery (`src/dev/Gallery.tsx`); it is not a production route.

**Vercel:**
- Every path is rewritten to `index.html` (client-side routing).
- `/sw.js` is never cached.
- `/assets/*` and `/fonts/*` are cached for a year (immutable).

**Scroll behaviour:**
- New pages start at the top.
- Back and Forward return to the previous scroll position.
- Switching phone tabs returns to where that tab was left.
- Links with an ayah or hash scroll to their target below the bars.

---

## 5. Deep-link examples

| Link | Opens |
|---|---|
| `/surah/2/255` | Ayat al-Kursi, highlighted |
| `/surah/18?memo=1` | Al-Kahf in memorization mode |
| `/surah/2/255?tafsir=1` | Ayat al-Kursi with its tafsir open |
| `/quran?tab=juzs` | The juz index |
| `/quran?type=medinan&order=revelation` | Medinan surahs in revelation order |
| `/search?q=نور` | Search results for "نور" |
| `/adhkar/morning` | Morning adhkar counter |
| `/hadith/bukhari/section/1?h=3` | Bukhari, section 1, hadith 3 highlighted |
| `/library?tab=khatma` | Khatma planner |
| `/prayer-times#calc` | Prayer times with the calculation settings open |

---

## 6. Source folders

```
src/
├── app/            App.tsx (routes, theme, scroll memory), Layout.tsx (the two shells, overlays)
├── routes/         one file per page (see section 3)
├── components/
│   ├── layout/     nav.ts (navigation config), Header.tsx (desktop side rail), Footer, QuickSettings
│   ├── mobile/     MobileShell (app bar, tab bar, dock), Grouped (iOS-style grouped lists)
│   └── ui/         shared pieces: Page (PageHeader, SectionHeader, ListRow, PrevNext, EmptyState),
│                   Button, IconButton, IconBadge, Sheet, SearchField, Controls, Toast, menus
├── features/
│   ├── home/       Home tiles (prayer, continue/adhkar/khatma, quick tiles, ayah/hadith of the day)
│   ├── quran/      index rows, saved rows, text search results, reader/ (ayahs, mushaf, memorization)
│   ├── player/     audio engine, mini player, player sheet, repeat controls, reciter picker
│   ├── prayer/     times, countdown, city picker, calculation, adhan, calendar export
│   ├── adhkar/     categories and daily counters
│   ├── hadith/     books, cards, isnad/matn parsing, hadith of the day
│   ├── library/    bookmarks, notes, history, khatma, review
│   ├── search/     search items for the palette and /search
│   ├── settings/   settings store
│   ├── image/      share-as-image studio
│   └── pwa/        install, update prompt, offline
├── lib/            api/ (Quran, prayer, cities, reciters), i18n/ (ar, en, fr), formatting, hooks
├── data/           bundled data (adhkar, hadith sections, ayah-of-the-day keys)
├── config/         site name and URL
└── styles/         index.css: the only place colours and design tokens are defined
```

Related docs: `docs/GUIDE.md` (building blocks and design rules), `docs/UI-REFACTOR.md` (colour
system and redesign), `docs/AUDIT.md` (navigation audit).
