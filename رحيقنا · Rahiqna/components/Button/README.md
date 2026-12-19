# Button

There are five quiet pill-shaped variants. **Primary** (green) is used at most once per section, for the one thing the section is for.

- **primary:** `green` fill and `on-green` text, e.g. تابع القراءة · استخدم موقعي · تشغيل الكل.
- **secondary:** a 1 px `line` border and `ink` text, e.g. الجدول الشهري · اختر مدينة · تحميل.
- **ghost:** `muted` text and an icon, which turn `ink` on hover. Use it for ayah actions and toolbars.
- **danger:** `error` text and border. Use it only for destructive actions, and confirm with an action sheet or an undo toast.
- **icon:** a 44 px circle with a `muted` icon. It needs an `aria-label` and a tooltip.

All buttons are 40 px tall (44 px on touch), with the icon at 18 px on the start side. They need a pressed state (scale .97), a loading state (keep the width) and a disabled state (45% opacity, `aria-disabled`). Focus is a 2 px `green` outline for keyboard focus only. **Actions are never underlined links.**
