# Rahiquna for Chrome

Shows a random ayah, Quran dua or dhikr in a notification, at the interval set in its popup, with saved items, light and dark themes and three languages. Works offline while Chrome is running; asks for no site access and sends nothing anywhere.

- Try it: `chrome://extensions` → Developer mode → Load unpacked → this folder.
- `npm run build:extension` regenerates `data/`, `icons/` and `fonts/` from the site's data and writes `rahiquna-extension.zip`, the file to upload to the Chrome Web Store. Raise `version` in `manifest.json` for each upload.
- Texts come from the site's own files: never edit `data/items.json` by hand. The sunnah duas are cut from fawazahmed0/hadith-api (The Unlicense) by `scripts/build-sunnah-duas.mjs`, which only accepts sahih hadiths. The adhkar are by Seen Arabic (MIT, `src/data/adhkar/LICENSE-Seen-Arabic.txt`).
- `core.js`: settings, choice, schedule, notification. `background.js`: the alarm. `popup.*`: the window. `_locales/`: ar, en, fr (Chrome's own language, unless another is chosen in the settings).
- `scripts/check-extension.mjs` (part of `npm run lint`) checks the schedule, the strings and that every text matches the site.
- `node scripts/extension-screenshots.mjs` redraws the store images in `docs/chrome-store/` from the real popup.
