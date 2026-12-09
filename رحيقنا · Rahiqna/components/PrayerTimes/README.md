# PrayerTimes

This is the six-cell hairline grid for the day's prayers (Fajr, Sunrise, Dhuhr, Asr, Maghrib, Isha). Build it from a container with `background: var(--rule); gap: 1px`, with each cell on `paper`.

- **Next prayer:** `green-tint` background, a 2 px `green` bar on top, name and time in `green`, plus the live countdown ("بعد ٤٢ دقيقة"). Show the countdown only once on the page.
- **Past prayers:** the time is in `faint`. **Upcoming prayers:** the time is in `ink`.
- Each prayer except sunrise has a bell icon button: filled `green` when the adhan is on, `muted` outline when it's off.
- Times use tabular numbers and Arabic-Indic digits without a leading zero (٥:٤٣, not ٠٥:٤٣).
- **Mobile:** a 3×2 grid, or an inset list with the bells on the end side.
