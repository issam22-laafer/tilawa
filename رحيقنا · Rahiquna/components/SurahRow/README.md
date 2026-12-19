# SurahRow

This is the hairline list row used for surahs, juz, reciters, hadith books and library items. The whole row is a link.

- **Layout:** a number badge (34 px circle), the Arabic name (Amiri 22) over the Latin name (`faint` 13), meta on the end side, then a chevron.
- **In progress:** the badge and meta turn `green`. The meta shows "٢٥٥ من ٢٨٦" (never "286/255"), and a 2 px green progress line runs along the bottom.
- **Hover:** a soft background with `radius-sm`. On touch, the chevron is always visible.
- **Grid:** 3 columns at ≥1024 px, 2 on tablet, 1 on mobile, with `space-12` between columns.
