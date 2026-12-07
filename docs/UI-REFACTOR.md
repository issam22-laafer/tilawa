# UI refactor: colour system, recitation, hadith, memorization

Builds on the navigation and consistency passes (`docs/AUDIT.md`, `docs/GUIDE.md` → "Building blocks").
Those already gave every page one frame, one card, one list row, one sheet, one button set and one
nav config, so this pass changes **what those pieces look like** rather than rebuilding them.

## 1. Audit

### Hardcoded colours

| Where | What | Plan |
|---|---|---|
| `src/features/image/ImageStudio.tsx:30-32` | the light/dark palettes for exported images (canvas needs literal colours) | move to `--img-*` tokens in the tokens file, read with `getComputedStyle` |
| `src/app/App.tsx:55` | `theme-color` values | read `--bg` from CSS after the theme class is set |
| `index.html` (meta + pre-paint script), `vite.config.js` (manifest), `scripts/generate-assets.mjs` | paper/night colours | `vite.config.js` reads them from `src/styles/index.css` and fills placeholders, so the CSS stays the only source |
| everything else | already `var(--…)` through Tailwind (`bg-bg`, `text-accent`, `border-rule`…) | — |

No other raw hex, `rgb()` colour or Tailwind palette colour (`bg-black/20` was removed in the last pass)
is used in components. One-off spacing and duplicated components were removed in the consistency
pass; the remaining work is colour and three features.

### The three named problems

| Problem | Where | Cause |
|---|---|---|
| Playing ayah reads as a selected button | `.ayah-playing` in `index.css`, word tone in `AyahBlock.tsx`, `MushafView.tsx` | it reuses the solid selected tint (`--accent-tint`) and inverts the text; continuous mode only colours words |
| Isnad vs matn hard to tell apart | `HadithCard.tsx` | isnad is `text-accent` (green), matn is ink: two dark colours at the same size; quotes and grades unstyled |
| Memorization buried | `hideText` switch in `ReaderSettings.tsx`, repeat in `PlayerSheet.tsx`, explanation in Library | no entry point, no state shown, hide is blur-only |

### What already exists and is reused

- `splitIsnad()` in `features/hadith/meta.ts` (marker heuristic, nothing removed) and the `showIsnad` setting.
- Per-ayah reveal state in `AyahBlock.tsx`; `hideText` in the settings store.
- Repeat ayah / range with `from`, `to`, `times` in the player store and engine.
- One `--accent` token behind every "active / now / selected" style.

## 2. Plan

**Section colours with one hook.** Each section's container gets `data-section="…"`, which re-points
`--accent`, `--accent-tint` and `--on-tint` to that section's hue. Every chip, active tab, progress
bar, "next prayer" cell and link inside follows. Primary buttons move to `--primary` (always green).
`data-section` is set on `<main>` from the URL (`activeSection()`), on each tab and header link, each
Home tile, each More and Settings group.

**Gold only for recitation.** `--recite*` is used by the playing ayah (both modes), the mini-player
progress and the active reciter, and by the ayah-number ornaments (the mushaf gold).

**Phases** (no commits from me; you commit): (a) tokens + theme + contrast script, (b) shared
components take the hue, (c) reader highlight + memorization mode, (d) hadith structure, (e) pages,
(f) PWA colours.

**Kept from your instructions:** six phone tabs (you added الأحاديث after the five-tab brief).

## 3. Tokens

Defined once in `src/styles/index.css` (light `:root`, dark `.dark`), mapped into Tailwind with
`@theme inline`. Text pairs are ≥ 4.5:1, the playing bar ≥ 3:1 (`npm run check:contrast`).

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` / `--surface` / `--surface-2` | `#F7F3EC` / `#FFFDF8` / `#EFE8DC` | `#131311` / `#1B1A17` / `#24221E` | page / sheets, cards / selected ayah, pressed |
| `--rule` / `--line` | `#E3DACB` / `#8F8571` | `#2E2B26` / `#736C60` | hairlines / control outlines (3:1) |
| `--ink` / `--muted` | `#1F1D1A` / `#6B645A` | `#ECE6DA` / `#A39C8E` | text / secondary text |
| `--quran` + tint | `#2E6B55` `#DCEBE2` `#1F4D3C` | `#7FC3A4` `#1C2E26` `#A9DCC3` | Quran, Listen, primary |
| `--hadith` + tint | `#3B5B92` `#DFE6F2` `#22385E` | `#9AB5E4` `#1C2536` `#C9D8F2` | Hadith, the Prophet's words |
| `--prayer` + tint | `#25697A` `#D9ECEF` | `#7CC4D2` `#18292D` | Prayer, Qibla |
| `--adhkar` + tint | `#7B4F7F` `#EDE0EE` | `#CDA6D1` `#2B2030` | Adhkar, Tasbih, memorization chip |
| `--library` + tint | `#A04E3A` `#F4DFD8` (text `#8C4433`) | `#E79F89` `#33221D` | Library, bookmarks |
| `--recite` / `--recite-text` / `--recite-wash` | `#A9791C` / `#7A5812` / `#F3DFA2` | `#E2B860` / `#E2B860` / `#43361A` | now reciting only (+ ornaments) |
| `--isnad` | `#5C6478` | `#9AA3B8` | chain of narrators |
| `--primary` / `--on-primary` | quran / `#FFFFFF` | quran / `#131311` | the one primary action |
| `--success` / `--warn` / `--error` (+ tints) | `#2E6B55` / `#8A5A00` / `#9C3D2E` | `#7FC3A4` / `#E0B060` / `#E08A7A` | states, grade badges |

## 4. Change summary

**(a) Tokens and theme.** New palette in `src/styles/index.css` (paper/night, section hues, gold
recitation, isnad, grade tints), mapped into Tailwind. Old names (`--accent`, `--faint`, `--highlight`…)
are aliases, so existing classes kept working. `data-section` scopes re-point the accent per section.
`scripts/check-contrast.ts` follows `var()` aliases, checks 45 pairs per theme (all pass) and fails on
any raw hex colour in `src` outside the tokens file. The status bar (`index.html`, `App.tsx`), the
manifest (`vite.config.js`) and the icon generator read their colours from the tokens
(`scripts/tokens.mjs`); the image studio's palettes are `--img-*` tokens.

**(b) Shared pieces take the hue.** `<main>` (from the URL), tab bar items, desktop header links and
"More" menu, Home cards and tiles, More and Settings groups (`Group`/`Row` `section` prop, `EXTRAS[].section`),
the page-title icon (`PageHeader`). Primary buttons use `--primary`.

**(c) Reader.** Playing ayah: gold wash, 4px gold bar on the inline-start edge (square there), ink text,
200ms transition; recited words in gold text; continuous mode washes the playing ayah inline as one
band per line (`box-decoration-break: clone`). Bookmark and note markers in terracotta; the ayah with
its menu or tafsir open on `--surface-2`. Ornaments ﴿ ﴾ in gold. Auto-follow keeps the recited ayah
~30% down, below the bars. Memorization mode: see `docs/GUIDE.md` → "Memorization mode"; repeat range
gained a pause between repeats (engine `afterGap`), and repeat settings are remembered (always starting off).

**(d) Hadith.** `features/hadith/parse.ts`: isnad/matn split with a safe fallback, the Prophet's quoted
words (`splitQuotes`, unpaired quotes → none), five grade tones; checked by `scripts/check-hadith.ts`
(in `npm run lint`) on the bundled 40-hadith books. Card: book + number in lapis, collapsible isnad
(slate, 85%, remembered), quotes tinted lapis (long ones get a lapis rule), colour-coded grades,
copy / share / image buttons (labels from md).

**(e) Pages.** Mostly through the section scope: next prayer in teal, adhkar progress in plum, library
tabs in terracotta, hadith accents in lapis. Home gained a الحفظ tile; Library gained للمراجعة; empty
states read as invitations ("احفظ أول آية").

**(f) PWA.** `theme-color` follows the theme from the first paint and on every manual or system switch;
manifest colours come from the tokens.

### Page-by-page pass (after the colour system)

One icon badge (`IconBadge`), one filled search field, one `.input` style used everywhere; then per page:
Quran index (one search field; a word offers a Quran-text search; `?mode=text` redirects to /search),
Adhkar (category + tasbih card grid with progress), Tasbih (preset chips, calm counter card, plum ring),
Prayer (location card, next-prayer card, times and extras as cards, tools as grouped rows, adhan and
calculation in cards), Calendar (visible month switcher, quiet export buttons), Library (collections
only once something is saved; khatma links to memorization mode), Offline (icon download actions),
Reciter (details in the header subtitle), Hadith books (lapis badges), location prompts as cards.

### Full redesign: "Zellige"

The visual language changed for every page: glazed section tiles with a khatam lattice
(`.hero-surface`, tokens `--hero` / `--on-hero`, contrast-checked), a tile hero on every page
(`PageHeader`), Home as a tile wall, the surah title as a tile frame, section headings with a zellige
diamond, pill buttons / segmented controls / search, 20px cards, 24px sheets, a floating capsule tab
bar and floating mini-player on phones, pill active states in the desktop header, and large titles
on phones (the bar title fades in once the page tile scrolls away).

### Layout redesign (after Zellige)

The structure changed, not only the colours: a side rail replaces the desktop top header; Home is a
bento grid of tiles; surah / juz / chapter / saved lists are card grids with khatam-star numbers;
Adhkar categories, hadith books, Home quick access and the phone More page are tint tiles; icon
badges are squircles; the ayah of the day sits under a gold zellige band.

### Before / after

Reader highlight (old: solid green, inverted text) and hadith card (old: green isnad, plain grades) were
captured from the committed version and this one, in both themes: https://claude.ai/artifact/5vb8H3uj22cLfYHJrLJF82

### Not done (recommended)

- Regenerate the PNG icons and screenshots (`npm run assets`) so their paper colour matches `#F7F3EC`
  exactly (the old `#F6F2EA` is one step away).
- Lighthouse runs (accessibility / best practices) and a check on an installed PWA on a real phone.
- Saving hadiths (the brief lists "save" among hadith actions; there is no hadith bookmark store yet).
- The phone tab bar has six tabs (your request) rather than the brief's five.
