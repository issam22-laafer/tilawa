# New features

This document covers the features added in this round. Each section says what the feature does, where it is in the app and in the code, its limits, and how to check it.

Everything stays on the device, like the rest of Rahiquna: there are no accounts, no server, and nothing new is sent anywhere. All new data lives in `localStorage` under the `rahiquna-` prefix, so the existing backup (Settings › Data) includes it automatically.

| # | Feature | Where in the app | Status |
|---|---|---|---|
| 1 | Word-by-word meaning | Reader › Display settings | Already existed |
| 2 | Tajweed colours | Reader › Display settings | **New** |
| 3 | Memorization mode | Reader › وضع الحفظ والمراجعة | Already existed |
| 4 | Mushaf pages | Reader › قراءة متصلة | Already existed |
| 5 | Reading streak and daily goal | Library › الختمة | Already existed |
| 6 | Prayer log and qada | Prayer times › سجل الصلوات | **New** |
| 7 | App-icon countdown and more shortcuts | Adhan panel, installed app | **New** |
| 8 | Separate Fajr adhan voice | Prayer times › تنبيه الأذان | **New** |
| 9 | Ramadan tracker | Home and prayer times, during Ramadan | **New** |
| 10 | Morning and evening adhkar reminders | Prayer times › تنبيه الأذان | **New** |
| 11 | Saved hadiths | Hadith cards › bookmark; Library › العلامات | **New** |
| 12 | Hadith search | Search | **New** |
| 13 | Send data to another device | Settings › Data | **New** |
| 14 | "Share to Rahiquna" (share target) | System share sheet → Search | **New** |
| 15 | Continuous listening, sleep timer, lock-screen controls | Player | Already existed |

---

## New features

### 2. Tajweed colours

- **What:** an optional colouring of the tajweed rules in the ayah text. Each family of rules has its own colour:
  - madd: four shades from red to gold, by length;
  - ghunnah and idgham with ghunnah: green;
  - ikhfa: purple;
  - iqlab: blue;
  - idgham without ghunnah: grey-blue;
  - qalqalah: blue;
  - hamzat al-wasl and silent letters: grey.
- **Where:** Reader › Display settings › «ألوان التجويد». When it is on, a colour key appears under the switch.
- **How it works:**
  - The text comes from the quran.com API (`/quran/verses/uthmani_tajweed`), fetched once per surah, only while the option is on.
  - The service worker already caches `api.quran.com`, so a surah read once stays coloured offline.
  - The API's markup is rebuilt into safe HTML: only the rule tags survive, as classed spans; everything else is escaped.
  - Each word is wrapped in its own `data-w` span, numbered like the reader's word list. So tapping a word for its meaning and the word-by-word recitation highlight work on coloured text too. All 6236 ayahs were checked to number their words the same way as the reader.
  - Colours are CSS variables, with lighter values in the dark theme.
- **Limits:**
  - Applies to the ayah-by-ayah view, not to continuous (mushaf) reading.
  - Memorization mode takes priority over tajweed.
- **Code:**
  - `src/features/quran/reader/tajweed.ts` (fetching, sanitizing, legend);
  - `AyahBlock.tsx` (`tajweedHtml` prop);
  - `ReaderSettings.tsx` (switch and legend);
  - `src/styles/index.css` (the `.tj-*` colours);
  - the `tajweed` setting in `src/features/settings/store.ts`.

### 6. Prayer log and qada (سجل الصلوات)

- **What:**
  - Tick each of today's five prayers when it is prayed.
  - Fill in the last 14 days on a grid.
  - See a streak of complete days.
  - Keep a qada counter per prayer: add each missed prayer, and take one off each time you make it up.
- **Where:**
  - `/prayer-times/log`;
  - a tile on the prayer page next to Monthly table and Qibla;
  - the More page;
  - an app-icon shortcut.
- **Data:** `rahiquna-prayer-log`, holding `days` (DD-MM-YYYY in the city's time zone → prayers done) and `qada` (counts). It is included in backups.
- **Code:** `src/features/prayer/logStore.ts`, `src/routes/PrayerLog.tsx`.

### 7. App-icon countdown and shortcuts

- **Countdown:** in the installed app, the icon badge shows the minutes left in the last hour before each prayer. It's opt-in: «العدّ التنازلي على أيقونة التطبيق» in the adhan panel. The row only appears where the browser supports badges (Chromium; Safari 17+ on installed web apps). The badge updates while the app is open or in the background.
- **Shortcuts:** long-pressing the app icon now also offers Qibla and the Prayer log (`vite.config.js` › `shortcuts`).
- **Code:** `AdhanScheduler.tsx` (badge effect), `AdhanSettings.tsx` (switch).

### 8. Separate Fajr adhan voice

- **What:** Fajr can use its own voice. The catalog gains a Fajr adhan with at-tathwib («الصلاة خير من النوم»). This recording is offered only for Fajr and never appears in the voice list for the other prayers.
- **Where:** adhan panel › «أذان الفجر». The default is «مثل باقي الصلوات» (same as the others).
- **How:** same download-on-choose as the other voices; the file plays offline once downloaded.
- **Code:**
  - `adhans.ts`: `fajrOnly`, `adhansFor()`, `soundFor()`;
  - `AdhanPicker.tsx`: the `target` prop;
  - `AdhanScheduler.tsx`: Fajr plays `soundFor(adhan, "Fajr")`;
  - store field `adhan.fajrSound`.

### 9. Ramadan tracker

- **What:** a card shown only during Ramadan (Umm al-Qura month, with the user's Hijri day adjustment). It contains:
  - a countdown to iftar, or to the end of suhoor;
  - **today's juz** (juz = day of Ramadan, with a link) with a tick;
  - **Taraweeh tonight**, with a tick;
  - thirty dots for the month: filled for Taraweeh, ringed for the juz.
- **Where:** Home (under prayer times) and the prayer page. The Ramadan timetable in Monthly table already existed.
- **Data:** `rahiquna-ramadan`, kept per Hijri year.
- **Testing out of season:** set `localStorage["rahiquna-ramadan-preview"] = "1"` and reload. Remove the key to hide the card again.
- **Code:** `src/features/ramadan/RamadanCard.tsx`.

### 10. Morning and evening adhkar reminders

- **What:** a reminder 15 minutes after Fajr for the morning adhkar, and 15 minutes after Asr for the evening adhkar.
  - With the app on screen, it shows a toast with «افتح الأذكار».
  - Otherwise it shows a system notification; tapping it opens `/adhkar/morning` or `/adhkar/evening`.
- **Where:** adhan panel › «تذكير بأذكار الصباح والمساء» (off by default).
- **Code:**
  - `AdhanScheduler.tsx`, which also makes notification taps open the right page (`openPath`);
  - `src/sw.ts`, which handles notification clicks for service-worker notifications;
  - store field `adhan.adhkarReminders`.

### 11. Saved hadiths

- **What:** a bookmark button on every hadith card (daily hadith, books, sections, single hadith).
  - Saved hadiths are listed in Library › العلامات under «الأحاديث المحفوظة».
  - Each entry shows its book, its number and the start of the text, so the list works offline.
  - Each entry can be removed.
- **Data:** `savedHadith` in `rahiquna-library`.
- **Code:** `SaveHadithButton` in `HadithCard.tsx`, `SavedHadiths` in `src/routes/Library.tsx`, `toggleHadith` in `src/features/library/store.ts`.

### 12. Hadith search

- **What:** Search now has a «الأحاديث» section for Arabic queries. Matching ignores diacritics and letter variants (أ/ا, ة/ه, ى/ي), and every word of the query must appear.
- **Scope (offline):**
  - the three forty-hadith books in full;
  - the 365 selected hadiths from the nine books (the hadith-of-the-day pool).

  Both are small files already in the app. The prebuilt index `public/data/hadith/search/index-small.json` existed but had never been used.
- **Limits:** the large books (Bukhari, Muslim…) are not searched in full. That would mean downloading their complete texts, several MB each. The result list says what is searched.
- **Code:** `src/features/hadith/HadithSearch.tsx`, used in `src/routes/Search.tsx`.

### 13. Send data to another device

- **What:** a «أرسل نسختك إلى جهاز آخر» row in Settings › Data. It opens the system share sheet (Nearby Share, AirDrop, a chat with yourself) with the backup file. The receiving device imports it with the existing Import.
- **Where shown:** only where the browser can share files (Android Chrome, iOS Safari). Elsewhere, the existing Export download is the way.
- **Why not a QR code:** a full backup (bookmarks, notes, history, logs) is far larger than one QR code can hold.
- **Code:** `src/routes/Settings.tsx` (`shareFile`).

### 14. "Share to Rahiquna" (share target)

- **What:** once the app is installed, it appears in the system share sheet. Shared text opens in Search:
  - an ayah reference ("2:255"), even inside a sentence such as «آية الكرسي 2:255»;
  - a surah name;
  - a word or a hadith phrase.

  Links in the shared text are dropped, and a title is used when no text is sent.
- **Code:**
  - `vite.config.js` › `share_target`;
  - one-time cleanup of shared parameters in `src/routes/Search.tsx`;
  - reference detection inside sentences in `src/features/search/useSearchItems.ts`.

---

### 15. Tasmee' by voice (سمّع بصوتك)

Recite from memory into the microphone, and the site follows word by word.

- **Opens the surah for you:** tap the microphone in a search field and recite. The surah opens at the ayah being recited,
  after a few seconds. It also moves there when another surah than the open one is recited.
- **Shows mistakes as they happen:** on the word and by name in the bar. Red is a mistake (left out, changed, added or
  skipped); amber means "check this word". The list opens by itself at the end, and its ayahs can go to the review list.
- **Where:** the search fields, the reader's toolbar (the ⋯ menu on phones), the memorization panel, and the ayah menu.
- **Pronunciation notes (optional, off):** vowels, letters, shadda, madd, ghunna and qalqalah. Turn them on in the
  introduction, the memorization panel or the settings.
- **Download:** about 40 MB, once, from tilawa.dev; then it works offline. Removed in Settings › Offline.
- **Private:** the voice stays on the device.
- **Limits:** Hafs only, not for fast recitation or children's voices, and it can be wrong.
- **Checked** with reciters' recordings:
  - 22 openings of surahs, all recognised in 3–10 seconds;
  - 33 words cut out, 32 shown;
  - 45 words changed, about 9 in 10 shown, more than half of them in amber;
  - correct recitation: about one needless amber mark in five to ten minutes, no red one;
  - pronunciation notes: about one needless note a minute.
  Not yet measured with people reciting at home.

### 16. Reading in the riwayah of Warsh (رواية ورش)

Choose Hafs or Warsh in Settings › Reading, or in the reader's display panel.

- **Text and font** from the King Fahd Quran Printing Complex, unchanged, with the ayah numbers of the Warsh mushaf (6,214).
- **Same place, same bookmarks** when changing from one to the other.
- **Works offline** once chosen.
- **Same tools as Hafs:** tafsir, translations, ayah image, copy, notes, bookmarks, memorization and self-check.
  Images and copied text say «برواية ورش».
- **Listening:** 11 Warsh reciters (Al-Husary by default), each following the ayah, with repeat and offline downloads.
  Each riwayah remembers its own reciter.
- **Ayah numbers:** where Warsh numbers an ayah differently, the tafsir panel also shows its number in Hafs.
- **Hafs only for now:** tasmee' by voice, review sessions, word meanings, tajweed colours and search.

## Already in the app (verified, not rebuilt)

- **1. Word-by-word meaning:** Reader › «معاني الكلمات» shows each word's meaning under it, and «معنى الكلمة عند النقر» shows a word's meaning on tap (`WordPopover.tsx`). The meanings are quran.com's English glosses. Word roots aren't in the data the app uses.
  - **Tap-for-meaning, fixed:**
    - It works in every view: ayah by ayah, continuous (mushaf), word by word, and now tajweed.
    - The tapped word is marked while its meaning is open.
    - The meaning appears faster: the tapped ayah's words are fetched in one small request while the whole surah's list loads.
    - A failed load shows a message and «أعد المحاولة» instead of loading forever.
    - On desktop the popover stays on its word while the page scrolls, and clicking another word switches to it.
    - Selecting text to copy no longer opens it.
    - A «تفسير الآية» button opens the ayah's tafsir, which gives an Arabic explanation, since the word glosses are English only.
  - The tap is on by default with a mouse and off on touch screens (Reader › Display settings).
- **3. Memorization mode:** `MemoSheet.tsx` / `memo.tsx` provide:
  - hiding styles (all, first word, first letters, blur);
  - hiding the ayah while it is recited (tasmee');
  - repeating a range with a pause;
  - self-grading that feeds Library › للمراجعة (a spaced-review schedule).
  - **Reworked (وضع الحفظ والمراجعة):**
    - **Revealing:**
      - Tap a hidden word to show the ayah up to that word; the next hidden word acts as a one-word hint.
      - «إظهار الآية» shows the whole ayah.
      - The ayah view and the mushaf view behave the same way, and share what has been revealed.
      - The press-and-hold gesture is gone: it fired while scrolling on phones.
      - "Blur" now reveals word by word.
      - «إخفاء الآيات من جديد» in the panel hides everything again for another pass.
    - **Grading:**
      - Each answer shows when the ayah will come back (غدًا، خلال ٣ أيام…).
      - Once graded, the next review date is shown, and the next ayah scrolls up.
      - Grading again the same day replaces the earlier grade instead of stacking on it.
      - In the mushaf view, grading is in the ayah sheet (tap the ayah number).
    - **Schedule** (`src/features/library/review.ts`, tested by `scripts/check-review.ts`):
      - Missed → tomorrow.
      - Hard → half the interval.
      - Got it → one step up a ladder of 3, 7, 14, 30, 60, 120, 240 and 365 days, counted from how long the ayah actually held.
      - Reviewing early never inflates the interval.
      - Reviews fall due by calendar day, at midnight.
      - "Mastered" means an interval of a month or more.
    - **Review session** (`reviewSession.ts`, `ReviewBar.tsx`):
      - «بدء المراجعة» in Library › للمراجعة starts a queue of the due ayahs.
      - A bar at the bottom of the reader shows progress, «لاحقًا» (skip) and end.
      - Each grade moves on to the next ayah, across surahs.
      - A summary appears at the end, with a link back to the list.
      - Tapping a single ayah in the list reviews just that one.
    - **Phone UI:**
      - Hidden words are slim bars where the letters sit, not full-height blocks.
      - Each ayah has a labelled «إظهار الآية» button; the next-word button is only on mouse devices, where tapping isn't the way in.
      - The panel's actions («ابدأ التسميع», «أخفِ من جديد») stay in a fixed footer.
      - The review bar names the ayah under review (البقرة · ٢٥٥), the close button is at the end, the skip icon follows the reading direction, and the page leaves room so the bar never covers the last lines.
      - «اختبر حفظك من هنا» is hidden from the ayah sheet while the mode is on.
      - A first «صعبة» now comes back in 2 days, so it no longer reads the same as «لم أحفظها».
      - Fixed «أوائل الحروف»: the first-letter pattern also matched the letters, so whole words stayed visible.
- **4. Mushaf pages:** «قراءة متصلة» lays the text out by Madani page (604 pages, with page numbers), and «انتقال سريع» jumps to any juz or page (`MushafView.tsx`, `JumpSheet.tsx`).
- **5. Reading streak and daily goal:** the Khatma planner (Library › الختمة) sets a finish date, computes the daily wird, and tracks the streak (`khatma.ts`).
- **15. Listening:**
  - "Play all" on reciter pages and auto-continue to the next surah;
  - a sleep timer (end of surah, or minutes);
  - lock-screen and headset controls through the Media Session API (`engine.ts`).

---

## Strings

New text is in all three languages (`src/lib/i18n/{ar,en,fr}.json`), under these keys:

- `log.*`, `ramadan.*`;
- `adhan.fajrSound`, `adhan.sameAsOthers`, `adhan.adhkarReminders*`, `adhan.adhkarTime_*`, `adhan.openAdhkar`, `adhan.badge*`;
- `hadith.save`, `hadith.unsave`, `hadith.saved`, `hadith.unsaved`;
- `library.savedHadith`;
- `search.hadith*`;
- `settings.shareBackup*`;
- `reader.tajweed*`, `reader.tj_*`, `reader.meaningError`, `reader.ayahTafsir`.

Arabic counts use the full plural forms (zero, one, two, few, many, other).

## How this was checked

- `npm run lint` passes: types plus the contrast, hadith, review, follow and reciter checks.
- `npm run build` passes.
- Automated browser runs at phone (390px) and desktop (1366px) widths.

Every new feature was exercised:

- **Prayer log:** ticks, the 14-day grid, the streak, qada + and −.
- **Fajr voice:** the Fajr-only recording is listed for Fajr and not elsewhere, and at Fajr time the scheduler played the Fajr voice.
- **Adhkar reminder:** it fired 15 minutes after Fajr, and its button opened `/adhkar/morning`.
- **Ramadan card:** shown on Home and the prayer page, ticks saved.
- **Hadith saving:** saved from a card, listed in the Library.
- **Hadith search:** «الأعمال بالنيات» → an-Nawawi 1.
- **Shared text:** reduced to its words, and the reference was found inside the sentence.
- **Tajweed:** 32 coloured spans in al-Fatiha, no raw tags.
- **Word taps:** checked on phone and desktop, in the ayah, tajweed, mushaf and word-by-word views:
  - the word shown always matches the word tapped;
  - the meaning appears;
  - the popover follows its word while scrolling;
  - clicking another word switches to it;
  - selecting text doesn't open it;
  - with the API failing, an error appears, and retry then shows the meaning;
  - «تفسير الآية» opens the tafsir, and Back returns to the surah.
- **Backup sharing:** run with a stubbed share sheet; the shared file contained the prayer log.

The earlier core flows (tasbih, adhkar, search, playback, bookmarks, settings, hadith copy, reciters, calendar, Qibla) were re-run with no regressions. New pages were crawled in English and French with no overflow or missing text.
