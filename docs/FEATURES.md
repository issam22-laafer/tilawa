# رحيقنا · Rahiquna: every feature

Every feature of the website: first the features that work on every page, then each page in turn, then a list of every source file and the feature it holds.

This file was written from the code on 2026-12-19. If it and the code disagree, the code is right.

**Contents**

1. [Site-wide features](#1-site-wide-features)
2. [Pages](#2-pages)
3. [Every file and what it does](#3-every-file-and-what-it-does)

---

## 1. Site-wide features

### 1.1 No account, everything on the device

- No sign-up, no server, no ads. Everything the user saves (settings, bookmarks, notes, history, khatma, review schedule, prayer log, counters, downloads) stays in the browser:
  - `localStorage`, under keys starting with `rahiquna-`;
  - IndexedDB (`rahiquna-db`);
  - the service-worker caches.
- A backup file exports and imports all of it (Settings › Data).
- **Moving from the old domain:** the old site (`tilawa-website.vercel.app`) sends visitors to `moved.html`. That page carries their data to rahiquna.com inside the link (`#transfer=…`), and the new site merges it in and shows a toast. Old `tilawa-*` storage keys are renamed once on first start.

### 1.2 Two layouts

| | Phones (under 768px, or a phone held sideways) | Tablets and desktops |
|---|---|---|
| Top | App bar: back button (or the logo on Home), page title (the reader adds the current juz under it), the page's own actions, search, language menu, settings gear on the tab pages | Header: logo, the six sections as text links, a search pill showing "Ctrl K" (⌘K on Mac), language menu, light/dark toggle, quick-settings gear. It shrinks and sticks to the top after 80px of scrolling |
| Bottom | Tab bar with six tabs: **Home · Quran · Listen · Hadith · Prayer · More**. Adhkar, Library, Settings and About are under More | Footer: About, Privacy, Data sources, Settings, the three languages, the version and "no account, data stays on this device" |
| Mini player | Floats above the tab bar | Fixed at the bottom of the screen |

**Phone behaviour:**
- Each tab remembers its last screen for the session; tapping the tab returns there.
- Tapping the tab you're already on scrolls to the top; a second tap goes back to the tab's first screen.
- Pages slide in when you go deeper and slide back when you return; switching tabs crossfades.
- Swiping in from the start edge of the screen goes back (not on the tab pages themselves).
- In the reader, the tab bar hides while you scroll down and comes back when you scroll up. The mini player stays visible.
- Everything at the bottom slides away while the on-screen keyboard is open.
- A dot appears on the Prayer tab when adhan alerts are on but the browser blocks notifications.
- A short vibration on taps (Android; can be turned off in Settings).

**On every page, in both layouts:**
- a "skip to content" link for keyboard users;
- the offline line;
- the mini player;
- the search palette (Ctrl K);
- the city picker;
- toasts;
- the update and install prompts;
- the adhan scheduler.

**Section colours:** each section has its own colour, applied to the whole page:

| Section | Colour |
|---|---|
| Quran, Listen | green |
| Prayer | teal |
| Adhkar | plum |
| Hadith | lapis |
| Library | terracotta |

### 1.3 Navigation rules

- **Back:** goes to the previous page in the app. A page opened directly from a link has no previous page, so Back goes to its parent page instead and never leaves the app:

  | From | Parent |
  |---|---|
  | A surah | /quran |
  | A juz | the juz list |
  | /tasbih | /adhkar |
  | /search | Home |
  | /library, /settings, /about, /adhkar, /sunan | /more |
  | One hadith or a hadith book's section | the book |
  | Anything else | one level up |

- **Scroll memory:**
  - a new page starts at the top;
  - Back and Forward return to where you were;
  - links to an ayah or a section land below the bars.
- **Old addresses still work:**

  | Old address | Goes to |
  |---|---|
  | `/sorah/:id` | `/surah/:id` |
  | `/PrayerTimes` | `/prayer-times` |
  | `/quran?mode=text&q=…` | `/search?q=…` |
  | `/quran?tab=juz` | the juz tab |

- **`/continue`:** opens the last ayah read, or al-Fatiha if nothing has been read yet. It keeps the query string, so `/continue?memo=1` opens memorization mode where you stopped.
- Each page sets its own title and description, plus a canonical link on rahiquna.com.

### 1.4 Search palette (Ctrl K, ⌘K or "/")

A search box that opens over any page (on phones, the search icon opens the full Search page instead).

- **What it finds:**
  - an ayah reference: `2:255`, `٢:٢٥٥`, or a reference inside a sentence;
  - a surah name and ayah number: «البقرة 255», "baqarah 255";
  - surahs by name (Arabic or Latin) or number;
  - a juz: «جزء 30», "juz 30", "j30";
  - the first 5 ayahs whose text contains the words, with a link to all results;
  - the core adhkar categories;
  - app pages.
- **Quick actions:**
  - cycle the theme;
  - cycle the language;
  - change city;
  - play or pause the recitation;
  - open memorization mode.
- **When empty:** shows the last 5 places opened, the actions, the app pages, and example searches.
- **Keyboard:** ↑/↓ to move, Enter to open, Esc to close (Esc clears the text first). On phones, the Back button closes it.

### 1.5 Audio player

One player serves the whole site and keeps playing while you move between pages.

- **Mini player:** play/pause, next ayah, open the full player, close.
- **Full player:**
  - what is playing, "ayah n of total", and a link to open it in the reader;
  - a position slider;
  - previous/next surah and back/forward 10 seconds;
  - volume;
  - change reciter;
  - speed;
  - sleep timer: 15, 30, 45 or 60 minutes, or the end of the surah, with the minutes left shown;
  - continue into the next surah;
  - follow the recitation in the reader;
  - turn on memorization mode with "keep the recited ayah hidden" (tasmee');
  - repeat: each ayah N times, or a range from ayah X to ayah Y N times, with no pause or a pause of 2, 5 or 10 seconds between repeats;
  - a queue: reorder it, remove items, clear it.
- **Three kinds of recordings** (`features/player/reciters.ts`):

  | Kind | Source | What highlights while it plays |
  |---|---|---|
  | quran.com recording with timings | quran.com | the ayah and the word |
  | one file per ayah | islamic.network, everyayah | the ayah |
  | whole-surah file | mp3quran.net | nothing |

- **Reciters:**
  - 19 hand-picked recordings with Arabic names, 9 of them featured: Alafasy, al-Minshawi, al-Husary, Abdul Basit, as-Sudais, ash-Shuraim, al-Muaiqly, ad-Dossary, al-Ghamdi.
  - The list also includes mujawwad and teaching (muallim) styles.
  - The whole mp3quran catalogue is offered on top, in several riwayat.
- **Lock screen and headphones:** play, pause, next and previous work from the lock screen and headset buttons.
- **Preloading:** only the next ayah's file is loaded ahead.
- **Offline:** a downloaded surah plays offline, seeking included. Its timings are saved with it, so highlighting still works.

### 1.6 Reciter picker

Opens from the player, the reader or Settings.

- Search reciters.
- **"Follows the ayah" filter:** only reciters whose recordings highlight the ayah.
- Sections:
  - Featured;
  - Favourites;
  - "With ayah tracking";
  - More reciters (mp3quran).
- Each row shows:
  - the style (murattal, mujawwad, muallim);
  - whether it highlights the word, the ayah or nothing;
  - a note when the recording is in a different riwayah from the text shown;
  - "needs internet" when offline, or "downloaded" when surahs are saved;
  - a favourite star.

### 1.7 Offline and installing

- **Works offline after the first visit:**
  - the whole Quran text and its metadata;
  - the search text;
  - the cities list;
  - the built-in adhan;
  - fonts and icons;
  - every page (deep links included).
- **Cached once viewed, then offline:**
  - tafsirs, translations, word meanings and recitation timings (`api.quran.com` and others, kept 60 days);
  - hadith collections;
  - Hisn al-Muslim chapters.
- **Never cached:** city search, place naming and Aladhan.
- **Downloads** (Settings › Offline):
  - translations and Tafsir al-Muyassar, one request each;
  - recited surahs, one at a time or the whole mushaf;
  - adhan voices.
- **Offline line:** a quiet strip that says you're offline, then "Back online" for 2 seconds when the connection returns. Anything that needs the internet says so where it is, instead of loading forever.
- **Updates:** a "new version" toast with Update and "Not now". "Not now" waits 24 hours. The app checks for a new version every hour and never reloads by itself.
- **Install:**
  - Header and Settings: an "Install the app" dialog with the benefits; it then hands over to the browser's own confirmation.
  - Browsers without one-tap install (iPhone/iPad, Safari on Mac, Firefox): the dialog shows that browser's steps.
  - Home: an install card; "Not now" hides it for 30 days.
  - iPhone: a one-line hint, "Share → Add to Home Screen".
- **Installed app extras:**
  - long-press shortcuts: Quran, Prayer times, Adhkar, Continue reading, Tasbih, Qibla, Prayer log;
  - it appears in the system share sheet, and shared text opens in Search (links are removed);
  - an optional countdown on the app icon in the last hour before each prayer.

### 1.8 Languages, theme and text

- **Languages:** Arabic (default, right to left), English and French (left to right).
  - Switch from: the language menu in both top bars, the footer, Settings or the palette.
  - Arabic is built in; English and French load when chosen.
- **Themes:** Light, Sepia, Dark, or Auto (follows the system). The theme is set before the first paint, so it never flashes the wrong one.
- **Digits:** Arabic-Indic (٠١٢٣), Western (0123), or by language.
- **Clock:** 24-hour or 12-hour.
- **Interface text size:** 90% to 130%.
- **Reduce motion:** follows the system setting, or can be forced on or off.
- **Clickable things** show a pointer cursor, and buttons get a visible hover colour.

---

## 2. Pages

Every page except Home loads on demand.

### 2.1 Home: `/`

File: `src/routes/Home.tsx`, with the parts in `src/features/home/`.

- **Ayah of the day:**
  - The same ayah for everyone on a given day, picked from a list of chosen ayahs.
  - Actions: Listen/Pause, Tafsir (opens the reader with the tafsir), Copy (text, reference and link), Share.
  - Desktop has a large search box under it; phones use the search icon in the app bar.
- **Prayer times:**
  - City, weekday, date and Hijri date.
  - The six times, with the next prayer marked; Dhuhr is shown as Jumu'ah on Fridays.
  - Three buttons, each in its own colour: Monthly table (lapis), Qibla (green), Adhan alerts (honey).
  - With no city yet: "Use my current location" and "Choose a city".
- **Ramadan card:** only shown during Ramadan (see Prayer times).
- **Continue reading:**
  - the last surah and ayah read, with a progress bar for that surah;
  - or "Begin with Al-Fatihah" if nothing has been read.
- **Adhkar of the moment:**
  - morning adhkar between Fajr and Asr, evening between Asr and Isha, sleep after Isha;
  - shows how many are done today, with a progress bar;
  - the button reads "Done today" once they're all done.
- **Quran tabs:**
  - Surahs: the first 12, sorted in mushaf or revelation order;
  - Juz: the first 12;
  - Saved: the 12 newest saved ayahs;
  - a link to the full list.
- **Install card** (see 1.7).

### 2.2 Quran index: `/quran`

File: `src/routes/QuranIndex.tsx`, with `src/features/quran/IndexRows.tsx` and `SavedRows.tsx`.

- **Header:**
  - "114 surahs · 30 juz · 604 pages";
  - a "Continue: surah, ayah" button when something has been read.
- **Three tabs:** Surahs, Juz, and Saved (with a count).
- **Surahs tab:**
  - **Filter field:** matches an Arabic name (ignoring diacritics and letter forms), a Latin name ("baqara", "Al-Baqarah"), or a number.
  - **Meccan / Medinan / All** buttons.
  - **Order:** mushaf, revelation, longest first, shortest first.
  - A count of matching surahs, with a Reset button.
  - Filters are kept in the address, so they survive Back and can be shared.
  - **Each row shows:**
    - number and name, with the Arabic name under it in English and French;
    - Meccan in honey or Medinan in teal;
    - the ayah count;
    - a bookmark mark if an ayah in it is saved;
    - in revelation order, "revealed nth".
  - **Progress:** a partly read surah shows "255 of 286" and a thin progress line, and opens where you stopped.
  - **Row menu** (⋯ on desktop, long-press on phones): Play surah, Memorize, Open tafsir.
  - **When text could be a word in the Quran:**
    - "Search the Quran text for '…'";
    - if no surah matches: "Search the Quran text instead" and "Clear filter".
- **Juz tab:** each juz shows its first and last ayah, and a progress ring for how much of it you've read.
- **Saved tab:**
  - saved ayahs, newest first or in mushaf order;
  - each shows its reference, its first words, its collection, a note mark and the date;
  - the menu moves it to another collection or removes it (with Undo).

### 2.3 Surah reader: `/surah/:id` and `/surah/:id/:ayah`

File: `src/routes/Surah.tsx`, with the parts in `src/features/quran/reader/`.

**Opening:**
- `/surah/2/255` scrolls to the ayah and highlights it for 2 seconds. It stays pinned in place while the font and the rest of the surah load; touching, scrolling or a key gives control back.
- A surah number outside 1–114 shows the 404 page.
- An ayah number that doesn't exist opens the surah with the note "No ayah with that number".
- `?memo=1` turns memorization on and opens its panel.
- `?tafsir=1` opens the tafsir; `?tafsir=<id>` also picks that tafsir.

**Header and toolbar:**
- Surah name, ayah count and juz.
- View: **Ayah by ayah** or **Continuous** (mushaf pages).
- "Juz n · Page n", which opens Go to.
- Start or stop auto-scroll.
- Download this surah (see below).
- Display settings.
- Memorization mode button.
- Play button.
- A More menu (on phones it also holds the view switch).
- Keyboard shortcuts.
- The Basmala is shown as its own header for every surah except 1 and 9.

**Ayah-by-ayah view** (`AyahBlock.tsx`):
- Each ayah with its number, a sajda mark where there is one, and a note mark.
- Up to two translations under it.
- Optional word-by-word meanings (English) under each word.
- Optional tajweed colours.
- The ayah being recited is highlighted, and the word too for recordings with timings.

**Continuous view** (`MushafView.tsx`):
- Continuous text broken at the Madani page boundaries, with page numbers (604 pages).
- Tapping an ayah number opens its actions.

**Ayah actions** (`AyahActions.tsx`; hover on desktop, the ⋯ sheet on touch):
- Play from here.
- Save or unsave (with Undo and "View saved").
- Tafsir.
- Show translation.
- Note.
- Copy: text, with reference, or with translation.
- Share.
- Ayah image.
- Test yourself from here.

**Tapping a word** (`WordPopover.tsx`):
- Shows the word's English meaning.
- An "Ayah tafsir" button for an Arabic explanation.
- Says so when offline, and offers retry if loading fails.
- Selecting text doesn't open it.
- On by default with a mouse, off on touch screens.

**Tafsir** (`TafsirDrawer.tsx`):
- Nine tafsirs:
  - Arabic: al-Muyassar, as-Sa'di, Ibn Kathir, at-Tabari, al-Qurtubi, al-Baghawi, al-Wasit (Tantawi), al-Jalalayn;
  - English: Ibn Kathir (abridged).
- Previous/next ayah, copy and share.
- On screens 1280px and wider it opens beside the text; elsewhere it opens over the page.
- Back closes it.
- Al-Muyassar works offline once downloaded. The others work offline for ayahs already opened.

**Display settings** (`ReaderSettings.tsx`):
- Quran font: Amiri Quran or Amiri.
- Text size: 24–48px, with a preview.
- Show translation, and pick up to two:
  - downloaded ones work offline;
  - online ones are searchable.
- Word by word.
- Tajweed colours, with a colour key.
- Word meaning on tap.
- Memorization mode.
- Follow the recitation.
- Digits.
- Auto-scroll speed: off, slow, medium, fast.
- Reset to defaults.

**Playing:**
- If you've scrolled into the surah, Play asks "From the visible ayah" or "From the start", with "Remember my choice".
- Whole-surah recordings always start at the beginning.
- **Follow the recitation:** keeps the recited ayah about 30% down the screen. It pauses for 5 seconds after you scroll by hand, and a "Back to current ayah" button appears when you've scrolled away.

**Auto-scroll:**
- A steady reading pace that adjusts to the text size.
- Stops at the end of the surah or when you scroll yourself.
- Pauses while the recitation is following the ayah.

**Go to** (`JumpSheet.tsx`): a surah and ayah, a juz, or a page.

**Notes** (`NoteDialog.tsx`): write, edit or delete a note on any ayah.

**Download this surah** (`SurahDownload.tsx`):
- Downloads the surah in the current reciter's voice, with progress and cancel.
- Once downloaded: shows "Downloaded" and offers "Remove download".

**Memorization mode** (`MemoSheet.tsx`, `memo.tsx`, `MemoGrade.tsx`):
- **Hiding:** hide all words, all but the first word, first letters only, or blur.
- **Revealing:**
  - tap a word to show the ayah up to that word;
  - "Reveal next word" (mouse devices);
  - "Reveal ayah";
  - "Hide again" to start another pass.
- **Keep the recited ayah hidden (tasmee'):** each ayah appears only after the reciter has recited it.
- **Repeat** controls (the same as in the player).
- **Self-check after each ayah:** Missed, Hard or Got it.
  - Each answer shows when the ayah will come back.
  - The next review date appears, and the next ayah scrolls up.
  - Grading again the same day replaces the earlier grade.
- A "Memorizing" chip with one-tap exit shows while the mode is on.

**Review session** (`ReviewBar.tsx`):
- Started from Library › To review.
- A bar shows "surah · ayah" and progress, with "Later" (skip) and end.
- Each grade moves to the next due ayah, across surahs.
- A summary appears at the end, with a link back to the list.

**End of surah:** "End of …", a "Next: …" button, and previous/next surah.

**Keyboard:**

| Key | Action |
|---|---|
| ← / → (mirrored in Arabic), J / K | next / previous ayah |
| Space | play / pause |
| B | save the current ayah |
| T | its tafsir |
| C | copy it |
| G | Go to |
| / | search |
| ? | the shortcut list |

**Saved automatically:**
- the ayah at the top of the screen becomes "last read";
- the furthest ayah reached in each surah is kept as progress;
- history records the surahs read.

**Speed:** the first ayahs (or up to the linked ayah) show at once, and the rest render in idle time.

### 2.3b The mushaf: `/mushaf/:page` (1 to 604)

- The whole Quran as a book, with the pages and the 15 lines of the printed mushaf. Hafs is drawn in the King Fahd Complex's own font; Warsh has the pages of its mushaf, and its lines are divided by the site.
- `/mushaf` alone opens the reading mark or the last page read; `?at=18:10` opens the page of an ayah, `?memo=1` starts memorizing, `?tafsir=18:10` opens the tafsir.
- One preference, `readerMode` (`ayah`, `mushaf` = continuous, `book`), chosen by the same control over every view and in the settings: with `book`, links to a surah open its page. Changing view replaces the page in the history, so one Back returns to the list.
- Phones: always full screen, text from side to side. The bars show for a moment, then a tap brings or hides them; holding an ayah opens its actions.
- Computers: one or two facing pages; arrows, mouse wheel or keyboard turn them (the left arrow is the next page), `g` jumps, space listens, `?` lists the keys. On a wide screen the tafsir opens beside the book.
- Everything of the reader works on the page: listening (the pages turn with it), hifz and self-check, review sessions, tasmee', reading mark, bookmarks, notes, image, word meanings (Hafs), tajweed colours (Hafs).
- Data: `mushaf-lines.json`, `mushaf-lines-warsh.json` and `quran-hafs/*.json`, built by `scripts/build-*.ts` and compared word for word by `check-hafs.ts` and `check-mushaf.ts` in `npm run lint`.

### 2.4 Juz: `/juz/:n`

File: `src/routes/Juz.tsx`.

- The juz's range ("al-Baqarah 142 – al-Baqarah 252").
- The opening words of its first ayah.
- "Start reading", plus "Continue" when the last ayah read is in this juz.
- A progress bar and "n% read".
- Its surahs, each marked "Complete" or "Part" with the ayah range.
- Previous/next juz.
- Numbers outside 1–30 show the 404 page.

### 2.5 Search: `/search?q=`

File: `src/routes/Search.tsx`, with `src/features/search/useSearchItems.ts`, `src/features/quran/TextSearchResults.tsx` and `src/features/hadith/HadithSearch.tsx`.

- **Before typing:**
  - recent searches (up to 8; remove one or clear all);
  - suggestions: «الرحمة», «صبر», 2:255, Al-Kahf, «البقرة 255», «الكهف», "patience".
- **Results:**
  - an ayah reference first;
  - matching surahs and juz;
  - **In the Quran text:**
    - every ayah containing the words, with the match highlighted, 20 at a time;
    - ignores diacritics and letter forms, so «الصبر» also finds «بالصبر»;
    - runs in the background and works offline.
  - **Hadith:**
    - Arabic searches cover the three forty-hadith books in full, plus 365 selected hadiths from the nine books;
    - every word must appear;
    - works offline.
- **No results:** tips ("check the spelling", "try a reference like 2:255").
- The query is kept in the address. Typing replaces the history entry; Enter adds one.
- Text shared from another app arrives here with links removed.

### 2.6 Prayer times: `/prayer-times`

File: `src/routes/PrayerTimes.tsx`, with the parts in `src/features/prayer/`.

- **No city yet:**
  - "Use my current location" or "Search city";
  - a line saying the location stays on the device;
  - a message when location is blocked.
- **The day** (`PrayerDay.tsx`):
  - next prayer and a live countdown;
  - the six times (Jumu'ah on Fridays);
  - previous day / today / next day;
  - city with "Change city", and the calculation method used.
- **Adhan per prayer** (`PrayerGrid.tsx`): each prayer cycles between sound, notification only and off, with a toast.
- **Ramadan** (`src/features/ramadan/RamadanCard.tsx`, Ramadan only):
  - "Iftar at …" and "Suhoor ends at …";
  - a countdown;
  - today's juz (juz = the day of Ramadan, with a link) with a tick;
  - "I prayed Taraweeh tonight" with a tick;
  - 30 dots for the month.
- **Tiles:** Monthly table (called "Ramadan timetable" during Ramadan), Qibla direction, Prayer log ("prayed and to make up").
- **Adhan alerts** (`AdhanSettings.tsx`, also reached by `#adhan`):
  - **Notifications:** an "Allow notifications" card, or a message if they're blocked or not supported.
  - A summary: "Adhan on for n of 5 prayers".
  - An alert switch for each prayer.
  - **Sounds:** the adhan voice, and a separate Fajr voice. Choosing a voice downloads it once; there's a preview.
  - **Reminder before prayer:** off, or a number of minutes.
  - **Morning and evening adhkar reminders:** 15 minutes after Fajr and after Asr.
  - **Countdown on the app icon** (installed app, where the browser supports it).
  - **Add prayer times to your calendar:** a 30-day .ics file with an alert at the time or a set number of minutes before. A calendar reminder to download the next month is included.
  - A note that the adhan only plays while the app is open or in the background.
- **Adhan voices** (`AdhanPicker.tsx`, `adhans.ts`), 11 in total:
  - Built in: short adhan.
  - On our site: full adhan.
  - From the open Athan-MP3 collection: Makkah, Alafasy, al-Qatami, az-Zahrani, ad-Daghriri, Abdul Basit, al-Minshawi, Refaat, an-Nuaina.
  - Fajr only: an adhan with «الصلاة خير من النوم».
  - Also: "Same as the other prayers" (for Fajr) and "Notification only".
  - Each shows built in, on this device, downloading or not downloaded.
- **Calculation settings** (`CalcSettings.tsx`, also reached by `#calc`):
  - Method: automatic from the country (41 countries mapped), or any of 37 methods. Morocco uses its ministry's method.
  - Asr: automatic, majority (Shafi'i) or Hanafi.
  - High-latitude rule: middle of the night, one-seventh, or angle-based.
  - Minutes to add or subtract for each prayer, to match your mosque.
  - Hijri date adjustment: −2 to +2 days.
  - 12/24-hour clock and digits.
- **"How are times calculated?"** and a privacy note: times are computed on the device and the location is never sent.
- **How times are computed:** on the device with the adhan-js library (`src/lib/prayer/calc.ts`), so any day works offline. The Hijri date uses the Umm al-Qura calendar.

**City picker** (`CityDialog.tsx`, opens from anywhere):
- Use my location: named by BigDataCloud online, or by the nearest built-in city offline.
- Search cities: a built-in list of 6,555 cities with Arabic names works offline, and Open-Meteo adds more when online.
- Recent places and popular cities.
- A city you chose by hand is never replaced by GPS.

### 2.7 Monthly table: `/prayer-times/calendar`

File: `src/routes/PrayerCalendar.tsx`.

- The whole month: day, Hijri date and the six times, with today marked.
- Previous month / this month / next month.
- Print (with its own print layout).
- Export to calendar (.ics).
- Export CSV.

### 2.8 Qibla: `/prayer-times/qibla`

File: `src/routes/Qibla.tsx`.

- The bearing in degrees from north and the distance to Makkah, for the current city (with Change).
- **On phones:**
  - a live compass ("Enable compass" asks permission on iPhone);
  - "Turn until the arrow points up", then "Facing the Qibla" with a vibration;
  - a figure-eight hint to calibrate.
- Without a compass, or with access refused, it says to face the bearing with any compass.

### 2.9 Prayer log: `/prayer-times/log`

Files: `src/routes/PrayerLog.tsx`, `src/features/prayer/logStore.ts`.

- **Today:** tick each of the five prayers ("Today: 3 of 5").
- **Streak:** the number of complete days in a row.
- **Last two weeks:** a grid to fill in past days.
- **Making up missed prayers (qada):**
  - a counter per prayer: "+" adds a missed prayer, "−" records one made up;
  - a total.
- The log is private and included in backups.

### 2.10 Adhkar: `/adhkar`

File: `src/routes/Adhkar.tsx`.

- **The five main categories:** morning, evening, after prayer, sleep, waking.
  - Each shows today's progress ("3 of 12") or "Done today".
  - The one for the current time of day is marked "Now".
- **Tasbih card:** with today's count.
- **Hisn al-Muslim:** every chapter, with a search field and a chapter count.

### 2.11 Adhkar category: `/adhkar/:slug`

File: `src/routes/AdhkarCategory.tsx`, with `src/features/adhkar/`.

- **What `:slug` can be:** `morning`, `evening`, `after-prayer`, `sleep`, `waking`, or `hisn-<chapter>` for any Hisn al-Muslim chapter.
- **Where the text comes from:**
  - morning and evening are built in, with their sources (Seen-Arabic dataset, MIT licence);
  - the rest load from hisnmuslim.com and are cached.
- **Each dhikr:**
  - the text;
  - optional translation, virtue and source;
  - a counter button: tap to count;
  - press and hold to remove one (with an "Undo" toast);
  - it turns green and the page moves to the next dhikr when complete;
  - "Open this dhikr again" for a finished one.
- **Progress:** "n of total completed". It's saved per day and resets the next day.
- **Focus mode:** one dhikr at a time, "n of total", previous/next.
- **Display options:**
  - text size;
  - translation, virtue and source on or off;
  - move to the next dhikr automatically.
- **More menu:** share, reset today's progress (asks first).
- **When finished:** "You completed …", "All adhkar" and "Start over". The evening page notes that the evening adhkar begin at Asr.

### 2.11b Sunnahs: `/sunan` and `/sunan/:slug`

Files: `src/routes/Sunan.tsx` and `src/routes/SunanCategory.tsx`, with `src/features/sunan/`.

- **What is in it:** 634 sunnahs in 36 subjects and 5 groups: prayer, dhikr and the Quran, the day, people, seasons.
- **Sunnah of the day:** a different one each day, with a link to its hadith.
- **Search:** over the titles, the explanations and the hadiths. It is kept in the address (`?q=`).
- **Group filter:** "All" or one group, also in the address (`?group=`).
- **The subject for the current time** (for example sleep at night) is marked "Now".
- **A subject's page:**
  - a list of its sunnahs, opened by a tap when there are more than six;
  - for each sunnah: what to do, the hadith, its translation, the book and number, and the grade for the four Sunan;
  - save, copy and share, and the hadith display settings;
  - "Read it in the Quran" when the sunnah is to recite one surah or ayah;
  - a link to the related page, when there is one (tasbih, adhkar, habits, Quran).
- **Which hadiths:** Bukhari, Muslim, Abu Dawud, Tirmidhi, Nasai and Ibn Majah. From the last four, only those Al-Albani
  graded sahih or hasan. When another listed grader called one weak (32 of them), the card says that scholars differ.
  Five well-known ones are from other books (Al-Kahf on Friday, Ayat al-Kursi after the prayer…), taken from HadeethEnc.com
  and Mishkat al-Masabih, with a link to their source. `scripts/check-sunan.mjs` checks all this with every `npm run lint`.
- **Languages:** the French edition has no Tirmidhi, so those hadiths show their English translation. Two of the five from
  other books have no translation: only the Arabic is shown, with our explanation.
- **To change something:** edit `scripts/sunan-source.mjs`, then run `scripts/build-sunan.mjs`. The hadith texts are copied
  from the books, never typed (those of other books are in `scripts/sunan-extra.json`).

### 2.12 Tasbih: `/tasbih`

File: `src/routes/Tasbih.tsx`.

- **Presets:**

  | Dhikr | Target |
  |---|---|
  | سبحان الله | 33 |
  | الحمد لله | 33 |
  | الله أكبر | 34 |
  | لا إله إلا الله | 100 |
  | أستغفر الله | 100 |
  | الصلاة على النبي ﷺ | 100 |

- **Custom dhikr:** your own text and target, or no target (free counting).
- **After-prayer tasbih:** 33 · 33 · 34, moving to the next dhikr by itself.
- **Counter:** a big tap area, "Target reached", Undo last, and Reset (asks first).
- **Sound and vibration:** each can be turned on or off.
- **Keyboard:** Space or Enter counts, Backspace undoes, R resets.
- **Totals:** today, and a chart of the last 7 days.

### 2.13 Listen: `/listen`

File: `src/routes/Listen.tsx`.

- The mp3quran reciter library, with a reciter count.
- **Filters:**
  - search;
  - **Follows the ayah:** shows only the reciters whose recording highlights the ayah while you read, with a hint and a "Use for reading" button on each;
  - favourites;
  - style: murattal, mujawwad, muallim;
  - riwayah;
  - complete Quran only;
  - A–Z letter index;
  - order: catalogue or A to Z.
- "No reciter matches" offers "Clear filters".
- Filters are kept in the address: `?riwayah=`, `?style=`, `?full=1`, `?sort=az`, `?follow=1`.

### 2.14 Reciter: `/listen/:id`

File: `src/routes/ReciterPage.tsx`, with `src/features/player/ReciterCard.tsx`.

- Name, style and surah count.
- Choose the recording when the reciter has several.
- Play all, and Download all (asks first, with the total size).
- **Use for reading:** makes this reciter the one used in the reader, with a "Continue reading" button. It shows "Your reciter" when already chosen.
- Favourite, and share.
- Find a surah.
- **Each surah:**
  - play/pause;
  - add to queue;
  - download, with its size, progress, "tap to retry" on failure, and Remove.

### 2.15 Hadith: `/hadith`

File: `src/routes/HadithHome.tsx`.

- **Continue reading:** the last hadith opened.
- **Hadith of the day.**
- **Books, in two groups:**
  - **Forty hadith** (built in, offline): an-Nawawi's Forty, the Forty Qudsi, ad-Dehlawi's Forty;
  - **The major collections:** Bukhari, Muslim, Abu Dawud, at-Tirmidhi, an-Nasa'i, Ibn Majah, Malik's Muwatta.
- Each book shows its hadith count and an "Offline" badge where it applies.
- The source is credited (the hadith-api project, public domain).

### 2.16 Hadith book: `/hadith/:book`

File: `src/routes/HadithBook.tsx`.

- Hadith count, number of books (chapters), and "Sahih (whole collection)" for Bukhari and Muslim.
- **Chapters:**
  - a filter field;
  - "Hadiths with no book in the source" for the ones the source leaves unassigned.
- The short books list their hadiths directly.

### 2.17 Hadith section: `/hadith/:book/section/:n`

File: `src/routes/HadithSection.tsx`.

- All hadiths of one chapter, with "Go to number".
- Display settings.
- Previous/next chapter.
- `?h=<number>` scrolls to that hadith and highlights it.

### 2.18 One hadith: `/hadith/:book/:number`

File: `src/routes/HadithItem.tsx`.

- The hadith with display settings and "Read in context" (opens its chapter).
- Previous/next hadith.
- A number that doesn't exist shows a message.

**Every hadith card** (`src/features/hadith/HadithCard.tsx`):
- Number, plus the Arabic numbering where it differs.
- The chain of narrators (sanad), which can be folded away, then the text.
- A note if the text is missing in the source, or is shown from the edition without diacritics.
- Grade badges with the grader's name, or "Sahih" for Bukhari and Muslim.
- Translation (English or French, following the interface; at-Tirmidhi has no French).
- **Save:** listed in Library.
- **Copy:** text only, or with its source.
- **Share.**
- **Hadith image.**
- **Read in context.**

**Display settings** (`DisplaySheet.tsx`): show translation, show the chain, text size.

### 2.19 Library: `/library`

Files: `src/routes/Library.tsx`, `src/features/library/`.

The tab is in the address: `?tab=saved|notes|history|reciters|review|khatma`.

- **Saved:**
  - saved ayahs, with search, collections (All, General and your own), and sort (newest or mushaf order);
  - **New collection:** a name of up to 40 characters, checked;
  - each ayah can be moved to another collection or removed, with Undo;
  - **Saved hadiths** below, each with book, number and opening text, and a Remove button.
- **Notes:**
  - every ayah note, searchable;
  - newest edited first;
  - when empty: "Open the Quran".
- **History:**
  - the surahs read, grouped under Today, Yesterday and earlier dates, each with the ayah reached;
  - "Clear history" (asks first).
- **Reciters:** favourite reciters; "Make default", or "In use" for the current one.
- **To review:**
  - the ayahs graded in memorization mode;
  - filter by state (due today, and the others);
  - "Start review (n ayahs)" starts a review session in the reader;
  - tapping one ayah reviews just that one;
  - each can be removed from review.
- **Review schedule:**

  | Answer | Comes back |
  |---|---|
  | Missed | tomorrow |
  | Hard | at half the interval (2 days the first time) |
  | Got it | one step up: 3, 7, 14, 30, 60, 120, 240, 365 days |

  Reviewing early never stretches the interval. "Mastered" means an interval of a month or more.
- **Khatma** (`KhatmaPlanner.tsx`, `khatma.ts`):
  - **Plan by:** number of days, end date, or pages per day.
  - **Start from:** the beginning, or where you stopped.
  - A preview: "about n pages a day · ends on …".
  - **During the plan:**
    - "Day n of total", days left and a percentage;
    - today's wird (pages from–to), with "Start reading" at the exact page;
    - "Mark today's wird done";
    - a strip showing every day of the plan;
    - "Cancel khatma" (asks first).
  - When finished: "Khatma complete. May Allah accept it from you."
  - The 604 pages are spread over the days left.
- **Footer:** a note that the library lives on this device, with a link to back it up.

### 2.20 More (phones): `/more`

File: `src/routes/More.tsx`.

- **Tiles:** Adhkar, Sunnahs, Library, Memorization, Tasbih, Qibla, Downloads.
- **App:** Settings, About, Privacy, Data sources, Share the app, Install the app (hidden once installed), Send feedback (email).
- The tagline, "no account" line and version.

### 2.21 Settings: `/settings`

File: `src/routes/Settings.tsx`.

Six groups, each reachable with a `#` link: `#appearance`, `#reading`, `#listening`, `#prayer`, `#data`, `#app`. A "new version available" line with Update appears at the top when there is one.

- **Appearance & language:**
  - language;
  - theme;
  - interface text size;
  - digits, with a live example;
  - reduce motion (or follow the system);
  - vibration.
- **Reading:**
  - Quran font and size;
  - line spacing: compact, normal, relaxed;
  - default tafsir;
  - translations;
  - word by word;
  - follow the recitation.
- **Listening:** default reciter, continue to the next surah, speed.
- **Prayer times:**
  - city;
  - calculation method;
  - adhan alerts;
  - clock.
- **Data:**
  - Offline (a summary of downloads, linking to the downloads page);
  - **Export backup:** saved items, notes, history, khatma, review and settings;
  - **Send your data to another device:** the share sheet with the backup file, where the browser can share files;
  - **Import backup:** checked before anything is replaced, then the page reloads;
  - **Clear all data:** asks first, then wipes storage, the database and caches.
- **App:**
  - install, or "installed";
  - check for updates;
  - About, Privacy, Send feedback;
  - version.

**Quick settings** (desktop gear, `src/components/layout/QuickSettings.tsx`): theme, language, Quran text size with a preview, and a link to all settings.

### 2.22 Offline downloads: `/settings/offline`

File: `src/routes/OfflineDownloads.tsx`, with `src/lib/offline.ts`.

- **Storage:** "used of available", with a warning when nearly full.
- **Protect downloads from automatic clean-up:** asks the browser to keep them.
- **Tafsir and translations:** download, progress, remove; "More translations…".
- **Recitations:**
  - change reciter;
  - download the whole mushaf (warns with the size first);
  - the surahs downloaded per reciter;
  - a note when a reciter's server doesn't allow downloads (cdn.islamic.network).
- **Adhan sound:** the adhan voices, with download and remove.
- **Each download** shows starting, downloading %, failed with retry, or available offline, and can be removed.
- **Delete all downloaded data** (asks first, with the size).
- After the brand move, a notice asks to download surahs again, because the old domain's audio cache doesn't carry over.

### 2.23 About: `/about`

File: `src/routes/About.tsx`.

- What the site is.
- Privacy (`#privacy`).
- Data sources (`#sources`).
- The font credit.
- Version, with "Check for updates" / Update.

### 2.24 Not found: any other address

File: `src/routes/NotFound.tsx`.

- "This page doesn't exist", with a specific hint for a wrong surah number (1–114) or juz number (1–30).
- A search box and "Go to Home".

### 2.25 Shared pieces on several pages

- **Ayah and hadith image** (`src/features/image/`):
  - templates: Paper, Night, White;
  - sizes: 1:1, 4:5, 9:16;
  - optional translation;
  - a warning when the text is too long for the size;
  - Download, Copy image, Share.
- **Toasts** (`Toast.tsx`): short messages, some with an action (Undo, Open adhkar, Update).
- **Sheets** (`Sheet.tsx`): bottom sheets on phones and dialogs on desktop. Back closes them on phones.

---

## 3. Every file and what it does

### App shell: `src/`

| File | Feature |
|---|---|
| `main.tsx` | Start-up: storage migration, receiving data from the old domain, the query cache, i18n, the service worker |
| `sw.ts` | Service worker: precache, offline pages, data/API/hadith/audio caching, notification taps |
| `app/App.tsx` | Route table, theme/language/text size/reduce motion, scroll memory, canonical links, `/continue` and old-address redirects |
| `app/Layout.tsx` | Chooses phone or desktop layout; overlays (palette, city picker, player sheet, reciter picker), offline line, Ctrl K and "/" keys, bottom dock |

### Layout: `src/components/layout/`

| File | Feature |
|---|---|
| `nav.ts` | The one navigation config: sections, extras, phone tabs, which tab a URL belongs to, the Back rule |
| `Header.tsx` | Desktop header: logo, section links, search pill, language, theme, quick settings; sticky and shrinking |
| `Footer.tsx` | Desktop footer: links, language buttons, privacy line, version |
| `LanguageMenu.tsx` | Language menu in both top bars |
| `QuickSettings.tsx` | Desktop gear popover (theme, language, text size); theme and digit options shared with Settings |
| `ThemeToggle.tsx` | Light/dark toggle button |
| `Brand.tsx` | Logo: seal mark and wordmark |

### Phone shell: `src/components/mobile/`

| File | Feature |
|---|---|
| `MobileShell.tsx` | App bar, tab bar, mini-player dock, page slide and crossfade animations, edge swipe back, tab bar hiding while reading, keyboard detection |
| `Grouped.tsx` | Grouped list rows (More and Settings on phones) |

### Shared interface: `src/components/` and `src/components/ui/`

| File | Feature |
|---|---|
| `CommandPalette.tsx` | Ctrl K search palette (section 1.4) |
| `Button.tsx` | Buttons: primary, secondary, tonal, ghost, danger; sizes; loading state |
| `IconButton.tsx` | Round icon buttons with labels for screen readers |
| `IconBadge.tsx` | Coloured icon tiles |
| `Chip.tsx` | Filter chips |
| `Card.tsx` | Tile and card grids (`TILE_GRID`, `QUICK_GRID`) |
| `Controls.tsx` | Switches, segmented control, sliders, steppers, sort menu, progress bar and ring, badges, the Tasbih icon |
| `Filters.tsx` | Filter bar: tabs, search, filters and result count, scrolling sideways on phones |
| `Page.tsx` | Page header, section header, list rows, previous/next links, empty state, load error / offline message, breadcrumbs, back link |
| `Display.tsx` | Display helpers (text blocks, notes) |
| `SearchField.tsx` | Every search box: icon, clear button, Esc clears first |
| `Sheet.tsx` | Bottom sheet / dialog; Back closes it on phones |
| `Toast.tsx` | Toasts with actions, sticky toasts |
| `dropdown.tsx`, `menuStyle.ts`, `tabStyle.ts` | Menu and tab styles |
| `Fwd.tsx`, `icons.ts` | Direction-aware arrow; shared icon sizes |
| `OfflineNote.tsx` | "Needs internet" line |
| `uiStore.ts` | Open state of the palette and city picker |

### Home: `src/features/home/`

| File | Feature |
|---|---|
| `Daily.tsx` | Ayah of the day with its actions and search box; Home's Quran tabs |
| `Today.tsx` | Home prayer section, continue reading / adhkar panels, time-of-day phase, Ramadan check |
| `PrayerRow.tsx` | "Set your location" prompt |

### Quran: `src/features/quran/` and `src/features/quran/reader/`

| File | Feature |
|---|---|
| `IndexRows.tsx` | Surah rows (progress, place, row menu), juz rows (progress ring), loading rows |
| `SavedRows.tsx` | Saved-ayah rows, move to collection, remove with Undo, sort |
| `TextSearchResults.tsx` | Quran text results with highlighted match, 20 at a time |
| `reader/AyahBlock.tsx` | One ayah in ayah view: text, translations, word by word, tajweed, recitation highlight, hidden words |
| `reader/MushafView.tsx` | Continuous view by Madani page |
| `reader/AyahActions.tsx` | Ayah actions bar and sheet |
| `reader/WordPopover.tsx` | Word meaning on tap |
| `reader/TafsirDrawer.tsx` | Tafsir panel (9 sources) |
| `reader/ReaderSettings.tsx` | Display settings sheet |
| `reader/JumpSheet.tsx` | Go to (surah/ayah, juz, page); keyboard shortcut list |
| `reader/NoteDialog.tsx` | Ayah notes |
| `reader/SurahDownload.tsx` | Download / remove this surah's recitation |
| `reader/MemoSheet.tsx` | Memorization panel |
| `reader/memo.tsx` | Hiding words, revealing, the "Memorizing" chip |
| `reader/MemoGrade.tsx` | Missed / Hard / Got it, with the next review date |
| `reader/ReviewBar.tsx` | Review session bar and summary |
| `reader/tajweed.ts` | Tajweed colours (rules in `tajweedText.ts`) and colour key |
| `reader/readerUi.ts` | Reader state: visible ayah, open sheets, tafsir and image requests |

### Player: `src/features/player/`

| File | Feature |
|---|---|
| `engine.ts` | The single audio element: three kinds of recording, ayah/word highlight, repeat, sleep timer, next surah, queue, lock-screen controls, preloading, offline playback |
| `store.ts` | Player state: reciter, speed, volume, continue, status |
| `reciters.ts` | The 19 hand-picked reciters and the file URLs |
| `choose.ts` | Rules for which recording plays and which surahs a reciter has (tested by `scripts/check-reciters.ts`) |
| `follow.ts` | Which ayah is playing at a given time; whether a reciter follows the ayah (tested by `scripts/check-follow.ts`) |
| `downloads.ts` | Downloading a reciter's surahs |
| `PlayerBar.tsx` | Mini player |
| `PlayerSheet.tsx` | Full player |
| `RepeatControls.tsx` | Repeat ayah / range, times, pause |
| `ReciterPicker.tsx` | Reciter picker |
| `ReciterCard.tsx` | Reciter cards on Listen; "Use for reading" |

### Prayer: `src/features/prayer/`

| File | Feature |
|---|---|
| `PrayerDay.tsx` | Next prayer, countdown, the six times, day navigation |
| `PrayerGrid.tsx` | The six times with the adhan mode for each prayer |
| `Countdown.tsx` | Live countdown |
| `CityDialog.tsx` | City picker |
| `CalcSettings.tsx` | Calculation settings |
| `AdhanSettings.tsx` | Adhan alerts panel and calendar export |
| `AdhanPicker.tsx` | Adhan voice list with download and preview |
| `adhans.ts` | The 11 adhan voices; Fajr-only voice |
| `AdhanScheduler.tsx` | Plays the adhan and shows reminders on time; adhkar reminders; app-icon countdown |
| `locationStore.ts` | Current and recent places |
| `prayerStore.ts` | Method, Asr school, offsets, Hijri adjustment, adhan settings |
| `logStore.ts` | Prayer log and qada counts |
| `useGeoLocate.ts` | "Use my location" |
| `usePrayerDay.ts` | Today's times, next prayer and dates for the current city |

### Adhkar: `src/features/adhkar/`

| File | Feature |
|---|---|
| `data.ts` | The five main categories, built-in morning/evening adhkar, Hisn al-Muslim loading |
| `store.ts` | Today's counts and tasbih state/history |

### Sunnahs: `src/features/sunan/`

| File | Feature |
|---|---|
| `data.ts` | The subjects and groups, search, sunnah of the day |
| `look.ts` | Each subject's icon, colour, time of day and related pages, and the surah a sunnah asks to recite |
| `SunnahCard.tsx` | One sunnah with its hadith and actions |

### Hadith: `src/features/hadith/`

| File | Feature |
|---|---|
| `api.ts` | Loading books, chapters and hadiths (built-in or from the hadith API) |
| `HadithCard.tsx` | Hadith card and its actions |
| `DisplaySheet.tsx` | Hadith display settings |
| `HadithImage.tsx` | Hadith image |
| `HadithSearch.tsx` | Offline hadith search on /search |
| `daily.ts` | Hadith of the day |
| `meta.ts` | Book names and grades, in Arabic |
| `parse.ts` | Splits the chain of narrators from the text |
| `store.ts` | Hadith display settings |

### Library: `src/features/library/`

| File | Feature |
|---|---|
| `store.ts` | Last read, progress, history, bookmarks, collections, notes, favourite reciters, saved hadiths |
| `review.ts` | Spaced review schedule (tested by `scripts/check-review.ts`) |
| `reviewSession.ts` | Review session queue |
| `khatma.ts` | Khatma plan, daily wird and streak |
| `KhatmaPlanner.tsx` | Khatma planner |

### Other features: `src/features/`

| File | Feature |
|---|---|
| `ramadan/RamadanCard.tsx` | Ramadan card |
| `image/ImageStudio.tsx` | Ayah and hadith image maker |
| `image/ImageDialog.tsx` | The image dialog in the reader |
| `pwa/pwa.ts` | Install prompt state (snooze for 30 days) |
| `pwa/PwaLines.tsx` | Update toast, install card, iPhone hint, hourly update check |
| `pwa/InstallDialog.tsx` | Install dialog with per-browser steps |
| `search/useSearchItems.ts` | Results shared by the palette and /search |
| `settings/store.ts` | All display and reading settings with their defaults |
| `settings/backup.ts` | Export and import backups |

### Helpers: `src/lib/`

| File | Feature |
|---|---|
| `api/quran.ts` | Chapters, juz, verses, translations, tafsirs (the 9 sources), word meanings, recitation timings |
| `api/prayer.ts` | Times for a day or month, next prayer, Hijri date, Qibla bearing |
| `api/mp3quran.ts` | mp3quran reciter catalogue and riwayat |
| `api/geocode.ts` | Online city search |
| `api/http.ts` | JSON fetching with errors |
| `prayer/calc.ts` | Prayer times on the device (adhan-js) |
| `prayer/methods.ts` | Method per country, method names |
| `prayer/ics.ts` | Calendar (.ics) export |
| `quran-local.ts` | Loads the built-in Quran files |
| `quran-words.ts` | Splits ayahs into words that match quran.com's positions |
| `arabic-normalize.ts` | Strips diacritics and unifies letter forms for search |
| `cities.ts` | Built-in city list and nearest city |
| `offline.ts` | Downloads: audio, text packs, adhans, progress, storage use |
| `storage.ts` | Storage prefix, old-key migration, data from the old domain, reading backups |
| `backupFormat.ts` | Checks a backup file before importing (tested by `scripts/check-backup.ts`) |
| `migrate-first.ts` | Runs the storage migration before anything else reads storage |
| `format.ts` | Numbers and digits, "n of total" |
| `haptics.ts` | Vibration |
| `i18n/index.ts`, `i18n/{ar,en,fr}.json` | Languages and all interface text |
| `queryClient.ts` | Query cache kept in IndexedDB |
| `scrollFade.ts` | Fade at the edges of rows that scroll sideways |
| `useDebounced.ts`, `useIsMobile.ts`, `useMediaQuery.ts`, `useOnline.ts` | Small hooks |

### Workers, config, data, dev

| File | Feature |
|---|---|
| `workers/search.worker.ts` | Quran text search in the background |
| `workers/clock.worker.ts` | A steady tick so the adhan plays on time |
| `config/app.ts`, `config/brand.ts` | Site name, slug, address, storage prefix, old name |
| `data/hero-ayah-keys.json` | Ayahs used for the ayah of the day |
| `data/adhkar/morning-evening.json` | Built-in morning and evening adhkar |
| `data/sunan.json` | The sunnahs and their hadiths, written by `scripts/build-sunan.mjs` |
| `data/hadith/sections-ar.json` | Arabic chapter names for the hadith books |
| `dev/Gallery.tsx` | Component gallery at `/dev/ui`, development builds only |
| `styles/index.css` | The only place colours and design tokens live: themes, section colours, tajweed colours, print styles |

### Bundled data: `public/`

| Path | Contents |
|---|---|
| `data/chapters.json`, `data/juz.json`, `data/quran/001–114.json` | The Quran text and metadata |
| `data/search/quran-clean.json` | Text without diacritics, for search |
| `data/cities.json` | 6,555 cities |
| `data/hadith/` | The book list, the three forty-hadith books, the hadith-of-the-day pool, the search index, plus folders for the seven large collections |
| `audio/adhan-1.mp3`, `audio/adhan-2.mp3` | Short (built in) and full adhan |
| `moved.html` | The page the old domain sends visitors to |

### Scripts: `scripts/`

| File | Feature |
|---|---|
| `build-quran-data.ts` | Builds the Quran files; refuses to write unless there are 6236 ayahs and the counts match |
| `build-cities.ts` | Builds the city list |
| `build-hadith-data.ts` | Builds the hadith files |
| `generate-assets.mjs` | App icons and images |
| `tokens.mjs` | Reads design tokens for the checks |
| `check-contrast.ts` | Every text/background colour pair meets contrast rules |
| `check-hadith.ts` | Hadith data and chain detection |
| `check-review.ts` | Review schedule |
| `check-follow.ts` | Ayah following |
| `check-backup.ts` | Backup file check |
| `check-reciters.ts` | Reciter choice rules |
| `check-warsh.ts` | The text of Warsh is unaltered, and every Hafs ayah has its place in it |
| `check-recite.ts` | Tasmee' by voice: same words as Tilawa in every ayah, and the marking rules |
| `check-morocco-method.ts` | Moroccan times within a minute of the official ones |

`npm run lint` runs the type check and every `check-*` script except the Morocco one (`npm run check:morocco`), which needs the internet.
