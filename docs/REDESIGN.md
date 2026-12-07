# Quran Website Redesign — Full Design Prompt

Dec 7, 2026 · @issam laafar

## 0. How to use this prompt

Paste this whole document into Claude Code from the project root, or save it as `docs/REDESIGN.md` and tell Claude Code to follow it phase by phase. It rebuilds the look and the experience of every page. Routes, data, features and storage stay as they are.

### The prompt opening (copy as is)

> You are a senior product designer and front-end engineer. Rebuild the entire user interface of this Quran web app (React, Vite, TypeScript, PWA, Arabic, English and French with RTL). The new design is minimal, calm and content-first, with a clean, harmonious colour palette and a native-app feel on phones. Follow every section of this document. Work in the phases listed in section 18 and stop after each phase for review.

### Hard constraints

- Keep every route, URL parameter, hash, redirect and deep link listed in `SITE-STRUCTURE.md`. No URL changes.
- Keep the back rule (`useGoBack()` / `parentOf()`), scroll memory and lazy-loaded routes.
- No backend, no database, no login. Personal data stays on the device (localStorage / IndexedDB), exactly as now.
- Colours, fonts, spacing, radius and shadows are defined only in `src/styles/index.css` as CSS custom properties. Components never contain raw hex values.
- Never hardcode the site name. Read it from `src/config` (the name is still being decided).
- Every visible string goes through `src/lib/i18n` with Arabic, English and French values. No string is left in one language.
- Use logical CSS properties only (`margin-inline-start`, `padding-inline`, `inset-inline-end`, `text-align: start`). No `left` / `right` in layout code.
- No new heavy UI kits. Build on the existing `src/components/ui/` pieces and restyle them. Icons come from one outline set (Lucide is the default).
- No emoji anywhere in the interface.

### Read these files before writing code

1. `SITE-STRUCTURE.md` (this project map)
2. `src/app/App.tsx` and `src/app/Layout.tsx`
3. `src/components/layout/nav.ts`, `Header.tsx`, `Footer.tsx`, `src/components/mobile/MobileShell.tsx`
4. `src/styles/index.css`
5. `src/components/ui/*`
6. `docs/GUIDE.md`, `docs/UI-REFACTOR.md`, `docs/AUDIT.md`
7. `src/lib/i18n/*` (ar, en, fr)

### How to check each phase

- Run the type check and the production build. Both pass with no new warnings.
- Open every touched page at 375 px, 768 px and 1280 px wide.
- Check each page in Arabic (RTL) and English, in light, dark and sepia themes.
- Check keyboard only: every action reachable with Tab, Enter, Space and Esc, with a visible focus ring.
- List what changed and what is left at the end of each phase.

## 1. Vision, audience and design principles

The site should feel like a quiet, well-printed mushaf inside a modern app: the Quran text leads, the interface steps back, and every daily task (read, pray on time, say the adhkar, listen) takes one or two taps.

### Who uses it and when

| Person | Typical moment | What they need first |
| --- | --- | --- |
| Daily reader | After Fajr, on the phone, often in low light | Continue where they stopped, large clear text, dark or sepia theme |
| Memorizer (hafiz in training) | Short focused sessions, repeating a few ayahs | Hide-and-reveal text, repeat audio, review queue |
| Worshipper checking the time | Several times a day, a glance | Next prayer and countdown on Home, adhan reminders |
| Adhkar routine | Morning and evening, one hand, counting | Big tap counter, progress saved for the day |
| Listener | Commute, at home, screen off | Reciter choice (including Warsh), background play, lock-screen controls |
| Student | Desktop, longer sessions | Tafsir beside the text, search, hadith with chains, notes |

### Principles (apply to every screen)

1. **Text first.** The Quran, hadith and adhkar text is the largest, highest-contrast element on its screen. Chrome (bars, buttons, borders) is quieter than content.
2. **One accent per screen.** Each section has one muted accent colour (section 2). Everything else is neutral. No gradients, no glassmorphism panels, no glow.
3. **Hairlines over shadows.** Group with spacing and 1 px borders. Shadows only on things that float: sheets, menus, the tab bar, the mini player.
4. **Calm motion.** Short fades and slides that explain where something came from. Nothing loops, bounces or moves on its own.
5. **Two taps to any daily task.** From Home: continue reading, start morning adhkar, see the next prayer, resume audio, open memorization.
6. **Respectful by default.** No ads, no streaks that guilt, no confetti, no emoji. Honorifics (ﷺ) after the Prophet's name. Quran text is never faded or overlapped by UI. Outside list previews (which end at a whole word with "…") it is never cut.
7. **Works offline, owns nothing.** Everything personal is local. The UI says so plainly where it matters (Library, Settings, About).
8. **Native on phones, spacious on desktop.** Phones get app bars, a tab bar, bottom sheets and haptics. Desktop gets a side rail, side panels and keyboard shortcuts.

### What "human, not AI-made" means here

- Avoid: purple or neon accents, gradient buttons, sparkle icons, frosted cards everywhere, oversized rounded cards with drop shadows, stock hero illustrations, centred everything.
- Prefer: a warm paper background, real typographic hierarchy, aligned edges, generous margins, thin rules, small details done carefully (ayah markers, numerals, the surah header ornament).

## 2. Colour system

A warm paper neutral carries 90% of every screen; five muted section accents (kept from today's green, teal, plum, lapis, terracotta, but deeper and calmer) mark where you are. Three themes: Light, Dark, Sepia, plus "System". Every pair below was checked against WCAG 2.2 AA.

### Neutrals

| Token | Light | Dark | Sepia | Use |
| --- | --- | --- | --- | --- |
| `--bg` | #FAF8F3 | #0F1311 | #F5EDDA | Page background |
| `--surface` | #FFFFFF | #161B18 | #FBF6E9 | Cards, sheets, inputs, bars |
| `--surface-2` | #F3F0E8 | #1E2420 | #EEE4CC | Hover, grouped-list background, segmented track |
| `--surface-3` | #EAE6DB | #262D29 | #E5D8BA | Pressed state, hidden-word bars in memorization, skeletons |
| `--text` | #1C211E | #ECE9E2 | #33291C | Quran text, titles, body |
| `--text-2` | #55605A | #ADB3AD | #5E5140 | Translations, secondary lines, meta |
| `--text-3` | #646D67 | #8C938D | #6B5F4D | Captions, timestamps, passed prayers (still 4.5:1+) |
| `--border` | #E4DFD3 | #2A312D | #E2D5B7 | Hairlines between rows, card outlines |
| `--border-strong` | #C9C2B2 | #3B443F | #CDBD98 | Dividers that must be seen, table header rule |
| `--border-input` | #878E88 | #646D67 | #8F846D | Input, checkbox and switch outlines (3:1 non-text contrast) |

### Section accents

`<main data-section>` sets `--accent` and `--accent-tint` for the page. Home, Settings, More and About use the Quran green as the brand accent.

| Section | Accent light / sepia | Tint light | Accent dark | Tint dark |
| --- | --- | --- | --- | --- |
| quran, listen (brand) | #1E6A50 | #E6F0EA | #6CC2A0 | #1A2B24 |
| prayer | #16656E | #E2EEEF | #67BEC7 | #182A2D |
| adhkar | #7A4769 | #F2E8EF | #D49AC3 | #2B1F28 |
| hadith | #2D5596 | #E7ECF6 | #93B2EE | #1C2433 |
| library | #A14D2C (sepia #9A4828) | #F6E9E2 | #E79C7A | #2E211B |

Sepia uses its own tints: green #E6E9D6, teal #E1E6D9, plum #EFE2DA, lapis #E4E3DC, terracotta #F1DFCB.

### Semantic and special colours

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--success` | #1E6A50 | #6CC2A0 | Completed counters, "Downloaded", saved confirmations |
| `--warning` | #8A5A00 | #E3B65C | Offline line icon, storage almost full |
| `--danger` | #B3261E | #F2A29B | Destructive buttons, inline field errors |
| `--gold` | #9A7631 (sepia #8A6A2B) | #D6B46C | Decoration only: surah header ornament, ayah marker ring, juz/hizb marks. Never body text in light themes (3.9:1). |
| `--mark` | #F3E3B3 | #4A3F1F | Search match background (text keeps `--text`) |
| `--on-accent` | #FFFFFF | #0F1311 | Text and icons on a filled accent button |

### Where the accent may appear

- Filled primary button (one per screen), links, the active rail item and tab, progress bars and rings, the switch "on" track, the focus ring, the currently playing ayah's left (start-edge) bar.
- `--accent-tint` backgrounds: selected chip, current prayer row, playing or highlighted ayah, active segmented item in dark mode, "Now" badges.
- Never: large filled areas, page backgrounds, body text, more than one accent hue on one screen (Home is the only exception: each tile keeps its own section accent as a small icon colour, nothing more).

### Contrast results (checked)

- Body text on page background: 15.4:1 light, 15.4:1 dark, 12.2:1 sepia.
- `--text-3` on every surface: 4.7:1 or more in all themes.
- Every accent on `--bg`, `--surface` and `--surface-2`: 5.1:1 or more (light, sepia), 6.9:1 or more (dark). Usable as text and link colour.
- `--on-accent` on accents: 5.8:1 to 7.4:1 light, 8.2:1 or more dark.
- `--border-input` against `--bg` and `--surface`: 3.0:1 or more, so empty inputs are visible.

### Theme behaviour

- `<html data-theme="light|dark|sepia">`. "System" follows `prefers-color-scheme` and updates live when the OS changes.
- Update `<meta name="theme-color">` to `--surface` of the active theme so the phone status bar matches the app bar.
- Theme switch is instant (no transition on colours) to avoid a slow flash across the whole page.
- Set `color-scheme: light` / `dark` so native controls (scrollbars, date inputs, selects) match.

### Token skeleton for `index.css`

```css
:root, [data-theme="light"] {
  --bg: #FAF8F3; --surface: #FFFFFF; --surface-2: #F3F0E8; --surface-3: #EAE6DB;
  --text: #1C211E; --text-2: #55605A; --text-3: #646D67;
  --border: #E4DFD3; --border-strong: #C9C2B2; --border-input: #878E88;
  --green: #1E6A50; --green-tint: #E6F0EA;
  --teal: #16656E;  --teal-tint: #E2EEEF;
  --plum: #7A4769;  --plum-tint: #F2E8EF;
  --lapis: #2D5596; --lapis-tint: #E7ECF6;
  --terra: #A14D2C; --terra-tint: #F6E9E2;
  --gold: #9A7631; --mark: #F3E3B3; --on-accent: #FFFFFF;
  --success: var(--green); --warning: #8A5A00; --danger: #B3261E;
  color-scheme: light;
}
main[data-section="quran"], main[data-section="listen"] { --accent: var(--green); --accent-tint: var(--green-tint); }
main[data-section="prayer"]  { --accent: var(--teal);  --accent-tint: var(--teal-tint); }
main[data-section="adhkar"]  { --accent: var(--plum);  --accent-tint: var(--plum-tint); }
main[data-section="hadith"]  { --accent: var(--lapis); --accent-tint: var(--lapis-tint); }
main[data-section="library"] { --accent: var(--terra); --accent-tint: var(--terra-tint); }
/* [data-theme="dark"] and [data-theme="sepia"] redefine the same names with the values above */
```

## 3. Typography

Four self-hosted families, each with one job: an Uthmani Quran font, a Naskh for long classical Arabic, and IBM Plex Sans Arabic + IBM Plex Sans for the interface (designed as one family, so Arabic and Latin share weight and rhythm).

### Families

| Role | Font | Weights | Notes |
| --- | --- | --- | --- |
| Quran text (default) | KFGQPC Uthmanic Script Hafs | 400 | Pair it with the matching Hafs text field from the Quran API (check the field names in `src/lib/api`). A mismatched text and font breaks the marks. |
| Quran text (options) | Amiri Quran; IndoPak Nastaleeq | 400 | Offered in Reading settings. Each uses its own text field (Uthmani / IndoPak). |
| Surah names | A surah-name ligature font (for example the open surah-name font used by Quran.com) | 400 | Surah headers and index rows only. Fallback: the Quran font. |
| Long Arabic (tafsir, hadith, adhkar, Arabic notes) | Noto Naskh Arabic | 400, 600 | Handles full tashkeel cleanly at reading sizes. |
| Interface, Arabic | IBM Plex Sans Arabic | 400, 500, 600 | Buttons, labels, menus, headings. |
| Interface and translations, Latin | IBM Plex Sans | 400, 500, 600 | English and French UI and translation text. |

### Interface type scale

Arabic UI gets the same tokens with line-height raised by 0.1 and size multiplied by 1.06, because Arabic glyphs look smaller at the same pixel size (`:lang(ar) { --fs-mult: 1.06; --lh-add: 0.1 }`).

| Token | Phone | Desktop | Line height | Weight | Use |
| --- | --- | --- | --- | --- | --- |
| `--fs-display` | 28 px | 36 px | 1.2 | 600 | Page titles on root pages (large title) |
| `--fs-title` | 22 px | 26 px | 1.3 | 600 | Section titles, sheet titles |
| `--fs-heading` | 18 px | 20 px | 1.35 | 600 | Card titles, list group headers |
| `--fs-body` | 16 px | 16 px | 1.55 | 400 | Body, row titles, inputs |
| `--fs-small` | 14 px | 14 px | 1.5 | 400 / 500 | Row subtitles, meta, button labels in dense rows |
| `--fs-caption` | 12 px | 12 px | 1.4 | 500 | Tab bar labels, badges, timestamps. Nothing smaller anywhere. |

### Reading type scale

| Content | Default phone | Default desktop | Line height | User range |
| --- | --- | --- | --- | --- |
| Quran text, translation mode | 28 px | 34 px | 2.2 | 20 to 56 px, steps of 2 |
| Quran text, reading mode | 26 px | 32 px | 2.3 | same slider |
| Ayah of the day (Home) | 24 px | 28 px | 2.1 | follows slider at 85% |
| Translation | 16 px | 17 px | 1.65 | 14 to 22 px (scales with the Quran slider) |
| Adhkar Arabic | 22 px | 24 px | 2.0 | 18 to 36 px |
| Hadith matn (text) | 20 px | 22 px | 1.95 | 16 to 30 px |
| Hadith isnad (chain) | 16 px | 17 px | 1.9 | follows matn at 80% |
| Tafsir Arabic | 18 px | 19 px | 1.9 | 16 to 26 px |

### Rules

- Never add letter-spacing to Arabic (it breaks letter joining). Never use all caps in any language.
- Quran text is always `dir="rtl" lang="ar"` whatever the interface language. Translations carry their own `lang`.
- Measure: translations and long text max 68 characters per line; the Quran column max 760 px wide on desktop.
- Translation mode aligns text to the start edge. Reading mode justifies the Quran text (`text-align: justify`) with the last line at the start edge.
- Times, counters, page numbers and tables use `font-variant-numeric: tabular-nums` so digits do not jump.
- Digits: a setting offers Western (0123) or Eastern Arabic (٠١٢٣) digits for the Arabic interface. Default Western. Ayah markers inside the Quran text keep the font's own digits.
- Mixed-direction strings ("Al-Baqarah 2:255" inside Arabic, a phone number, a URL) are wrapped in `<bdi>` so they do not scramble.

### Loading

- Self-host all fonts as woff2 in `/fonts` (already cached for a year by `vercel.json`). Subset with `unicode-range` so Latin pages do not download Arabic glyphs and the reverse.
- Preload the Quran font and the current language's UI font in `index.html`.
- UI fonts: `font-display: swap`. Quran font: `font-display: block`, because Uthmani text drawn in a fallback font shows broken marks for a moment.
- Reserve the Quran text's space while the font loads (fixed min-height on ayah blocks, skeleton bars) so nothing jumps (CLS under 0.1).

## 4. Spacing, layout, shape, icons and motion

Everything sits on a 4 px grid, with generous outer margins and tight inner groups; shapes are softly rounded, depth comes from borders, and motion is short and purposeful.

### Spacing scale

| Token | Value | Typical use |
| --- | --- | --- |
| `--sp-1` | 4 px | Icon to its badge, tight inline gaps |
| `--sp-2` | 8 px | Icon to label, chip gap, between lines of a row |
| `--sp-3` | 12 px | Inside small controls, between related fields |
| `--sp-4` | 16 px | Phone page padding, card padding, row padding |
| `--sp-5` | 20 px | Card padding on desktop |
| `--sp-6` | 24 px | Between cards, tablet page padding |
| `--sp-8` | 32 px | Between page sections, desktop page padding |
| `--sp-10` | 40 px | Before a new major section on desktop |
| `--sp-12` | 48 px | Page top on desktop, surah header padding |
| `--sp-16` | 64 px | Footer spacing, empty-state padding |

### Layout

- Breakpoints: 768 px (phone shell to rail shell, unchanged), 1024 px (two-column layouts, side panels), 1280 px (rail expands to 256 px with labels), 1536 px (wider grids only, never wider reading).
- Content widths: reading column 760 px; lists and settings 960 px; tile grids 1200 px. Centre the content in the space beside the rail.
- Phone: single column, 16 px side padding, safe-area insets added on all four sides (`env(safe-area-inset-*)`).
- Tablet and desktop: lists become two columns from 1024 px, tiles three or four columns from 1280 px. The reader stays one column; tafsir opens as a side panel beside it.

### Shape and depth

| Token | Value | Use |
| --- | --- | --- |
| `--r-sm` | 8 px | Chips, badges, small icon buttons, hidden-word bars |
| `--r-md` | 12 px | Buttons, inputs, segmented controls, menu items |
| `--r-lg` | 16 px | Cards, tiles, list groups |
| `--r-xl` | 24 px | Top corners of bottom sheets, dialogs |
| `--r-full` | 999 px | Pills, counters, avatars, switch tracks |
| `--shadow-1` | light: 0 1px 2px rgb(0 0 0 / .06), 0 4px 12px rgb(0 0 0 / .06) | Menus, popovers, tooltips |
| `--shadow-2` | light: 0 2px 6px rgb(0 0 0 / .06), 0 12px 32px rgb(0 0 0 / .10) | Sheets, dialogs, tab bar, mini player, command palette |

Dark theme keeps the same shadow names with black at 40% to 55% opacity, plus a 1 px `--border` outline on every floating surface, because shadows barely show on dark backgrounds.

Layer order (`z-index`): content 0, sticky headers 10, rail and tab bar 20, mini player 30, sheets 40, dialogs 50, toasts 60, command palette 70.

### Icons

- One outline set (Lucide), 1.5 px stroke. 20 px inside rows, inputs and chips; 24 px in bars and the tab bar.
- Icon-only buttons always have an accessible name in the current language and a tooltip on desktop.
- Active states use the accent colour and a tint pill behind the icon, not a different icon style.
- Mirror in Arabic: back and forward arrows, chevrons, previous and next ayah or surah, "continue" arrows, undo and redo, progress bars and the audio seek bar (they fill in the reading direction).
- Never mirror: the play triangle, pause, clock and timer icons, check marks, the search magnifier, download and share icons, the Qibla compass, logos and the surah-name glyphs.

### Motion

| Token | Value | Use |
| --- | --- | --- |
| `--dur-press` | 100 ms | Pressed scale (0.97) on buttons, rows and counters |
| `--dur-fast` | 150 ms | Hover colour, toggles, fades, tab cross-fade |
| `--dur-base` | 220 ms | Popovers, page push on phones, expanding cards |
| `--dur-slow` | 300 ms | Bottom sheets, side panels, player expanding |
| `--ease-out` | cubic-bezier(0.2, 0, 0, 1) | Everything that enters |
| `--ease-in` | cubic-bezier(0.3, 0, 1, 1) | Everything that leaves (exits run at about 70% of the enter time) |

- Phone page push: the new page slides 24 px from the end edge with a fade; Back reverses it. Tab switches only cross-fade. Desktop pages fade (150 ms), no slides.
- Bottom sheets rise from the bottom with a 40% black backdrop fading in. Drag down to close, with a velocity threshold.
- Deep-linked or audio-followed ayah: the tint fades in over 200 ms, holds 1.6 s for deep links (stays while playing), fades out over 600 ms.
- Animate only `transform` and `opacity`. Never width, height, top or margin.
- `prefers-reduced-motion: reduce` (and the in-app "Reduce motion" setting): slides become 120 ms fades, scrolling jumps instead of gliding, counters and countdowns change without animation.
- Haptics where the browser supports `navigator.vibrate` (Android): 8 ms per counter tap, a double 20 ms pulse when a target is reached, nothing elsewhere. A setting turns haptics off.

## 5. Component library (`src/components/ui/`)

Restyle the existing pieces and add the missing ones so every page is built from the same twenty or so parts. Every interactive part has six states: default, hover (pointer devices only), pressed, focus-visible, disabled, loading or selected where relevant.

### Shared interaction rules

- Minimum hit area 44 × 44 px, at least 8 px between neighbouring targets.
- Focus ring: 2 px solid `--accent` with a 2 px `--bg` gap (`outline-offset: 2px`). Shown for keyboard focus only (`:focus-visible`). Never removed.
- Pressed: scale 0.97 for 100 ms plus `--surface-3` background on rows. Hover: `--surface-2` background.
- Disabled: 40% opacity, no pointer events, `aria-disabled`, and a reason in a tooltip or helper text when it is not obvious.
- Loading: keep the label, swap the leading icon for a 16 px spinner, set `aria-busy="true"`, block repeat taps.

### Buttons

| Variant | Look | When |
| --- | --- | --- |
| Primary | `--accent` fill, `--on-accent` text, no border | The one main action of a screen: Continue reading, Start, Play all, Save |
| Secondary | `--surface` fill, 1 px `--border-strong`, `--text` label | Second actions: Memorize, Download, Share |
| Tonal | `--accent-tint` fill, `--accent` label | Selected or soft actions inside cards: Mark as read, Add to khatma |
| Ghost | No fill or border, `--accent` label | Inline actions: See all, Reset, Change |
| Destructive | `--danger` text (ghost) or fill (confirm dialogs only) | Delete note, Clear history, Remove downloads |
| Icon button | 44 px square, 20 or 24 px icon, round on hover | Bars, rows, player controls |

Sizes: 36 px (dense rows, with padding to reach 44 px hit area), 44 px (default), 52 px (hero actions on Home and empty states). Labels start with a verb and stay at three words or fewer: "Continue reading", "Start adhkar", "Play all".

### Text input

- 48 px tall, `--r-md`, 1 px `--border-input`, `--surface` background, 14 px inline padding, 16 px text (16 px stops iOS zooming on focus).
- Label always visible above the field (14 px, 500, `--text-2`). Placeholders show an example, never the label: "e.g. 255".
- Helper text under the field (14 px, `--text-3`). Error replaces the helper: `--danger` text with an alert icon, 1.5 px `--danger` border, `aria-invalid="true"` and `aria-describedby` pointing at the message.
- Validate on blur and on submit, not on every key. Clear the error as soon as the value becomes valid.
- Focus: border turns `--accent` plus a 3 px `--accent-tint` ring.
- `dir="auto"` on every free-text field so Arabic and Latin input each align correctly.

### Search field (used on Home, Quran, Adhkar, Listen, Hadith, Library, Search, city picker)

- Same box as the text input, 48 px tall (52 px on Home), magnifier icon at the start, clear button (×, 44 px hit area) at the end once there is text, "Ctrl K" key hint at the end on desktop while empty.
- Attributes: `type="search"`, `inputmode="search"`, `enterkeyhint="search"`, `autocomplete="off"`, `spellcheck="false"`, an `aria-label` naming what it searches.
- Behaviour: filter local lists after 150 ms of no typing; query full text after 250 ms. Enter runs the search at once. Esc clears the text first, then leaves the field.
- Arabic normalization for every search: remove tashkeel and tatweel, treat أ إ آ ٱ as ا, ة as ه, ى as ي, and ؤ ئ as their base letters. Accept Eastern Arabic digits.
- On focus with no text: show up to 5 recent searches with a "Clear" action, then 3 suggestions for that page.
- Results announce their count to screen readers (`aria-live="polite"`): "12 surahs".

### Choice controls

| Control | Spec | Used for |
| --- | --- | --- |
| Segmented control | 2 to 4 options, 40 px tall, `--surface-2` track, selected segment `--surface` with `--shadow-1` (dark: `--surface-3`), 14 px / 500 labels, full width on phones, arrow keys move between options | Surahs / Juz / Saved, Translation / Reading, prayer time format |
| Underline tabs | 44 px, label plus 2 px `--accent` underline on the active tab, scrolls sideways on phones with the next tab peeking, synced to `?tab=` | Library (six tabs), Settings groups on phones |
| Filter chip | 36 px visual / 44 px hit, `--r-full`, 1 px `--border`; selected = `--accent-tint` fill, `--accent` text, leading check icon | Meccan / Medinan, riwayah, recitation style |
| Sort button | Chip look with an up-down icon and the current value ("Mushaf order"), opens a menu of radio items | Quran index, Library, Listen |
| Switch | 52 × 32 track, 24 px thumb; on = `--accent` track; label on the start side, switch on the end side, the whole row toggles it; `role="switch"` | Settings, adhan per prayer, show translation |
| Radio list | Rows with a check mark on the end side for the chosen one (iOS style) | Choices inside sheets: theme, translation, method |
| Checkbox | 22 px box, `--r-sm`, 2 px `--border-input`; checked = accent fill with white tick | Multi-select: which prayers to export, which data to clear |
| Stepper | \[−\] value \[+\], 44 px buttons, the value is also typeable, long-press repeats every 120 ms, `role="spinbutton"` with min and max | Tasbih target, repeat count, minute adjustments, khatma days |
| Slider | 4 px track, 24 px thumb (44 px hit), value bubble while dragging, small "A" and large "A" at the ends, arrow keys change by one step | Quran font size, playback speed, pause between repeats |
| Select | Phones: opens a bottom sheet with a radio list, plus a search field when there are more than 12 options. Desktop: a popover listbox, 360 px max height, type-ahead. | Translation, tafsir source, reciter, calculation method, city |

When any filter is not at its default, show a summary line under the controls: "86 surahs · Meccan · Revelation order" with a ghost "Reset" button.

### Lists, cards and badges

- **ListRow:** 56 px tall for one line, 72 px for two. Slots: leading (40 px tinted icon square, number badge or initials avatar), title (16 px / 500), subtitle (14 px, `--text-2`), trailing (value, Arabic name, switch, button or chevron). Hairline separators start at the text edge, not the screen edge. The whole row is one link; buttons inside it have their own focus and do not trigger the row.
- **Grouped list:** rows inside a `--surface` block with `--r-lg` corners on a `--surface-2` page, caption above each group (13 px / 500, `--text-3`) and an optional footnote under it. Used for Settings, More and Library on phones.
- **Card / tile:** `--surface`, 1 px `--border`, `--r-lg`, 16 px padding (20 px desktop), no shadow. A clickable card gets a `--border-strong` border on hover and the pressed scale. Header row: 20 px icon in its section accent plus a 13 px / 500 label.
- **Badge:** 22 px tall, 12 px / 500, `--r-sm`, tint background with accent text. Always a word, never colour alone: "Meccan", "Medinan", "Sahih", "Hasan", "Offline", "Now", "Downloaded".
- **Progress:** linear bar 4 px (`--surface-3` track, `--accent` fill, rounded ends); ring 40 to 160 px with a 4 to 8 px stroke and the value as text in the middle. Both expose `role="progressbar"` with `aria-valuenow`.
- **Initials avatar:** reciters have no photos. A 48 px circle in `--accent-tint` with one or two initials in the current script.

### Overlays

- **Bottom sheet (phones):** grab handle (36 × 4 px, `--surface-3`), title row with a close button on the end side, scrollable body, sticky footer for the main action. Heights: fit content up to 90% of the screen; the tafsir and the player have two stops (half and full). Drag down or tap the backdrop to close. Focus moves into the sheet and returns to the opener on close.
- **Same content on desktop:** short choices become popovers anchored to their button; forms become centred dialogs (560 px max); tafsir, notes and the player queue become a 400 px side panel on the end side.
- **Confirm dialog:** a title, one sentence saying what will be lost, Cancel plus the action. Destructive actions use the danger style, sit on the end side and never get initial focus.
- **Menu (⋯):** 44 px items, icon plus label, separators between groups, destructive item last in `--danger`. Arrow keys, Home, End, Esc and type-ahead work.
- **Toast:** inverted colours (`--text` background, `--bg` text), `--r-md`, bottom centre above the tab bar and mini player, 4 s, one at a time, optional action ("Undo"), swipe to dismiss, `aria-live="polite"`.
- **Tooltip:** pointer devices only, after 500 ms, inverted colours, 13 px.

### Page building blocks

- **PageHeader:** phones show a large title (28 px) under the app bar on root pages that shrinks into the bar on scroll; sub-pages show a centred title in the bar. Desktop shows the title (36 px), an optional one-line subtitle in `--text-2`, actions on the end side, and breadcrumbs above deep pages ("Hadith › Sahih al-Bukhari › Revelation").
- **SectionHeader:** 18 px / 600 title with an optional ghost "See all" on the end side.
- **PrevNext:** two equal 64 px buttons at the end of a reader page: a small "Previous" / "Next" caption over the target's name, arrows mirrored in Arabic.
- **Skeleton:** `--surface-3` shapes with the final layout's exact sizes; a slow opacity pulse (1.2 s), static under reduced motion. No shimmer.
- **EmptyState:** a 32 px icon in a tint circle, an 18 px / 600 title, one sentence, one button. Example: "No saved ayahs yet" / "Tap the bookmark on any ayah to keep it here." / "Open the Quran".
- **ErrorState:** says what failed and what to do, plus Retry: "Couldn't load the reciters. Check your connection and try again." Offline gets its own copy: "You're offline. This needs the internet. Downloaded surahs still play."

## 6. App shells and navigation

Keep the two shells (phone app shell under 768 px or phone landscape, side rail above). Restyle both, cut the phone tab bar from six destinations to five, and make every global overlay (palette, mini player, offline line, city picker, prompts) share one quiet look.

### Desktop and tablet: side rail (`Header.tsx`)

- Sits on the start edge (right in Arabic), full height, `--surface` background, 1 px `--border` on its inner edge.
- **Compact (768 to 1279 px), 88 px wide:** each item is 64 px tall with a 24 px icon over a 12 px label. Active item: a 56 × 32 px `--accent-tint` pill behind the icon, icon in the section accent, label weight 600.
- **Expanded (1280 px and up), 256 px wide:** 44 px rows, icon then label. Active row: `--accent-tint` background with `--r-md` corners, accent icon and text.
- Order, top to bottom: logo mark (plus the site name when expanded); a search button that looks like a field when expanded ("Search… Ctrl K"); main group (Home, Quran, Prayer times, Adhkar, Hadith, Listen, Library); a divider; tools group on wide screens (Memorize, Tasbih, Qibla, Khatma); at the bottom, the settings gear.
- Each main item takes its own section accent when active, so the rail itself shows where you are.
- Gear opens a quick-settings popover: theme segmented control (Light / Sepia / Dark / Auto), language select, Quran text size slider with a one-line preview, then "All settings".

### Phones: app bar (`MobileShell.tsx`)

- 56 px plus the top safe area, `--bg` background. A hairline bottom border fades in only once the page has scrolled.
- Root pages (Home, Quran, Prayer, Adhkar, More) show a large 28 px title under the bar that shrinks into the bar as you scroll. Sub-pages show a centred title in the bar from the start.
- Leading slot: back button (chevron, mirrored in Arabic) on sub-pages, following the existing back rule. Home shows the logo mark there instead.
- Trailing slot: at most two icon buttons, then ⋯ for anything else. Home: Search and Settings. Reader: Memorize and Aa (reading settings), with ⋯ for the rest (Play, Tafsir, Go to ayah, Share).

### Phones: tab bar

**Recommended: five tabs.** Home, Quran, Prayer, Adhkar, More. Hadith moves into More, joining Listen and Library, which are already there (Hadith of the day stays on Home). Six tabs crowd the labels, especially in French. If you prefer to keep Hadith as a tab, it takes Adhkar's place and Adhkar moves to More; never go back to six. Update `tabOf()` in `nav.ts` so `/hadith/*` lights up More. URLs do not change.

- 64 px plus the bottom safe area, full width (not floating), `--surface` at 92% opacity with a 16 px backdrop blur where supported (solid `--surface` otherwise), 1 px top border.
- Each tab: 24 px icon over a 12 px / 500 label, labels always shown. Active: section-accent icon, label 600, a 64 × 32 px tint pill behind the icon. Inactive: `--text-2`.
- Tapping the active tab scrolls that page to the top; tapping again returns to the tab's root page.
- Each tab remembers its own scroll position (existing behaviour, keep it).
- The tab bar hides in the surah reader while scrolling down and returns on scroll up or a tap on the text; it also hides in tasbih focus mode, the adhkar focus mode and the full player.

&#91;embedded content: phone tab bar · 5 tabs and what each opens\]

Only Hadith changes place; everything else keeps the tab it lights up today.

### Mini player (both shells)

- Phones: a floating card docked 8 px above the tab bar, 64 px tall, 8 px inline margin, `--r-lg`, `--shadow-2`. Desktop: a 72 px bar across the content area beside the rail.
- Content: play / pause (44 px), surah name over the reciter's name, next, close. A 2 px progress line runs along its top edge.
- Tap anywhere except the buttons to open the full player (section 13). Swipe it sideways to stop and dismiss on phones.
- Pages add bottom padding equal to the tab bar plus mini player, so the last row is never hidden.

### Command palette (desktop, Ctrl K / Cmd K, also the "/" key)

- A 640 px dialog, 15% from the top, with a 56 px search input and grouped results: Go to (pages), Surahs, Ayah (a reference like "2:255" or "البقرة 255" gives "Go to Al-Baqarah 255"), Adhkar, Actions (switch theme, change language, change city, resume audio, start memorization), Recent.
- Up and Down move, Enter opens, Esc closes, hover sets the active row. Built as an ARIA combobox with a listbox.
- Empty input shows recent items and three hints: "kahf", "2:255", "morning".
- On phones the magnifier opens the `/search` page instead of the palette.

### Global lines and prompts

- **Offline line:** a 32 px strip under the app bar, `--surface-2` background, warning icon, text "You're offline. Downloaded content still works." On reconnect it says "Back online" for 2 s, then slides away. Never red.
- **Adhan banner:** when an adhan plays with the app open, a non-blocking banner appears at the top: "It's time for Dhuhr" with a Stop button. It leaves when the audio ends.
- **Update prompt:** a toast "A new version is ready" with a "Reload" action, shown for 8 s. After that, a dot on Settings › App until the user reloads.
- **Install prompt:** never on the first visit. From the second visit, a dismissible card at the bottom of Home: "Install the app for offline reading and a home-screen icon" with Install and Not now (hidden for 30 days). iPhone Safari gets a short sheet: tap Share, then Add to Home Screen.

### City picker (shared sheet or dialog)

- Title "Choose your city". First row: "Use my current location" with a location icon. Before the browser permission prompt, one line explains why: "Used only to calculate prayer times and the Qibla. It stays on this device."
- Search field "Search for a city" with results as rows: city, then region and country in `--text-2`. Recent cities above the results. The chosen city has a check mark.
- Permission denied: an inline note "Location is blocked. Search for your city instead, or allow location in your browser settings."
- After choosing: the sheet closes and a toast confirms "Prayer times set for Casablanca".

### Footer (desktop only)

One quiet band: links (About, Privacy, Data sources, Settings), the language switcher, and one line in `--text-3`: "No account. Your data stays on this device." plus the version number.

## 7. Home (`/`)

Home is a calm daily dashboard: three cards answer "what now?" (next prayer, continue reading, adhkar of the moment), then quick tools, then the ayah and hadith of the day. Everything above the fold on a phone fits in one screen height without scrolling past a card halfway.

### Order of sections

1. **Greeting.** Time-aware: "Good morning" from Fajr to Dhuhr, "Good afternoon" from Dhuhr to Maghrib, "Good evening" after Maghrib. Under it, one date line built with `Intl.DateTimeFormat` (Gregorian, then Hijri with the `islamic-umalqura` calendar): "Monday 7 December · \[day\] \[Hijri month\] \[year\] AH". Next to it, a city chip ("Casablanca" with a small chevron) that opens the city picker.
2. **Search field.** 52 px, placeholder "Search a surah, an ayah or a word". On desktop it searches in place with a dropdown of results. On phones, tapping it opens `/search` with the keyboard up.
3. **Next prayer card (teal accent).** Caption "Next prayer", the prayer name (20 px / 600) and its time (36 px, tabular digits), the countdown "in 1 h 12 min" (updates every minute, every second in the last 10 minutes). Below, a thin day line from Fajr to Isha with five labelled dots; the current position is a small accent marker and the current prayer is labelled "Now" in text. The whole card opens `/prayer-times`.
   - No city yet: "Set your city to see prayer times" with "Use my location" (primary) and "Search city" (ghost).
   - In Ramadan: the countdown targets Maghrib with the label "Iftar" from Fajr to Maghrib, and Fajr with the label "Suhoor ends" from Maghrib to Fajr.
4. **Continue reading card (green).** Caption "Continue reading", the surah name in the surah-name font with its transliteration beside it, the line "Ayah 45 · Juz 15 · Page 293", and a progress bar through the surah ("45 of 110"). Buttons: "Continue" (primary, goes to `/continue`) and "Memorize" (secondary, goes to `/continue?memo=1`). No Quran text preview here, so the text is never cut off.
   - No history: "Begin with Al-Fatihah" (primary) and "Browse surahs" (ghost).
5. **Adhkar of the moment (plum).** Picks the category by time: Morning from Fajr until Dhuhr, Evening from Asr until Isha, Sleep after Isha, Waking for 30 minutes after Fajr if Morning is not started. Shows the title, a 48 px progress ring with "8 / 24", and "Continue" or "Start". Done: "Morning adhkar done" with a check, plus "Evening adhkar begin at Asr". Within 20 minutes after any prayer, a small extra row "After-prayer adhkar" appears under it.
6. **Khatma (terracotta).** Desktop: a fourth card. Phones: shown only if a plan exists, as a slim row. Content: "Today: pages 302 to 321", a progress bar with "54% · 12 days left", and "Read today's portion". No plan: a tonal "Plan a khatma" button.
7. **Quick access.** Six tiles: Memorize, Tasbih, Qibla, Khatma, Listen, Library. Phones: a 3 × 2 grid of 96 px tiles (40 px tinted icon square over a 14 px label). Desktop: one row of six.
8. **Ayah of the day.** Caption, the full ayah in the Quran font (24 px phone / 28 px desktop), the translation in the reader's chosen language, the reference as a link ("Al-Baqarah · 2:286"). Actions as icon buttons on the end side: Play, Save, Share as image, Copy. The same ayah for everyone on a given date (keys from `src/data`).
9. **Hadith of the day.** Caption, the matn in Noto Naskh (up to 6 lines, then "Read more"), the narrator line in `--text-2`, the source and a grade badge ("Sahih"), and a link to the full hadith.
10. **Surahs.** "Recent" (last 4 from history) when history exists, otherwise "Popular": Al-Kahf first on Fridays with a "Friday" badge, Al-Mulk with a "Before sleep" badge after Isha, then Ya-Sin, Ar-Rahman, Al-Waqi'ah, Al-Fatihah. Rows use the Quran index row (section 8).
11. **Install card** (conditional, section 6).

### Desktop grid (1200 px max, 24 px gaps)

| Row | Columns |
| --- | --- |
| 1 | Greeting and date (8 of 12) · search field below them, full width |
| 2 | Next prayer (4) · Continue reading (4) · Adhkar of the moment (4) |
| 3 | Khatma (4) · Quick access, six tiles in one row (8) |
| 4 | Ayah of the day (7) · Hadith of the day (5) |
| 5 | Recent or popular surahs, three columns of rows (12) |

### First visit

A welcome card replaces "Continue reading": "Assalamu alaykum. Set up in under a minute." with "Get started". It opens a three-step sheet with dots for progress and "Skip" on every step:

1. Language: Arabic, English, French as large radio rows, each written in its own language.
2. City: "Use my location" or search (the city picker).
3. Translation: the most common choice for the selected language pre-selected, "Change" opens the full list.

All three can be changed later in Settings. The sheet never shows again once finished or skipped.

### States

- Loading: skeletons with the exact card sizes, so nothing jumps.
- Offline: prayer times still compute locally; ayah and hadith of the day come from cache; if missing, the card shows "Available when you're back online" with no error colour.

## 8. Quran index (`/quran`)

One page, three views (Surahs, Juz, Saved), one search field that filters instantly, and a small set of filters whose state lives in the URL so every view can be linked and restored.

### Top of the page

1. Page header: title "Quran" (Arabic UI: القرآن الكريم), subtitle "114 surahs · 30 juz · 604 pages".
2. A "Continue" strip if history exists: "Continue · Al-Kahf, ayah 45" with an arrow; one tap goes to `/continue`.
3. Search field: placeholder "Filter by surah name or number". Matches Arabic names, transliterations ("baqara", "al baqarah", "baqarah" all match), English and French meanings, and numbers. The list filters as you type. The last row is always "Search the Quran text for ‘…’", linking to `/search?q=…`.
4. Segmented control: Surahs · Juz · Saved, synced to `?tab=surahs|juzs|saved` (`juz` still accepted).
5. Filters (Surahs view only), in one row:
   - Chips: All · Meccan · Medinan (single choice, `?type=meccan|medinan`).
   - Sort button with a menu: Mushaf order (default), Revelation order (`?order=revelation`), Length, longest first (`?order=length`, new), Length, shortest first (`?order=length-asc`, new).
   - Summary line when anything is not default: "28 surahs · Medinan · Revelation order" and Reset.

### Surah row

- Leading: the surah number in a 40 px rounded square (`--accent-tint` background, accent digits). In revelation order, the number shown is still the mushaf number, with a small caption "Revealed 87th" under the name.
- Middle: transliterated name (16 px / 500), then one line in `--text-2`: meaning · Meccan or Medinan · ayah count ("The Cow · Medinan · 286 ayahs"). In the Arabic UI the middle line is in Arabic and the transliteration moves to the subtitle.
- Trailing: the Arabic name in the surah-name font (24 px).
- Small markers: a 6 px accent dot if the surah is partly read, a bookmark glyph if it holds saved ayahs. Both have screen-reader text.
- Overflow ⋯ (desktop on hover and focus, phones by long-press): Play, Memorize, Open tafsir, Download audio.
- Layout: one column on phones, two columns from 1024 px, three from 1280 px. 72 px rows. All 114 rows render at once (no virtualization needed); add `content-visibility: auto` for speed.

### Juz view

- 30 rows. Leading: juz number square. Title: "Juz 1" plus its Arabic opening words ("الم"). Subtitle: "Al-Fatihah 1 – Al-Baqarah 141".
- Trailing: a progress ring (24 px) if any of it was read, else a chevron.
- Tap a row to open `/juz/:n`. A disclosure on each row (chevron button) expands its two hizbs and eight quarters (rub'), each as a link to its starting ayah.

### Saved view

- Rows show the reference ("Al-Baqarah · 2:255"), the ayah's opening words in the Quran font at 20 px, ending at a whole word with "…" (list previews only; the reader always shows the full ayah), a note icon if a note exists, and the save date in `--text-3`.
- Sort: newest first (default) or mushaf order. Filter by collection if collections exist (section 15).
- Tap opens `/surah/:id/:ayah`. Swipe left (right in Arabic) on phones to remove, with an "Undo" toast; ⋯ offers the same for keyboard and mouse users.
- Empty: icon, "No saved ayahs yet", "Tap the bookmark on any ayah to keep it here.", button "Open Al-Fatihah".

### States

- No filter match: "No surah matches ‘xyz’." with "Search the Quran text instead" and "Clear filter".
- Loading: 12 skeleton rows of 72 px.
- Surah metadata is bundled or cached, so the index works offline.

## 9. Surah reader (`/surah/:id[/:ayah]`)

The reader is the heart of the site: one centred column of Quran text, everything else one tap away. Two reading modes, a tafsir panel, audio that follows along, and a memorization mode reachable from four places.

### Page anatomy

| Area | Phone | Desktop |
| --- | --- | --- |
| Top | App bar: back, title (surah name appears once the header scrolls away, with "Juz 1 · Page 2" as a 12 px subtitle that updates while scrolling), Memorize, Aa, ⋯. A 2 px accent line under the bar shows the position in the surah. | Sticky toolbar above the column: surah name, mode segmented control (Translation / Reading), Play, Memorize, Tafsir, Aa, ⋯. Same 2 px progress line. |
| Content | Full-width column, 16 px padding | 760 px column, centred in the space left by the rail and any open panel |
| Side | Panels open as bottom sheets | Tafsir, memorization and notes open as a 400 px panel on the end side (one at a time) |
| Bottom | Tab bar hides while scrolling down. Mini player when audio plays. | Mini player bar |

Tapping the title (phone) or the surah name (desktop) opens a quick surah switcher: a search field and the 114 rows, current surah marked.

### Surah header

- The surah name in the surah-name font (40 px phone, 56 px desktop), centred, between two thin `--gold` rules with a small diamond in the middle. Under it: transliteration and meaning ("Al-Kahf · The Cave").
- Meta badges: "Meccan", "110 ayahs", "Juz 15", "Page 293".
- Two buttons: "Play" (secondary, plays from ayah 1 with the default reciter) and "Memorize" (secondary).
- Basmala in the Quran font, centred, above ayah 1 for every surah except At-Tawbah (none) and Al-Fatihah (where it is ayah 1 itself).

### Mode 1: Translation (default)

Each ayah is a block separated by hairlines (no boxed cards):

1. Top row: the reference "18:10" in 13 px `--text-3` tabular digits on the start side. Desktop shows Play, Bookmark, Tafsir and ⋯ icon buttons on the end side on hover and keyboard focus. A saved ayah always shows its filled bookmark.
2. Arabic text: start-aligned (right), Quran font at the chosen size, the end-of-ayah marker from the font.
3. Transliteration (optional): 15 px, `--text-2`.
4. Translation(s): up to two, each 16 to 17 px `--text-2` with a 12 px caption of the translator's name when two are shown. Footnote numbers are small links that open a popover.
5. Note (if any): a `--accent-tint` box with the note's first two lines; tap to open the note editor.

Markers between ayahs: when a juz, hizb or page starts, a centred caption between two short rules: "Juz 16 · Hizb 31" (12 px, `--text-3`, rules in `--gold`). Sajdah ayahs carry a "Sajdah" badge.

### Mode 2: Reading (continuous)

- The surah as flowing, justified Quran text with inline ayah markers, no translation, like a printed mushaf. Page numbers appear in the margin on the end side where each mushaf page starts ("293").
- Tap any word: its ayah gets the tint highlight and a small popover opens above it with Play from here, Save, Tafsir, Copy, Share, Memorize from here and ⋯.
- Phase 2 option (not required now): a Mushaf page mode with the 604 pages and page-specific fonts. Note it as future work only.

### Ayah actions (⋯ on desktop, tap the ayah on phones to open a sheet)

| Action | Behaviour |
| --- | --- |
| Play from here | Plays this ayah and continues through the surah |
| Repeat this ayah | Opens the repeat setting: 3, 5, 10 times, or until stopped |
| Save / Remove | Toggles the bookmark; toast "Saved" with "Undo". Long-press (or ⋯ › Save to…) picks a collection. |
| Add note | Opens the note editor (sheet on phones, side panel on desktop): autosaving textarea with "Saved" shown after each pause, and Delete. |
| Tafsir | Opens the tafsir panel at this ayah |
| Memorize from here | Opens memorization with this ayah as the start of the range |
| Copy | Sub-choices: Arabic only, Arabic with translation, Link. Arabic is copied as ﴿text﴾ \[Al-Kahf: 10\]. Toast "Copied". |
| Share | Link (Web Share API, falls back to copy) or "Share as image" (opens the image studio) |
| Word by word | Shows each word's meaning under it for this ayah only |

### Audio that follows along

- When ayah timings exist for the reciter, the playing ayah gets a 3 px accent bar on its start edge plus `--accent-tint` background, and scrolls into view about 30% from the top.
- If the user scrolls away while audio plays, following pauses and a pill appears at the bottom: "Back to playing ayah". Tapping it resumes following.
- Reciters without timings still play; the player says "Ayah highlighting isn't available for this reciter" once, in the reciter picker.

### Word by word

When enabled in reading settings, tapping a word opens a small popover: the word large, its transliteration, its meaning in the interface language, and a play button for that word's audio. Esc or tapping elsewhere closes it.

### Tafsir panel (`?tafsir=1` or `?tafsir=<id>`)

- Desktop: a 400 px side panel on the end side, resizable from 320 to 560 px by dragging its edge. Phones: a bottom sheet that opens at half height and drags to full.
- Header: "Tafsir · Al-Kahf 10" and a source select. Arabic sources such as Al-Muyassar (default in Arabic), Ibn Kathir, As-Sa'di, Al-Jalalayn; English Ibn Kathir (abridged) in English; whatever the API offers in French, with a note when none exists: "No French tafsir is available. Showing English."
- Body in Noto Naskh (Arabic) or Plex Sans (Latin), following the reading text size. A Copy button at the end.
- Footer: "Previous ayah" and "Next ayah". The panel follows any ayah the user taps in the text.
- The chosen source is remembered and written to `?tafsir=<id>`.
- Offline without that source downloaded: "This tafsir isn't downloaded yet." with a button to Offline downloads.

### Memorization mode (`?memo=1`)

Make it easy to find and calm to use. Entry points: the Memorize button in the reader bar and the surah header, "Memorize from here" on any ayah, the Memorize tile on Home and More (opens `/continue?memo=1`). New optional URL parameters `&from=` and `&to=` keep the range in links.

The panel: a bottom bar on phones (collapsed to 72 px showing the hide level, play / pause and "Ayah 3 of 7 · repeat 2 of 5"; drag up for all settings), a side panel on desktop.

1. **Range.** From ayah and To ayah steppers (also typeable), plus quick chips: "Next 5 ayahs", "This page", "Whole surah". Default: the starting ayah plus the next four. Ayahs outside the range dim to 40%.
2. **Hide level** (segmented): Show all · First word · First letters · Hide all.
   - Hidden words become `--surface-3` bars with `--r-sm` corners and exactly the word's width, so lines never reflow. Implementation: wrap each word in a span; hidden spans keep the glyphs but set `color: transparent` and the bar background.
   - "First letters" shows each word's first letter in its joining form (letter plus a zero-width joiner) followed by the bar.
3. **Reveal.** Tap a hidden word to reveal it; tap the ayah marker to reveal the whole ayah; "Reveal all" button in the panel. Switch: "Hide again when moving to the next ayah" (on by default).
4. **Mode** (segmented): "Listen and repeat" (audio leads) or "Test myself" (no audio, reveal and grade).
5. **Audio options:** reciter (defaults to a clear teaching-style recitation), repeat each ayah (1, 3, 5, 10, or a stepper up to 50), repeat the whole range (1, 3, 5, until stopped), pause after each ayah to recite back (Off, 2 s, 5 s, "As long as the ayah"), speed (0.75×, 1×, 1.25×).
6. **Self-grading** (Test myself): after revealing an ayah, three buttons: "Missed", "Hard", "Got it". They schedule the ayah in the review queue (Library › Review): Missed tomorrow, Hard in 3 days, Got it in 7 days, then doubling after each later "Got it".
7. **Finish.** "Done" shows a short summary: ayahs practised, how many were Got it, Hard, Missed; switch "Add these to my review" (on); buttons "Practise again" and "Close".

Accessibility: each hidden word has the label "Hidden word. Activate to reveal." The panel's progress line is an `aria-live="polite"` region that updates once per ayah, not per repeat.

### Reading settings (Aa sheet or popover)

Changes apply instantly behind the sheet and persist. The same settings live in `/settings#reading`.

| Control | Type | Options | Default |
| --- | --- | --- | --- |
| Theme | Three swatches | Light, Sepia, Dark | Follows app theme |
| Quran font | Radio rows with a sample word | Uthmani Hafs, Amiri Quran, IndoPak | Uthmani Hafs |
| Text size | Slider with live preview ayah | 20 to 56 px | 28 px phone, 34 px desktop |
| Line spacing | Segmented | Compact, Normal, Relaxed | Normal |
| Mode | Segmented | Translation, Reading | Translation |
| Translation | Switch, then picker grouped by language | Up to two translations | One translation in the interface language |
| Transliteration | Switch | On / Off | Off |
| Word by word | Switch | On / Off | Off |
| Tajweed colours | Switch, with a "Colour key" link | On / Off | Off |
| Follow audio | Switch | On / Off | On |
| Keep screen on | Switch (only where the Wake Lock API exists) | On / Off | Off |

A ghost "Reset reading settings" sits at the bottom.

### Moving around the surah

- **Go to ayah** (⋯, or G): a small dialog with a number field (`inputmode="numeric"`), helper "1 to 110", error "Al-Kahf has 110 ayahs. Enter a number from 1 to 110." Enter scrolls to it and highlights it.
- **Deep links** (`/surah/2/255`): scroll so the ayah sits below the bars, tint it for 1.6 s.
- **Last read:** the top-most ayah still on screen for 3 s becomes the last-read position (separate from bookmarks). `/continue` and Home use it.
- **End of surah:** a quiet line "End of Al-Kahf", a primary "Next: Maryam" button, then PrevNext. With an active khatma that includes this point: "Mark today's portion as done" (tonal).

### Image studio (Share as image)

A sheet with a live preview and: size chips (Square 1:1, Portrait 4:5, Story 9:16), background (Paper, Sepia, Night, Green), switches for translation and the small site name, a text size slider. The reference is always included. Buttons: "Share" (Web Share with the PNG file) and "Download".

### Keyboard shortcuts (desktop; "?" opens the list)

| Key | Action |
| --- | --- |
| J / K | Next / previous ayah (moves focus and scrolls) |
| Space | Play or pause |
| B | Save the focused ayah |
| N | Note on the focused ayah |
| T | Toggle tafsir |
| M | Toggle memorization |
| R | Switch Translation / Reading mode |
| + / − | Text size up / down |
| G | Go to ayah |
| Esc | Close the open panel, popover or sheet |

### States

- Loading: the header skeleton plus six ayah skeletons with reserved heights.
- Error: "Couldn't load Al-Kahf." with Retry.
- Offline and not downloaded: "Al-Kahf isn't saved for offline reading yet." with "Download when online".
- Invalid id (`/surah/115`): the 404 page with the line "Surahs go from 1 to 114." and a surah search.

## 10. Juz and Search

The juz page is a short launch pad into a juz; the search page understands references, names and words in Arabic, English and French, and keeps its query in `?q=`.

### Juz (`/juz/:n`)

1. Page header: "Juz 15", its opening words in the Quran font ("سُبْحَانَ الَّذِي"), and the range as a subtitle ("Al-Isra 1 – Al-Kahf 74").
2. Buttons: "Start reading" (primary, opens the first ayah of the juz) and "Continue" (secondary, only if part of the juz was read, opens the last-read ayah inside it).
3. A progress bar if any of it was read: "40% read".
4. "Surahs in this juz": one row per surah segment with the name, "Ayahs 1 to 111" and a "Complete" or "Part" badge. Each row opens the segment's first ayah.
5. "Hizb and quarters": two hizb groups, each with four quarter rows ("Quarter 1 · Al-Isra 1"), each linking to its starting ayah.
6. PrevNext: "Juz 14" and "Juz 16". Back goes to `/quran?tab=juzs`.

### Search (`/search?q=`)

**Input.** A sticky search field at the top, focused on arrival (on phones it sits in the app bar). Typing updates `?q=` with `replaceState` after 250 ms; pressing Enter pushes a history entry. Down arrow moves from the field into the results.

**Smart top results** (shown above everything when they match):

- References in any form: "2:255", "٢:٢٥٥", "البقرة 255", "baqarah 255", "Al-Baqarah 255". Shows a card "Go to Al-Baqarah · 255" with the ayah's opening words. Enter opens it.
- Surah names (Arabic, transliteration, meaning): up to three surah rows.
- An out-of-range reference ("2:300") shows "Al-Baqarah has 286 ayahs." instead of an error.

**Scope and filters.**

| Control | Type | Options | Default |
| --- | --- | --- | --- |
| Search in | Chips | Arabic text, Translation | Chosen from the query's script: Arabic letters search the Arabic text, Latin letters search the translation |
| Surah | Select with search | All surahs, 1 to 114 | All surahs |
| Juz | Select | All, 1 to 30 | All |
| Revelation | Chips | All, Meccan, Medinan | All |
| Whole words only | Switch | On / Off | Off |
| Ignore diacritics | Switch | On / Off | On |
| Sort | Menu | Mushaf order, Most relevant | Mushaf order |

On phones, Surah, Juz, Revelation and the two switches live in a "Filters" sheet opened by a button with a count badge ("Filters · 2"). Active filters show as removable chips under the field on every screen size.

**Results.**

- Summary line: "38 ayahs in 21 surahs" (`aria-live="polite"`).
- Each result: the reference as a link ("An-Nur · 24:35"), the full ayah in the Quran font at 22 px with matched words wrapped in `<mark>` (`--mark` background, normal text colour, `--r-sm`), then two lines of translation. For translation searches the translation is shown in full with its matches marked, and the Arabic follows in a smaller size.
- Row actions on the end side: Play and Save. The whole row opens the reader at that ayah.
- 20 results at a time, then a "Show more results" button (not infinite scroll), keeping focus on the first new result.

**Empty query.** Recent searches (up to 8, each removable, plus "Clear all") and suggestion chips: "الرحمة", "صبر", "2:255", "Al-Kahf", "patience", "lumière".

**No results.** "No results for ‘xyz’." then three tips: check the spelling, try fewer words, turn off "Whole words only". If the query is Latin and searched the translation, add "Search transliterated surah names" as a link.

**Offline.** If the Quran text is downloaded, search works offline. Otherwise: "Text search needs the internet until the Quran text is downloaded." with a link to Offline downloads. Reference and surah-name results still work offline.

## 11. Prayer times, calendar and Qibla (teal accent)

The prayer page answers "when is the next prayer?" in the first glance, then lists today's times, then holds every setting (location, method, adhan) further down in plain groups.

### Prayer times (`/prayer-times`)

**1. Location line.** City and country ("Casablanca, Morocco") with a ghost "Change" button that opens the city picker, and the method in `--text-3` under it ("Ministry of Habous, Morocco"). Tapping the method jumps to `#calc`.

**2. Next prayer hero.**

- Caption "Next prayer", the name (28 px / 600, Arabic name beside the local one in the English and French UI), the time (48 px, tabular), and the countdown "in 1 h 12 min" that turns into seconds in the last 10 minutes.
- A day line from Fajr to Isha: a 4 px track with six labelled ticks, the passed part in `--accent`, a 12 px marker at "now". Screen readers get one sentence instead: "Now between Dhuhr and Asr. Asr in 1 hour 12 minutes."
- In Ramadan the hero adds a second line: "Iftar at 18:42" or "Suhoor ends at 05:31".

**3. Day selector.** Previous day arrow, the date (Gregorian and Hijri, "Monday 7 December · \[Hijri date\]"), next day arrow, and a "Today" ghost button when another day is shown.

**4. Today's times.** One grouped list, 60 px rows:

| Row | Leading | Title | Trailing |
| --- | --- | --- | --- |
| Fajr | Icon | "Fajr" + Arabic name "الفجر" in `--text-2` | Time, adhan state button |
| Sunrise | Sun icon | "Sunrise" (الشروق) | Time only (no adhan) |
| Dhuhr | Icon | "Dhuhr", or "Jumu'ah" on Fridays | Time, adhan state button |
| Asr | Icon | "Asr" | Time, adhan state button |
| Maghrib | Icon | "Maghrib" | Time, adhan state button |
| Isha | Icon | "Isha" | Time, adhan state button |

- The current prayer's row gets `--accent-tint` and a "Now" badge; the next one a "Next" badge. Passed rows use `--text-3` for the time. Words, not just colour, mark each state.
- The adhan state button shows one of three icons (adhan sound, silent notification, off) and opens a small menu with those three choices.
- A disclosure under the list, "More times", reveals Imsak, Midnight and Last third of the night.

**5. Tools row.** Three tiles: Monthly calendar, Qibla, and (only in Ramadan) the Ramadan timetable, which opens the calendar filtered to the month of Ramadan.

**6. Calculation (`#calc`).** A grouped list; each row opens a sheet (phones) or popover (desktop). Every change recalculates the times on the page at once.

| Setting | Control | Options | Default |
| --- | --- | --- | --- |
| Method | Radio list with search; each option shows its Fajr and Isha angles as a subtitle | Morocco (Ministry of Habous), Muslim World League, Umm al-Qura, Egyptian Authority, ISNA, Karachi, Dubai, Kuwait, Qatar, Singapore, Turkey, Custom angles | Chosen from the city's country, Morocco for Moroccan cities |
| Custom angles | Two steppers, shown only with Custom | Fajr angle, Isha angle (or Isha minutes after Maghrib) | Method's values |
| Asr | Segmented | Standard (Shafi'i, Maliki, Hanbali), Hanafi | Standard |
| High latitudes | Radio list | Middle of the night, One seventh, Angle based | Middle of the night (shown only above 48° latitude) |
| Adjustments | One stepper per prayer | −30 to +30 minutes | 0 |
| Time format | Segmented | Automatic, 12-hour, 24-hour | Automatic (24-hour for Arabic and French, 12-hour for English) |

A ghost "Reset calculation" button ends the group.

**7. Adhan (`#adhan`).**

- First, a notification permission card when permission is not yet granted: "Get a reminder at each prayer time" with "Allow notifications". Only this button triggers the browser prompt. Denied: "Notifications are blocked. Allow them in your browser's site settings."
- An honest note in `--text-3`: "The adhan plays while the app is open or running in the background. Browsers can't wake a closed app."
- Adhan voice: radio list with a play button on every row to preview (stops when another plays or the sheet closes). Separate choice for Fajr.
- Volume slider with a test button.
- Reminder before the prayer: Off, 5, 10, 15, 20, 30 minutes.
- Per-prayer states repeat here as rows (same three choices as in the list).

### Monthly calendar (`/prayer-times/calendar`)

- Header: month navigator: previous arrow, "December 2026" with the Hijri months it spans under it, next arrow, and a "This month" ghost button.
- Actions on the end side: Print, "Add to calendar (.ics)", "Download CSV". The .ics action opens a small sheet: checkboxes for which prayers to include (all five checked, Sunrise unchecked), event length (5, 10, 15, 30 minutes), then Download.
- Table: Day (weekday + date), Hijri, Fajr, Sunrise, Dhuhr, Asr, Maghrib, Isha. Sticky header row and sticky first column, tabular digits, 14 px. Today's row gets `--accent-tint`; Fridays get a subtle `--surface-2` band. Scroll to today on open.
- Phones: the same table at 13 px with 24-hour times and short headers (Fajr, Sun., Dhuhr, Asr, Magh., Isha) so it fits 360 px without sideways scrolling; the Hijri column moves under the date as a second line.
- Print stylesheet: A4 portrait, black on white, city, method and month in the header, no navigation, no colours.

### Qibla (`/prayer-times/qibla`)

- A large compass (280 px on phones, 360 px on desktop): a thin outer ring with N, E, S, W, a fixed marker at the top for "your phone points here", and a Kaaba marker on the ring at the Qibla bearing that rotates with the device.
- Text under it: the bearing in degrees from true north ("94° from north") and the distance to Makkah ("About 4,820 km"), both calculated from the saved location (example values for Casablanca).
- When the phone points within ±3° of the Qibla, the ring turns `--accent`, the label reads "Facing the Qibla" and a short haptic pulse plays (Android).
- iPhone needs permission for motion sensors: a primary "Enable compass" button triggers it. Denied: "Compass access is off. You can still use the bearing above with any compass."
- A calibration tip appears when readings are unstable: "Move your phone in a figure eight to calibrate."
- Desktop or no sensor: the compass is static with north up, the bearing arrow drawn, and the line "Your device has no compass. Face 94° from north."
- Location line with "Change" at the bottom, as on the prayer page.

## 12. Adhkar, category counter and Tasbih (plum accent)

Adhkar are built for one-handed counting: big tap targets, progress saved for the day, a focus mode that turns the whole screen into a counter, and nothing that guilt-trips.

### Adhkar home (`/adhkar`)

1. Page header: "Adhkar" (الأذكار), subtitle "From Hisn al-Muslim".
2. **Main categories**: five cards in a grid (two columns on phones, five in a row on desktop): Morning, Evening, After prayer, Sleep, Waking. Each card: a 24 px icon, the title, "8 of 24" with a thin progress bar, and a "Now" badge on the category that fits the current time (same time rules as Home). Completed today: a check icon and "Done today".
3. **Tasbih card**: "Tasbih" with today's total ("Today: 233") and an arrow to `/tasbih`.
4. **Hisn al-Muslim chapters**: a search field ("Search the chapters", Arabic normalization on) and the full chapter list as rows: chapter number, title in the interface language with the Arabic title as subtitle (or the reverse in Arabic), and the dhikr count. Opens `/adhkar/hisn-<id>`.

### Category page (`/adhkar/:slug`)

**Header.** Title ("Morning adhkar"), a progress bar with "8 of 24 completed", and on the end side: Focus mode (icon button), Aa (text size and display options), ⋯ (Reset today's progress, Share).

**Dhikr card.** One card per dhikr, stacked:

1. The Arabic text in Noto Naskh at 22 px (24 px desktop), line height 2.0, full tashkeel.
2. Translation (optional, `--text-2`), shown by default in English and French UI.
3. Virtue (optional): a disclosure "Virtue" that opens one or two lines in `--text-2`.
4. Source in 12 px `--text-3`: "Muslim 2723".
5. Counter row: a 56 px round counter button on the end side showing "0 / 3", with a thin ring around it filling as you count. On phones the whole lower half of the card is also a tap target.

**Counting behaviour.**

- Each tap adds one, plays the press scale and an 8 ms haptic (Android). Screen readers hear "2 of 3".
- Reaching the target: the ring completes, a double haptic plays, the card shrinks to a compact "done" row with a check and the first words of the dhikr, and the page scrolls to the next card (switch "Move to the next dhikr automatically", on by default).
- Undo: a long-press on the counter (or ⋯ › "Undo last count") removes one. A done card can be reopened by tapping it.
- Progress is saved per category per day and resets at local midnight. "Reset today's progress" asks first: "Reset Morning adhkar for today? Your counts will go back to zero."
- When everything is done: a quiet end card "Morning adhkar complete" with a check, then "Evening adhkar begin at Asr" and a button back to Adhkar. No confetti, no streak counts.

**Focus mode.** One dhikr fills the screen: text centred, a large counter (160 px) at the bottom, tap anywhere to count, swipe or press the arrows to move between adhkar, the tab bar and app bar hidden, the screen kept awake where the Wake Lock API exists. A small "Exit" button stays in the top corner, and Esc works on desktop.

**Display options (Aa).** Text size slider (18 to 36 px), switches for Translation, Virtue and Source, and the auto-advance switch.

### Tasbih (`/tasbih`)

- **Counter:** a 240 px circle in the middle (on phones the whole area around it counts too), the current count in 64 px tabular digits, the target under it ("of 33"), and a ring that fills. Each tap: haptic, press scale, and an optional soft click sound (off by default).
- **Dhikr presets** as chips above the counter: SubhanAllah (33), Alhamdulillah (33), Allahu Akbar (34), La ilaha illa Allah (100), Astaghfirullah (100), Salawat on the Prophet ﷺ (100), and "Custom" (opens a sheet with a text field for the dhikr and a stepper for the target). The chosen dhikr's Arabic text sits above the circle.
- **After-prayer sequence:** a switch "After-prayer tasbih (33 · 33 · 34)" that moves through the first three presets automatically and announces each change.
- **Target:** a stepper (1 to 1000) or "No target" for free counting.
- **Controls row:** Reset (asks first if the count is above 10), Undo last, Sound, Vibration.
- **Today:** a list of today's totals per dhikr, and a 7-day row of small bars labelled with weekdays and totals (numbers shown as text, not only as bar height).
- Keyboard: Space or Enter counts, Backspace undoes, R resets (with the same confirmation).

## 13. Listen, reciter page and audio player (green accent)

Listening should feel like a good podcast app: find a reciter fast (including Warsh and Qalun riwayat, which matter in Morocco), play with one tap, keep playing with the screen off, control it from the lock screen.

### Reciter library (`/listen`)

1. Page header: "Listen" (الاستماع), subtitle "\[count\] reciters".
2. **Favourites** row (only if any): up to 8 reciter cards in a horizontal row on phones (next card peeking), a grid on desktop.
3. **Search field:** "Search reciters", matching Arabic and Latin names with normalization.
4. **Filters:**

| Filter | Control | Options | Default | URL |
| --- | --- | --- | --- | --- |
| Riwayah | Chips (scrolling row on phones) | All, Hafs 'an 'Asim, Warsh 'an Nafi', Qalun 'an Nafi', others from the API | All | `?riwayah=` |
| Style | Chips | All, Murattal, Mujawwad, Teaching (Mu'allim) | All | `?style=` |
| Complete Quran only | Switch | On / Off | Off | `?full=1` |
| Sort | Menu | Popular, A to Z | Popular | `?sort=` |

These parameters are new and optional; `/listen` with none still works as today.

5. **Results:** a grid of reciter cards (2 columns on phones, 4 to 5 on desktop): a 48 px initials avatar, the name (Arabic name on top in the Arabic UI), the riwayah in `--text-2`, "114 surahs" or "36 surahs" in `--text-3`, and a heart button for favourites. Summary line with Reset when filters are active.
6. Empty result: "No reciter matches these filters." with "Clear filters".

### Reciter page (`/listen/:id`)

- Header: 72 px initials avatar, name in both scripts, riwayah, style, surah count. Buttons: "Play all" (primary), "Favourite" (toggle, secondary), ⋯ (Download all, Share). "Download all" shows the estimated size and asks first.
- If the reciter has several recordings (moshafs), a segmented control or select chooses between them.
- Search field "Find a surah" over the list.
- Surah rows: number, name, Arabic name, then a download state button and a play button on the end side. Download states: not downloaded (download icon), downloading (a small ring with the percentage, tap to cancel), downloaded (check icon in `--success`, ⋯ offers Remove), failed (retry icon with "Download failed. Tap to retry.").
- The playing surah's row shows an animated three-bar equalizer icon (static under reduced motion) and `--accent-tint`.

### Full player (sheet on phones, panel or dialog on desktop)

Opened from the mini player.

1. Top: a down chevron to close, "Playing from" caption with the source ("Al-Kahf · Mishary Alafasy"), ⋯ (Go to reciter, Open in reader, Download, Share).
2. Middle: the surah name in the surah-name font (48 px) and the reciter's name. When ayah timings exist, the current ayah's text in the Quran font, updating as it plays, with "Open in reader" under it.
3. Seek bar: 4 px track with a 16 px thumb (44 px hit area), elapsed time on the start side, remaining on the end side, tabular digits. It fills in the reading direction. Arrow keys seek 5 s.
4. Main controls: previous surah, back 10 s, play / pause (64 px, filled accent circle), forward 10 s, next surah.
5. Secondary row (icon buttons with labels under them): Speed (0.75×, 1×, 1.25×, 1.5×, 2×), Repeat (Off, Surah, Ayah, Range: Range opens from-ayah and to-ayah steppers and a times stepper), Sleep timer (15, 30, 45, 60 minutes, End of surah; shows remaining time when active), Reciter (opens the reciter picker sheet with search and the riwayah filter), Queue.
6. Queue: the upcoming surahs, drag handles to reorder (with Up and Down buttons as the keyboard alternative), swipe or × to remove, "Clear queue".

### Background and system integration

- Media Session API: title, reciter, artwork (a generated square with the surah name on the brand green), and handlers for play, pause, previous, next, seek back and forward.
- Playback continues when the screen locks or the user moves to other pages.
- Autoplay the next surah (setting, on by default). The last position per surah is remembered for 7 days so "Resume" can continue mid-surah.
- Audio errors: "Couldn't play this recording. Check your connection or try another reciter." with Retry; offline with the file downloaded plays without any message.

## 14. Hadith (lapis accent)

Hadith pages read like a well-edited book: the matn (text) is prominent, the isnad (chain) is quieter and collapsible, the source and grade are always visible, and every hadith has a stable link.

### Hadith home (`/hadith`)

1. Page header: "Hadith" (الأحاديث النبوية), subtitle "Nine collections".
2. **Hadith of the day:** the full hadith card (below), with a "Hadith of the day" caption.
3. **Collections**, in two groups:
   - "Forty hadith (available offline)": An-Nawawi, Al-Qudsi, Ad-Dehlawi. Each card carries an "Offline" badge.
   - "The six books": Sahih al-Bukhari, Sahih Muslim, Sunan Abi Dawud, Jami' at-Tirmidhi, Sunan an-Nasa'i, Sunan Ibn Majah.
4. Collection card: the Arabic title in Noto Naskh 20 px, the transliterated title, the compiler in `--text-2`, "\[count\] hadiths" in `--text-3`, and a 3 px lapis line on the start edge as the only decoration.

### Book (`/hadith/:book`)

- Header: title in both scripts, compiler, a two-line description, hadith count, and a breadcrumb on desktop ("Hadith › Sahih al-Bukhari").
- Search field "Search in this book" when the source supports it, otherwise "Filter sections" (filters section titles).
- Sections as rows: section number in a lapis square, title in the interface language with the Arabic title as subtitle, and the range "1 to 7" on the end side.
- Short books (the forty-hadith books) show the hadith cards directly instead of sections.

### Section (`/hadith/:book/section/:n`)

- Header: section title in both scripts, "Hadith 1 to 7", breadcrumb.
- A stack of hadith cards. `?h=<number>` scrolls to that card and tints it for 1.6 s.
- PrevNext for the previous and next sections.

### One hadith (`/hadith/:book/:number`)

- The hadith card on its own, larger margins, breadcrumb ("Hadith › Sahih al-Bukhari › Revelation › 3"), PrevNext for the previous and next hadith.

### Hadith card (shared everywhere)

1. Top row: "Sahih al-Bukhari · 3" as a link on the start side; a grade badge on the end side ("Sahih", "Hasan", "Da'if"), always as a word, each grade in the same neutral badge style (no green-good / red-bad colouring).
2. Isnad: a single line in 16 px `--text-2` ending with "…" and a "Show the chain" toggle; expanded, the full chain in Noto Naskh. The split between isnad and matn uses the existing parser in `src/features/hadith`.
3. Matn: Noto Naskh 20 px (22 px desktop), `--text`, line height 1.95. The Prophet's name is followed by ﷺ.
4. Translation (when available): 16 px `--text-2` under a hairline. If the interface language has no translation, a small note: "No French translation for this hadith. Showing English." with a switch to hide translations.
5. Actions row (icon buttons with tooltips): Copy (Arabic, or Arabic with translation, always with the reference), Save to Library, Share link, Share as image.

### States

- The six books need the internet: offline shows "This collection needs the internet. The forty-hadith books work offline." with links to those three books.
- API errors: "Couldn't load this section." with Retry.
- Loading: three skeleton cards with matn-height blocks.

## 15. Library (`/library?tab=`, terracotta accent)

The Library is the user's own shelf: six tabs on one page, all stored on this device, with the same row, search and empty-state patterns everywhere.

### Page frame

- Page header: "Library" (مكتبتي), subtitle "Saved on this device only".
- Underline tabs synced to `?tab=`: Saved, Notes, History, Reciters, Review, Khatma. Each tab label carries a count in `--text-3` where useful ("Saved 24").
- A footnote at the bottom of every tab: "Your library lives on this device. Back it up from Settings › Data." with a link.

### Saved (`?tab=saved`, default)

- Controls: search field ("Search saved items": matches ayah text, reference and notes), type chips (All, Ayahs, Hadith), collection chips (All, then each collection with its colour dot, then "+ New collection"), sort menu (Newest first, Mushaf order).
- Collections (new, optional): a name (required, 40 characters max, error "Give the collection a name") and one of five colours (the five section accents). "Save to…" on any ayah or hadith opens a sheet with checkboxes for collections.
- Rows: same as the Quran index Saved view, plus hadith rows (book and number, the matn's opening words, grade badge).
- Remove: swipe on phones or ⋯ › Remove, then "Removed" toast with Undo.
- Empty: "Nothing saved yet" / "Save ayahs and hadith to find them here." / "Open the Quran".

### Notes (`?tab=notes`)

- Search field "Search notes", sort (Recently edited, Mushaf order).
- Row: the note's first two lines (16 px), then the reference and the edit date in `--text-3`.
- Tap opens the editor: the ayah in the Quran font at the top (full text), a textarea below (`dir="auto"`, grows with content, 16 px), "Saved" shown in `--text-3` 1 s after typing stops, "Open in reader" link, and Delete (asks first: "Delete this note? This can't be undone.").
- Empty: "No notes yet" / "Add a note to any ayah from its menu."

### History (`?tab=history`)

- Grouped by day: Today, Yesterday, then dates. Row: surah name, "Ayahs 1 to 45", time of day, and a resume arrow that opens the last ayah of that session.
- ⋯ on the page: "Clear history" (asks first). A switch in Settings › Data turns history off.
- Empty: "Your reading history will appear here."

### Reciters (`?tab=reciters`)

Favourite reciters as the same cards used on Listen, with the heart filled. Empty: "No favourite reciters" / "Tap the heart on a reciter to add them here." / "Browse reciters".

### Review (`?tab=review`)

- Three numbers in a row of small cards: "Due today", "Learning", "Mastered" (text numbers, no charts).
- Primary button "Start review (12 ayahs)": opens memorization in Test myself mode across all due ayahs, in mushaf order.
- Chips: Due, All, Mastered. List grouped by surah; each ayah row shows its reference, a state badge (New, Learning, Due, Mastered) and the next review date. ⋯ › "Remove from review".
- Empty: "No ayahs in review" / "Grade yourself in memorization mode to build your review list." / "Start memorizing".

### Khatma (`?tab=khatma`)

**No plan yet: setup form.**

| Field | Control | Options and rules | Default |
| --- | --- | --- | --- |
| Plan by | Segmented | Number of days, End date, Daily amount | Number of days |
| Days | Chips plus stepper | 7, 15, 30, 60, or 1 to 365 | 30 |
| End date | Date field | Must be after today; error "Choose a date after today" | Today plus 30 days |
| Daily amount | Segmented plus stepper | Pages per day (1 to 604) or juz per day (1 to 30) | 20 pages |
| Start from | Radio list | The beginning, Where I stopped, A specific ayah (opens surah and ayah selects) | The beginning |
| Reading days | Weekday chips (multi-select) | At least one day; error "Pick at least one day" | Every day |
| Reminder | Switch plus time field | Uses notification permission | Off |

A live preview line under the form: "About 20 pages a day · ends on Wednesday 6 January". Button: "Start khatma".

**Active plan.**

- A 120 px progress ring with the percentage, and "Day 12 of 30" beside it.
- Today's portion card: "Pages 302 to 321 · Juz 16", "Start reading" (primary) and "Mark as done" (tonal). Done today: a check with "Today's portion is done".
- Behind schedule: a neutral note, never red: "You're 2 portions behind. Spread them over the remaining days?" with "Rebalance" and "Keep as is".
- A day strip for the plan (scrolls sideways on phones): each day as a small cell with an icon and text state (Done, Missed, Today, Upcoming).
- ⋯: Edit plan, Pause, End plan (asks first).
- Completed khatmas: a list with start and end dates. Finishing one shows a quiet card: "You completed the Quran. May Allah accept it from you."

## 16. Settings, offline downloads, More, About and 404

App pages use the grouped-list pattern on phones and a two-column layout on desktop; every setting has a sensible default and shows its current value without opening it.

### Settings (`/settings`, hashes `#appearance` to `#app`)

- Desktop: a sticky group menu on the start side (Appearance, Reading, Listening, Prayer, Data, App), content on the other side, each group a card with rows. Clicking a group scrolls to it and updates the hash.
- Phones: one long grouped list with group captions; long choices open sheets. Hash links scroll to the group below the app bar.
- Each row: label, optional one-line description in `--text-3`, current value on the end side ("Dark", "Saheeh International") with a chevron, or a switch.

| Group | Settings (control, default) |
| --- | --- |
| Appearance | Theme (Light / Sepia / Dark / System, swatches; System) · Interface text size (90% to 130% slider; 100%) · Digits in Arabic (Western / Eastern Arabic; Western) · Reduce motion (switch; follows the system) · Haptics (switch; on) |
| Reading | Quran font · Text size · Line spacing · Default mode · Translations · Transliteration · Word by word · Tajweed colours · Follow audio · Keep screen on (all as in the reader's Aa sheet) · Default tafsir (select; by language) |
| Listening | Default reciter (picker; a Hafs murattal reciter) · Memorization reciter (picker) · Autoplay next surah (switch; on) · Default speed (1×) · Default ayah repeat (1) |
| Prayer | City (opens the city picker) · Calculation method · Asr · High latitudes · Adjustments · Time format · Adhan voice · Fajr adhan voice · Reminder before · Per-prayer adhan states (each linking to the same controls as `/prayer-times#calc` and `#adhan`) |
| Data | Offline downloads (shows space used, opens `/settings/offline`) · Back up my data (downloads a .json of saved items, notes, history, khatma, review, settings) · Restore from a backup (file picker, then a summary "24 saved ayahs, 9 notes…" and "Replace" or "Merge") · Keep reading history (switch; on) · Clear data (checkboxes per data type, then a confirm dialog naming what will be deleted) |
| App | Language (Arabic / English / French, each written in its own language) · Install the app (only when installable) · Check for updates ("You have the latest version" or "Update and reload") · About · Privacy · Send feedback (mailto link) · Version (`--text-3`) |

Changing the language switches `dir` and `lang` on `<html>` at once, keeps the current page and scroll position, and shows a toast in the new language.

### Offline downloads (`/settings/offline`)

- Storage card: a bar showing space used by the app against the space the browser allows (`navigator.storage.estimate()`), "312 MB used of about 2 GB available".
- A switch "Protect downloads from automatic clean-up" that calls `navigator.storage.persist()` and explains: "Asks the browser not to delete your downloads when space runs low."
- One-tap pack at the top: "Quran text and your translation" with its size and a Download / Remove button. This makes reading and search fully offline.
- Groups below, each row with name, size, and a state button (Download, a progress ring with Cancel, Downloaded with Remove, Retry):
  - Translations (one row per installed translation)
  - Tafsir sources
  - Reciters (one row per reciter with downloaded surahs: "12 surahs · 140 MB", opening the reciter page)
  - Hadith collections (the forty-hadith books are always included and marked "Built in")
- "Remove all downloads" at the bottom in danger style, with a confirm dialog that states the size.
- When storage is nearly full: a `--warning` note "Storage is almost full. Remove some audio to download more."

### More (`/more`, phones only)

1. Large title "More".
2. Destination grid, 3 columns of 96 px tiles (tinted icon square + label, each in its own section accent): Hadith, Listen, Library, Memorize, Tasbih, Qibla, Khatma, Downloads.
3. Grouped list: Settings, About, Share the app (Web Share with the site link), Install the app (only when installable), Send feedback.
4. Footnote: "No account. Your data stays on this device." and the version.

### About (`/about`)

- The site name and a one-sentence purpose: "A calm place to read, listen to and memorize the Quran, with prayer times, adhkar and hadith."
- Privacy, in plain words: no account, no tracking, no ads; location used only for prayer times and the Qibla; everything stored on this device.
- Data sources as a list with links: Quran text and translations, tafsir, recitations (mp3quran), hadith collections, the prayer-time calculation library, and every font with its licence.
- Version and a "Check for updates" button.

### 404 (any unknown path)

- A 48 px icon in a tint circle, "This page doesn't exist", one line "The link may be old or mistyped.", a search field ("Search a surah, an ayah or a word"), and two buttons: "Go to Home" (primary) and "Open the Quran" (secondary).
- Known patterns get a specific line, such as "Surahs go from 1 to 114." for `/surah/0` or `/surah/115`, and "There are 30 juz." for `/juz/31`.
- No tab is active (existing behaviour).

## 17. Rules for every page: RTL, languages, accessibility, performance, PWA, wording

These rules apply on every page and override any page section that forgets them.

### RTL and three languages

- `<html lang dir>` follows the interface language: `ar` + `rtl`, `en` + `ltr`, `fr` + `ltr`. Quran and Arabic religious text is always `lang="ar" dir="rtl"` inside any interface.
- Layout uses logical properties only; flex and grid order follow `dir` automatically. Never set `left`/`right`, `margin-left`, or `text-align: left`.
- Mirrored in Arabic: icons listed in section 4, horizontal rows (the first card sits on the right), swipe directions (swipe toward the start edge to remove), page push direction, the seek bar, sliders, the khatma day strip and the 7-day tasbih bars (time runs in the reading direction).
- French text runs about 30% longer than English. No fixed-width buttons or tabs; labels may wrap to two lines in tiles, never truncate in buttons. Test with "Reprendre la lecture" and "Paramètres de calcul".
- French typography: a non-breaking space before `: ; ? !`, guillemets « », formal "vous".
- Format every date, time and number with `Intl` in the active locale. The Hijri date uses the `islamic-umalqura` calendar.

### Arabic wording trap: حفظ

In Arabic "حفظ" means both "save" and "memorize". Keep them apart everywhere: bookmarking uses "علامة" ("وضع علامة", saved items are "العلامات"); memorization uses "الحفظ" and "وضع الحفظ" only.

### Key strings

| Meaning | English | Arabic | French |
| --- | --- | --- | --- |
| Tab: Home | Home | الرئيسية | Accueil |
| Tab: Quran | Quran | القرآن | Coran |
| Tab: Prayer | Prayer | الصلاة | Prière |
| Tab: Adhkar | Adhkar | الأذكار | Adhkar |
| Tab: More | More | المزيد | Plus |
| Continue reading | Continue reading | متابعة القراءة | Reprendre la lecture |
| Next prayer | Next prayer | الصلاة القادمة | Prochaine prière |
| Countdown | in 1 h 12 min | بعد ساعة و12 دقيقة | dans 1 h 12 min |
| Memorize | Memorize | وضع الحفظ | Mémoriser |
| Save (bookmark) | Save | وضع علامة | Enregistrer |
| Search placeholder | Search a surah, an ayah or a word | ابحث عن سورة أو آية أو كلمة | Rechercher une sourate, un verset ou un mot |
| Offline line | You're offline. Downloaded content still works. | أنت غير متصل. المحتوى المُنزَّل متاح دون إنترنت. | Vous êtes hors ligne. Le contenu téléchargé reste disponible. |
| Copied toast | Copied | تم النسخ | Copié |
| Undo | Undo | تراجع | Annuler |
| Retry | Try again | إعادة المحاولة | Réessayer |
| Morning adhkar | Morning adhkar | أذكار الصباح | Adhkar du matin |
| Done today | Done today | أُنجِزت اليوم | Terminé aujourd'hui |
| Facing the Qibla | Facing the Qibla | أنت باتجاه القبلة | Face à la Qibla |
| Go to ayah | Go to ayah | الانتقال إلى آية | Aller au verset |
| 404 title | This page doesn't exist | هذه الصفحة غير موجودة | Cette page n'existe pas |

### Voice

- Calm, short, present tense. One idea per sentence. No exclamation marks, no emoji, no jokes.
- Arabic: Modern Standard Arabic, neutral noun forms for buttons ("تشغيل", "تنزيل") instead of gendered imperatives.
- Terms stay consistent: surah / سورة / sourate; ayah / آية / verset; juz, hizb, tafsir, adhkar, khatma, Qibla in all three. ﷺ after the Prophet's name in every language.
- Errors say what happened and what to do next. Never blame the user, never show error codes in the main text.

### Accessibility (WCAG 2.2 AA)

- Contrast per section 2; focus ring per section 5; 44 px targets; zoom to 200% without loss of content or sideways page scrolling.
- Landmarks: one `<header>`, `<nav>` with a label for the rail and the tab bar, `<main>`, `<footer>`. A "Skip to content" link as the first focusable element.
- Headings in order on every page (one `h1`). Lists are real lists, tables have header cells.
- Every icon button has a translated `aria-label`. Decorative icons and ornaments are `aria-hidden`.
- Live regions only where useful and never chatty: search counts, counter values, memorization progress, the countdown only when the next prayer changes.
- Overlays trap focus, close on Esc, and return focus to the button that opened them.
- No information by colour alone: prayer states, grades, download states and progress all carry words or icons too.
- Respect `prefers-reduced-motion`, `prefers-contrast: more` (use `--border-strong` for all borders and `--text` for secondary text) and forced colours mode (outlines stay visible).

### Performance budgets

- On a mid-range phone over 4G: Largest Contentful Paint under 2.5 s, Interaction to Next Paint under 200 ms, Cumulative Layout Shift under 0.1.
- Keep every route lazy (Home excepted). Initial JavaScript for Home under 170 KB gzipped.
- Only the fonts of the current language plus the Quran font load at start; all subset to woff2.
- Long lists: `content-visibility: auto` with `contain-intrinsic-size`, memoized rows, no work on scroll beyond a passive listener with `requestAnimationFrame`.
- Debounce search (150 to 250 ms), throttle scroll-linked UI (progress line, title swap) to animation frames.

### PWA and native feel

- Manifest: name and short name from `src/config`, `display: standalone`, maskable icons, `theme_color` and `background_color` matching the light theme; update `<meta name="theme-color">` at runtime per theme.
- Keep the four shortcuts (Quran, Prayer times, Adhkar, Continue) and add Tasbih.
- Service worker: precache the app shell; stale-while-revalidate for API data; cache-first for downloaded audio and fonts; an offline fallback for uncached pages that offers downloaded content.
- iPhone: `apple-touch-icon`, `apple-mobile-web-app-status-bar-style: black-translucent`, safe-area padding everywhere.
- Native touches: `-webkit-tap-highlight-color: transparent` with real pressed states, `overscroll-behavior: contain` inside sheets, no text selection on buttons and bars (Quran and hadith text stay selectable), `touch-action: manipulation` on counters to remove tap delay.

## 18. Build order and acceptance checklist

Build in eleven phases, foundations first and Home last (it reuses cards from every section). Stop after each phase, report what changed, and wait for review.

### Phases

1. **Foundations.** All tokens from sections 2 to 4 in `src/styles/index.css` (three themes, section accents, type scale, spacing, radius, shadows, motion), self-hosted fonts with subsets and preloads, theme switching with `theme-color`. Replace every raw colour in components with tokens (search the code for `#` colours and `rgb(` to prove none remain).
2. **Components.** Restyle and complete `src/components/ui/` per section 5: buttons, inputs, search field, segmented control, tabs, chips, sort button, switch, stepper, slider, select, rows, grouped list, cards, badges, progress, sheet, dialog, menu, toast, tooltip, skeleton, empty and error states, PageHeader, SectionHeader, PrevNext. Add a component gallery page that exists only in development builds (`import.meta.env.DEV`), never in production routes.
3. **Shells and navigation.** Side rail, app bar with large titles, the five-tab bar and `tabOf()` update, mini player, command palette, offline line, adhan banner, update and install prompts, city picker, footer (section 6).
4. **Quran.** Index with filters, surah reader with both modes, ayah actions, audio following, word by word, tafsir panel, memorization mode, reading settings, image studio, juz page, search page (sections 8 to 10).
5. **Prayer.** Prayer times page with calculation and adhan groups, monthly calendar with print, .ics and CSV, Qibla (section 11).
6. **Adhkar.** Adhkar home, category counter with focus mode, tasbih (section 12).
7. **Listen.** Reciter library with filters, reciter page with download states, full player, Media Session (section 13).
8. **Hadith.** Home, book, section, single hadith, shared hadith card (section 14).
9. **App pages.** Library with all six tabs including collections and khatma setup, Settings with backup and restore, Offline downloads, More, About, 404 (sections 15 and 16).
10. **Home.** All cards, first-visit setup, desktop grid, Friday and Ramadan details (section 7).
11. **Quality pass.** Run the checklist below on every page, in three languages and three themes, at 375, 768 and 1280 px. Fix everything before calling the redesign done.

### Acceptance checklist

**Routes and data**

- [ ] Every route, parameter, hash and redirect in `SITE-STRUCTURE.md` works as before, including `/continue`, `/sorah/:id` and `/PrayerTimes`.
- [ ] All deep-link examples from the structure file open the right place with the right highlight.
- [ ] Existing saved items, notes, history, khatma and settings load without loss after the update.
- [ ] Back follows the existing back rule on every page, including links opened in a new tab.

**Visual**

- [ ] No raw hex or rgb colours outside `index.css`.
- [ ] One accent hue per page (Home tiles excepted), no gradients, no emoji.
- [ ] Light, dark and sepia themes all pass the contrast numbers in section 2.
- [ ] Text never smaller than 12 px; Quran text never cut in the reader or on Home.

**RTL and languages**

- [ ] Every string exists in Arabic, English and French.
- [ ] Arabic layout mirrors correctly, including icons, swipes, sliders and the seek bar; the play triangle does not mirror.
- [ ] French strings fit without truncation in buttons, tabs and tiles.
- [ ] "Save" and "Memorize" never share the word حفظ in the Arabic interface.

**Accessibility**

- [ ] Every action works with the keyboard alone, with a visible focus ring.
- [ ] Every icon button has a translated accessible name.
- [ ] Screen reader check on Home, the reader, the adhkar counter and the prayer page (VoiceOver or TalkBack).
- [ ] Reduced motion removes slides and smooth scrolling.
- [ ] Pages stay usable at 200% zoom.

**Behaviour**

- [ ] Memorization opens from the reader bar, the surah header, an ayah menu and the Home tile.
- [ ] Adhkar progress survives a reload and resets at midnight.
- [ ] Audio keeps playing across pages and with the screen locked; lock-screen controls work.
- [ ] Offline: downloaded surahs, the forty-hadith books, prayer times and adhkar all work with the network off.
- [ ] Every list has its empty state, every network view has loading, error and offline states.

**Performance and PWA**

- [ ] LCP under 2.5 s, INP under 200 ms and CLS under 0.1 on a mid-range phone profile.
- [ ] The installed app shows the right theme colour, safe areas and the five shortcuts.
