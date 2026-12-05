# Navigation & mobile UX audit

Scope: routing, navigation, where sections sit on each page, and how the installed PWA feels on a phone.
The visual identity (tokens in `src/styles/index.css`, fonts, accent rules in `docs/GUIDE.md`) stays as it is.

---

## 1. Current state (before this pass)

### Route map (`src/app/App.tsx`)

| Route | Page |
|---|---|
| `/` | Home |
| `/quran` (`?tab=surahs\|juzs\|saved`, `?mode=text&q=`) | Quran index |
| `/surah/:id`, `/surah/:id/:ayah`, `?tafsir=1` | Reader |
| `/prayer-times`, `/prayer-times/calendar`, `/prayer-times/qibla` | Prayer |
| `/adhkar`, `/adhkar/:slug` | Adhkar |
| `/tasbih` | Tasbih |
| `/library?tab=saved\|notes\|history\|reciters\|khatma` | Library |
| `/listen`, `/listen/:id` | Reciters |
| `/hadith`, `/hadith/:book`, `/hadith/:book/section/:n`, `/hadith/:book/:number` | Hadith |
| `/settings`, `/settings/offline` | Settings |
| `/more`, `/about` | More, About |
| `/continue` | Redirect to the last-read ayah |
| `/sorah/:id`, `/PrayerTimes` | Old URLs → redirects (also in `vercel.json`) |
| `*` | 404 |

Missing: `/juz/:n` and `/search` fall through to the 404 page, although the tab bar's match list
(`src/components/mobile/tabs.ts`) and the desktop sections (`src/components/layout/nav.ts`) already
list `/juz` and `/search`.

### Navigation config — two tables that disagree

| File | Used by | Order |
|---|---|---|
| `src/components/layout/nav.ts` `SECTIONS` | desktop header (`Header.tsx`), unused `TabBar` in `Header.tsx` | Quran · Listen · Hadith · Prayer · Adhkar · Library |
| `src/components/mobile/tabs.ts` `TABS` | phone tab bar (`MobileShell.tsx`) | Home · Quran · Hadith · Listen · Prayer · More (6 tabs) |
| `src/routes/More.tsx` | More page | hand-written rows |
| `src/components/layout/Footer.tsx` | footer | no section links at all |
| `vite.config.js` `manifest.shortcuts` | manifest | hand-written Arabic labels ("المواقيت") |
| `src/components/CommandPalette.tsx` `pages` | Ctrl K | hand-written list |

Prayer is labelled three ways: `nav.prayer` "مواقيت الصلاة" (header), `mobile.prayer` "الصلاة" (tab bar),
`nav.prayerShort` "المواقيت" (header < xl, manifest).

### Where the active tab lives

`MobileShell.tsx` stored the "current tab" in a zustand store persisted to `sessionStorage`
(`useTabMemory.current`, `tabs.ts`). It changed only on tab-bar presses and tab roots, so any
page reached another way kept the previous tab lit. That is bug 1.

---

## 2. Issues and where they are

| # | Issue | Location | Fix |
|---|---|---|---|
| 1 | Active tab comes from session memory, not the URL (`/adhkar` after `/prayer-times` keeps "الصلاة"; `/continue` keeps the old tab) | `MobileShell.tsx` `TabBar` (`ctx = useTabMemory.current`), `tabs.ts` | `tabOf(pathname)` from one table in `nav.ts`; recomputed on every location, so redirects are covered |
| 2 | Tab bar items are `<button>`s with `navigate()` | `MobileShell.tsx` `TabBar` | `<Link>` with `href` + `aria-current="page"`; the "tap the active tab → scroll top / root" stays as an `onClick` on the link |
| 3 | `/juz/:n` and `/search` are 404 | `App.tsx` | New `routes/Juz.tsx`, `routes/Search.tsx` |
| 4 | Quran filter state (Makki/Madani, order) not in the URL | `QuranIndex.tsx` (`useState` for `place`, `order`) | `?type=meccan\|medinan`, `?order=revelation`; `?tab=juz` accepted as an alias of `juzs` |
| 5 | Deep link visibility check ignores the fixed app bar on phones (checks `--toolbar-h` only), so an ayah under the bar counts as "visible" and isn't scrolled to | `Surah.tsx` deep-link effect; `.ayah` `scroll-margin-top` in `index.css` | Offset = `--header-h` + `--toolbar-h` in both places |
| 6 | Back: the phone app bar had the right rule (`useGoBack`), but it lived inside `MobileShell`, `parentOf` still sent `/adhkar` to `/more`, and sheets didn't respond to Android back | `MobileShell.tsx`, `tabs.ts` `parentOf`, `components/ui/Sheet.tsx` | `useGoBack` + `parentOf` move to `nav.ts`; phone sheets push a history entry so Back closes them first |
| 7 | Install prompt is a sticky toast pinned above the dock on every page | `features/pwa/PwaLines.tsx` `SmartInstallPrompt` | Replaced by an inline card on Home (after 2nd visit or first bookmark, never standalone, dismissal persisted) + the existing More row |
| 8 | Status bar colour: the runtime code updates `theme-color`, but the pre-paint script doesn't, so a manual dark theme starts with the light colour | `index.html` inline theme script, `App.tsx` `useThemeAndLang` | The inline script sets both metas; runtime sets them on every theme change (manual or system) |
| 9 | Reader app bar: the title only fades in after the surah heading scrolls away, no juz, actions live in a second toolbar | `MobileShell.tsx` `AppBar`, `Surah.tsx` toolbar | Reader bar: back (start) · surah + juz (centre) · play + menu (end); the phone reading toolbar is removed (mode toggle moves into the menu) |
| 10 | Two buttons per ayah labelled "خيارات الآية N" (the ﴿N﴾ marker and ⋯) | `features/quran/reader/AyahBlock.tsx` | Marker stays tappable but is `aria-hidden`/`tabIndex=-1`; ⋯ is the one accessible control |
| 11 | Six phone tabs (Listen + Hadith take slots; Adhkar is buried under More) | `tabs.ts` | Five: الرئيسية · القرآن · الصلاة · الأذكار · المزيد |
| 12 | More page has "المظهر" / "اللغة" rows that only open `/settings` | `routes/More.tsx` | Removed; groups become: الأقسام (listen, hadith) · العبادات · مكتبتي · التطبيق |
| 13 | Desktop header has no overflow menu; tasbih / qibla / khatma are unreachable from it | `Header.tsx` | "المزيد" dropdown built from the same nav config |
| 14 | Footer has no section links | `Footer.tsx` | Same sections, same order |
| 15 | Home: next prayer, continue reading and adhkar start ~814px down; a big "حدد موقعك" block; full surah list duplicated from `/quran` | `routes/Home.tsx`, `features/home/*` | New order, below |
| 16 | `100vh` in the body, static shell and route fallback | `index.css`, `index.html`, `Layout.tsx` | `100dvh` |
| 17 | Phone search icon opens the desktop palette | `MobileShell.tsx` `AppBar` | Goes to `/search` (Ctrl K palette stays on desktop) |

Already fine and kept: mini-player persists across routes and sits above the tab bar (`Dock` in
`MobileShell.tsx`, height in `--dock-h`, used for page padding and toasts); safe-area insets on the
app bar, dock and sheets; `overscroll-behavior-y: none` on the phone shell; `-webkit-tap-highlight-color`;
`.press:active` states; push/pop/crossfade route transitions with `prefers-reduced-motion`; skeletons;
offline line; "update available" toast; scroll memory per history entry (`useScrollMemory` in `App.tsx`);
every picker is a `Sheet`, which is a bottom sheet under 768px.

---

## 3. Planned route map

All existing URLs keep working. New:

| Route | Page | Tab |
|---|---|---|
| `/juz/:n` (1–30) | Juz page: the surah ranges in the juz, "start reading", previous / next juz | القرآن |
| `/search?q=` | Search page: ayah reference, surahs, juz, pages, then all ayah-text matches | القرآن |
| `/quran?tab=surahs\|juzs\|saved&type=meccan\|medinan&order=revelation` | Index state in the URL | القرآن |

`/quran?mode=text&q=` (old palette "all results" link) still works; the palette now links to `/search?q=`.

## 4. Nav structure (one config: `src/components/layout/nav.ts`)

Sections, in this order everywhere (header, footer, More, palette, manifest):

| Key | Route | Short label (tab bar, header < xl) | Full label (page title, header ≥ xl) | Phone |
|---|---|---|---|---|
| quran | `/quran` | القرآن | القرآن الكريم | tab |
| prayer | `/prayer-times` | الصلاة | مواقيت الصلاة | tab |
| adhkar | `/adhkar` | الأذكار | الأذكار | tab |
| listen | `/listen` | الاستماع | الاستماع | More (top) + Home tile |
| hadith | `/hadith` | الأحاديث | الأحاديث النبوية | tab |
| library | `/library` | مكتبتي | مكتبتي | More + Home tile |

Overflow (desktop "المزيد" dropdown, phone More page): السبحة, القبلة, الختمة, التحميلات, الإعدادات, عن التطبيق.

Phone tab bar: الرئيسية · القرآن · الصلاة · الأذكار · الأحاديث · المزيد (hadith added on request; the tab bar and header are identical on every page, nothing hides while reading).

Route → tab (the only table; `tabOf()`):

| Prefix | Tab |
|---|---|
| `/` (exact) | home |
| `/quran`, `/surah`, `/juz`, `/search` | quran |
| `/prayer-times` | prayer |
| `/adhkar`, `/tasbih` | adhkar |
| `/hadith` | hadith |
| `/more`, `/listen`, `/library`, `/settings`, `/about` | more |
| anything else (404) | none |

Back rule (`useGoBack`): if the previous history entry is inside the app, go back; otherwise replace
with the parent route (`parentOf`). Used by the phone app bar, the edge swipe, and the Android back
button (which pops sheet entries first).

Headers: tab roots (`/`, `/quran`, `/prayer-times`, `/adhkar`, `/more`) get the logo + title bar with
no back button; everything else gets a back bar. Listen, Hadith and Library live under More on phones,
so they get a back bar there.

## 5. Section order per page

- **Home** (phone and desktop): date + next prayer with countdown (or a one-line location prompt) →
  continue reading + adhkar of the time of day (side by side) → quick tiles (الاستماع · الأحاديث ·
  السبحة · القبلة · مكتبتي) → ayah of the day + hadith of the day → recent / popular surahs + "all surahs".
  Install card (inline, conditional) at the end.
- **Quran**: continue card → search → tabs/filters → list (unchanged; already most-used first).
- **Prayer**: next prayer + countdown → today's times → tools → settings (unchanged).
- **More**: sections not in the tab bar first, then worship tools, library, app.

---

## 6. Change summary

The route map and nav structure in sections 3 and 4 are now the shipped state.

**(a) Routing, nav config, active state**
- `src/components/layout/nav.ts` is the only nav config: `SECTIONS`, `EXTRAS`, `TABS`, `tabOf()`,
  `activeSection()`, `parentOf()`, `useGoBack()`. `src/components/mobile/tabs.ts` is deleted.
- The phone tab bar (`MobileShell.tsx`) has five `<Link>` tabs with `aria-current="page"`. The
  highlighted tab comes from `tabOf(pathname)` on every render, so redirects (`/continue`), Back/Forward
  and direct loads all agree. A tab still returns to its last screen (per-tab memory is kept for the
  link target only, never for the highlight).
- Desktop header: same sections and order, plus an "المزيد" dropdown (tasbih, qibla, khatma, downloads,
  settings, about, install). Header links compute `aria-current` from the section prefixes
  (`NavLink`'s own matching missed `/surah/*` and `/tasbih`). The unused phone `MoreMenu`/`TabBar`
  code in `Header.tsx` is removed.
- The footer lists the sections. The More page, palette page list and manifest shortcuts are built
  from the config / nav strings.
- New `routes/Juz.tsx` (`/juz/:n`, 1–30, otherwise 404) and `routes/Search.tsx` (`/search?q=`). Search
  logic is shared with the palette through `features/search/useSearchItems.ts`. Juz rows and the palette's juz
  result link to `/juz/:n`. "All results" links to `/search?q=`.
- `/quran`: `?type=meccan|medinan`, `?order=revelation`, `?tab=juz` alias.
- Labels: `nav.prayerShort` is now "الصلاة" (was "المواقيت"). New `nav.quranFull`, `nav.hadithFull`.
  `mobile.prayer` is removed. Page titles use the full label.

**(b) Headers and back**
- Tab roots: logo + title + search (and settings on Home). Everything else: back button on the start
  side + title. The phone search icon opens `/search`.
- Reader on phones: back · surah name + current juz · play + menu in the app bar. The second toolbar
  is gone on phones. The ayah/mushaf switch is in the menu.
- Deep links: the visibility check and `scroll-margin-top` include the fixed app bar
  (`--header-h + --toolbar-h`). The reader's own jump no longer hides the app bar.
- Phone sheets (`Sheet`, `CityDialog`) own a history entry: Back closes the sheet first. Tafsir opts
  out because it is already in the URL.
- One accessible control per ayah: the ﴿N﴾ marker is still tappable but no longer a duplicate button.

**(c) Home**: new order (section 5). Next prayer with live countdown, or a one-line "حدد موقعك" that falls back
to the city picker. Compact continue + adhkar cards. Quick tiles. Ayah and hadith of the day. A
recent/popular surah row with a link to `/quran`. `IndexSection` is removed. `useHadithOfTheDay` moved to
`features/hadith/daily.ts`.

**(d) PWA**: the install toast (`SmartInstallPrompt`) is replaced by an inline `InstallCard` on Home
(never standalone, dismissal persisted). The pre-paint script sets `theme-color` for the saved theme.
`100dvh` replaces `100vh`. App-bar icon buttons are 44px.

**Settings page** (`routes/Settings.tsx`): rebuilt as one column of inset-grouped rows, the same
`Group`/`Row` pattern as the More page. Groups: المظهر واللغة · القراءة · الاستماع · مواقيت الصلاة ·
التطبيق · البيانات. Every row has an icon, a label and either an inline control or a value + chevron.
Translations moved out of the page into a sheet. "إعدادات الحساب" became "طريقة حساب المواقيت" and shows
the current method. Data actions are rows, with "delete all" styled as a danger row. Wide screens get
a sticky section index. On a phone the page went from ~2,840px to ~1,910px. Digits options use bare
numerals (full names for screen readers) so they fit at 320px.

**Site-wide consistency pass** (layout review across all 25 pages, phone and desktop):
one page frame (`.page`), one card (`.card`), one list row (`.list-row`), one sticky toolbar
(`.sticky-bar`), one view-tab style, one section heading (`SectionHeader`), one prev/next (`PrevNext`),
one confirmation (`ConfirmSheet`), one load-error state with a real Retry button, shared menu/popover
classes, and one radius for every floating panel. About 12 hand-styled buttons and ~25 actions styled
as links became `Button`s. `window.confirm` in the khatma planner became a `ConfirmSheet`. The rules
are written down in `docs/GUIDE.md` → "Building blocks".

### Verified
A Playwright script (Chrome, dev server) checks: tab for every route on direct load; in-app tab switches,
Back/Forward, `/continue`; 404 with no tab; `/juz/1`, `/juz/31`, `/search?q=`; `/surah/2/255` scroll +
highlight below the bar; `?tafsir=1`; reader Back without history → `/quran`; sheet closed by Back; Home
first screen at 390×844; no horizontal scroll at 320/360/390/430/768/1024/1440 in light/dark × ar/en;
`dir` flips with the language; desktop header active state on nested routes; `theme-color` in light,
after a manual dark switch, and after reload.

### Recommended, not done
- A real installed-PWA check on Android/iOS (status bar, Android back with sheets). Only emulated here.
- The "سورة …" prefix is still built in a few components (`Surah.tsx`, `PlayerSheet.tsx`,
  `engine.ts`, `ReciterPage.tsx`, `OfflineDownloads.tsx`, `QuranIndex.tsx`) via `lang === "ar"`. It is
  correct for ar/en/fr, but an i18n key (`reader.surahName`) would be cleaner.
- Add `/juz/1…30` to the sitemap in `vite.config.js`.
- `BackLink` (desktop breadcrumb) still links to the labelled parent rather than history back. That is
  intended for a labelled breadcrumb, and phones hide it in favour of the app bar's back button.
