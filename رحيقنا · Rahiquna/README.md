# رحيقنا · Rahiquna

**Rahiquna** is a free Islamic platform for reading and listening to the Quran, reading hadith, prayer times, adhan and adhkar. It works on the web and as an installed app, with no sign-up, no ads, and all data kept on the user's device.

The name comes from ﴿يُسْقَوْنَ مِن رَّحِيقٍ مَّخْتُومٍ ۝ خِتَامُهُ مِسْكٌ﴾ (المطففين ٢٥–٢٦). *Raḥīq* is the pure, sealed nectar of Paradise; *-nā* means "ours". The identity comes from that verse:
- **the seal** (khatam), an eight-point star, gives the mark;
- **the nectar**, a honey drop, sits at the seal's centre;
- **musk** is the rare third colour.

The interface itself stays quiet, like paper and ink, so the Quran text is always the loudest thing on the screen.

---

## 1. Brand principles

1. **The text first.** Quran, hadith and adhkar are the content; everything else steps back. One accent per screen, no decoration competing with the text.
2. **Calm and dignified.** No exclamation marks, no gamified streak confetti, no emoji, no stock photos of people, no gradients.
3. **Honest and private.** Say plainly that data stays on the device ("تُحفظ على جهازك فقط"). Never imply accounts, tracking or cloud sync.
4. **Human-made, not templated.** Hairline rules instead of cards and shadows, Amiri headings, generous white space, real Arabic typography.
5. **Arabic first, three languages always.** Every screen is designed RTL first, then mirrored for English and French.

---

## 2. Voice and copy

- **Tone:** gentle, respectful, short. Use second person singular, in Modern Standard Arabic that is easy to read.
- **Buttons are verbs:** "استمع", "تابع القراءة", "احفظ", "حمّل". **Links are destinations:** "كل المواقيت ←".
- **Honorifics:** ﷺ after the Prophet's name, and "رضي الله عنه/عنها" in hadith sources where the data has them. Never abbreviate them to (ص).
- **Quran references:** "البقرة · ٢٥٥" in UI, ﴿…﴾ around quoted ayahs, and "(سورة الكهف، الآية ٤٥)" in long text.
- **Hadith:** always show the source and number ("صحيح البخاري · رقم ١"). Show a grade only when the data provides it.
- **Numbers:** Arabic-Indic digits (٠١٢٣٤٥٦٧٨٩) in the Arabic UI. **Ayah markers are always Arabic-Indic.** Wrap mixed-direction numbers in `<bdi>`, and write progress as "٢٥٥ من ٢٨٦", not "255/286".
- **Examples:**
  - Empty state: "لم تحفظ أي آية بعد — اضغط على رقم الآية أثناء القراءة لحفظها."
  - Offline: "أنت غير متصل · المحتوى المحمَّل متاح."
  - Avoid: "مرحباً بك في أفضل تطبيق قرآن!!" and "🔥 ١٠ أيام متتالية".

---

## 3. Logo

**The mark** is an eight-point seal (two overlapping squares merged into one star outline) with a nectar drop at its centre. It reads as *seal + nectar*: رحيق مختوم.

**The wordmark** is always **live text**, never an image of text:
- Arabic: **رحيقنا** in Amiri 700;
- Latin: **Rahiquna** in IBM Plex Sans 600, letter-spacing −0.01em (style `wordmark-latin`).

**Lockup:** the mark sits on the start side of the wordmark (to its right in RTL, to its left in LTR). The mark is 1.1× the wordmark's cap/x-height, and the gap is 0.4× the text height.

| File | Use |
|---|---|
| `rahiquna-mark-ink.svg` | Default mark on paper: ink seal `#1E1C18`, green drop `#2B5D4A` |
| `rahiquna-mark-green.svg` | Brand-coloured mark on paper: green seal, honey drop `#8A5A12` |
| `rahiquna-mark-paper.svg` | Mark on dark or green grounds: paper seal `#ECE6D9`, honey drop `#E0B060` |
| `rahiquna-app-icon.svg` | App icon / PWA / splash: `green-deep` square (radius 22% of side), paper seal, honey drop. Keep the mark inside the central 80% for maskable icons |
| `rahiquna-favicon.svg` | Favicon: ink seal, green drop |

**Rules:**
- Clear space around the mark is at least ¼ of its width.
- Minimum size: 16 px (favicon), 24 px in UI.
- Don't rotate, outline, add shadows or gradients, recolour outside these three versions, or place the ink mark on dark grounds.
- Don't put Arabic calligraphy or Quran text inside the logo.

---

## 4. Colour

The palette uses three hues, each with a meaning, on paper and ink. Token names are the CSS variables (`--green`, `--honey` …), with a light (Paper) and dark (Night) theme.

| Role | Tokens | Where |
|---|---|---|
| Ground | `paper`, `surface` | page; sheets, sticky bars, list groups |
| Text | `ink`, `muted`, `faint` | content; secondary/labels; meta only (≥13px) |
| Structure | `rule`, `line` | hairline dividers (decorative); control borders and link underlines (≥3:1) |
| **Green**, guidance (brand) | `green`, `green-deep`, `green-tint`, `on-green` | primary buttons, ayah markers, active states, next prayer, progress, focus |
| **Honey**, nectar | `honey`, `honey-bright`, `honey-tint` | highlights that aren't actions: ayah-of-the-day label, milestones, deep-link and search highlight, grade "حسن" |
| **Musk**, the seal | `musk`, `musk-tint` | rare: hadith section accents, Jumuʿa and Ramadan moments |
| Error | `error`, `error-tint` | errors and destructive actions only |

**How much of each colour:** about **80% paper, 15% ink, 4% green, 1% honey/musk**. Green is the only colour used for actions. Honey and musk never appear on buttons.

**Rules:**
- **Selected / current** = `green-tint` background + `ink` text in weight 600. Never show it with colour alone; add weight, an indicator bar or an icon.
- **Text contrast** is ≥ 4.5:1 in both themes, and controls and icons are ≥ 3:1 (`line`). All tokens above pass on `paper` and `surface`; `faint` is for 13px+ only.
- **`honey-bright`** is for brand graphics (the icon drop, splash, cover) and never for text on paper.
- **Grade badges:** صحيح = `green` outline, حسن = `honey` outline, ضعيف = `muted` outline. Always show the word as well as the colour.

---

## 5. Typography

| Family | Font | For |
|---|---|---|
| `display` | **Amiri** 700 | wordmark, page and section titles, surah names, big numbers |
| `quran` | **Amiri Quran** | every Quran ayah (KFGQPC Uthmanic Hafs is an accepted alternative in the reader) |
| `reading` | **Noto Naskh Arabic** | hadith, tafsir, long reading text |
| `ui` | **IBM Plex Sans Arabic** 400/500/600 | all interface text |
| `latin` | **IBM Plex Sans** | Latin wordmark, English/French UI (pairs with Plex Arabic) |

All fonts are free Google Fonts (load `css2` with `display=swap`; preload Amiri Quran on reader routes).

**Rules:**
- **Line heights:** Quran text gets 2.1–2.2. Arabic UI text gets 1.6–1.7. Never set Arabic tighter than 1.5.
- **Sizes:** body 16 px. **No Arabic text below 13 px**; the mobile tab labels at 11 px are the only exception.
- **Tashkeel** is kept in Quran, hadith and adhkar text. UI text doesn't use it.
- **Numbers in tables and times** use `font-variant-numeric: tabular-nums`.

---

## 6. Layout and shape

- **Desktop:**
  - editorial column `max-width: 1080px` (dashboards and the reader with side panels go to 1280px);
  - 32 px gutters (`space-8`), sections `space-18`–`space-24` apart.
- **Mobile:**
  - 16 px padding (`space-4`), sections `space-12` apart;
  - an app shell with a top app bar and a 5-tab bottom bar (الرئيسية · القرآن · الاستماع · الصلاة · المزيد).
- **Structure with hairlines.** Separate rows and sections with 1 px `rule` lines.
  - **Hairline grid:** a container with `background: var(--rule); gap: 1px` and children on `paper`, for prayer times and category grids.
  - Cards (`surface`, `radius-lg`) are used only on the home dashboard and in mobile list groups.
- **Shadows:** none, except `shadow-sheet` on bottom sheets and the mini player.
- **Radii:** buttons, search fields, segmented controls and badges are pills (`radius-pill`); inputs `radius-md`; cards and sheets `radius-lg`; hover backgrounds `radius-sm`.
- **Touch targets** are ≥ 44 px on touch devices. Focus is a 2 px `green` outline with a 3 px offset, shown only for keyboard focus (`:focus-visible`).

---

## 7. Iconography

- [Lucide](https://lucide.dev) style: 24 px grid, **1.75 stroke**, round caps and joins, no fills (except active states: filled bookmark, filled bell).
- **Colours:** `muted` by default, `ink` on hover or when active, `green` when selected or on.
- The **`assets/Icons`** set covers the platform's own concepts: mushaf, listen, prayer-time, qibla, adhan, bookmark, hadith, tasbih. Use Lucide for generic actions (play, share, copy, search, settings).
- **Don't use:** emoji, pictures of people, mosque clip-art, or icons inside Quran text.

---

## 8. Patterns: what to use

| Need | Use |
|---|---|
| The one main action | **Primary button** (green pill) — once per section |
| Other actions | **Secondary** (line-bordered pill) or **ghost** (text + icon) buttons |
| Navigation in text or lists | links with a `line` underline, or whole-row links with a chevron |
| Choosing one option | **Segmented control** (pill, `green-tint` selected) |
| On/off | **Switch** (`green` when on) |
| Prayer times | hairline grid; next prayer = `green-tint` + green bar + countdown; past = `faint` |
| Surah / juz / reciter / hadith book lists | hairline rows: number badge · Arabic name + Latin name · meta · chevron |
| Ayah | Quran text in `ink`, marker ﴿n﴾ in `green`; playing = `green-tint` + start bar; deep-linked = `honey-tint` fade |
| Feedback | toast pill (ink background, paper text), with "تراجع" (undo) for destructive actions |
| Secondary UI on mobile | bottom sheets with a drag handle, not centred modals |

The **Components** section has a live preview and rules for each of these.

---

## 9. Motion

Motion is short and quiet:
- 150 ms for colour and opacity, 200 ms for sheets and bars, `cubic-bezier(.2,.8,.2,1)`;
- pressed buttons scale to .97;
- no bouncing, no parallax, nothing moving behind Quran text.

`prefers-reduced-motion` turns everything into fades.

---

## 10. Using this system (for developers and agents)

- **Tokens:** read `tokens.json`, or use the generated CSS variables (`--paper`, `--ink`, `--green` …). Set the theme with `data-theme="light|dark"` on `<html>`.
- **Component styles:** `components/bundle.css` has reference classes (`.rq-btn`, `.rq-seg`, `.rq-row`, `.rq-prayers` …) that the component previews use. Port them into the app's own components; don't copy the hex values.
- **Assets:** the logo files under `assets/Logos` are the source of truth. Export PNGs (16–512) and the maskable icon from `rahiquna-app-icon.svg`.
- **Name:** use رحيقنا in Arabic and Rahiquna in Latin scripts. The domain is `rahiquna.com`. Never write "Rahiquna" in the Arabic UI or "رحيقنا" in the English UI, except in the lockup.
