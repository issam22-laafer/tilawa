# AyahCard

This is one ayah in the "آية بآية" reader: Quran text in `ink` (Amiri Quran, user size, line-height 2.2) and the marker ﴿n﴾ in `green`, always with Arabic-Indic digits.

- **States:**
  - Default: hairline separator.
  - **Playing:** `green-tint` background and a 3 px `green` bar on the start edge.
  - **Deep-linked or search match:** `honey-tint` background that fades out over 2.5 s.
  - Bookmarked ayahs get a small filled `green` bookmark next to the marker.
- **Actions:**
  - The "⋯" icon button sits in the end gutter and never wraps onto its own line. It opens the action sheet: استمع · التفسير · حفظ · نسخ · مشاركة · صورة · ملاحظة.
  - On mobile, tapping the ayah selects it and shows an action bar.
- Never put UI elements inside the Quran text line.
