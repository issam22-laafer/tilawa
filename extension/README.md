# Rahiquna for Chrome

Shows a random ayah or dua in a notification, at the interval set in its popup. Works offline while Chrome is running; asks for no site access and sends nothing anywhere.

- Try it: `chrome://extensions` → Developer mode → Load unpacked → this folder.
- `npm run build:extension` regenerates `data/`, `icons/` and `fonts/` from the site's data and writes `rahiquna-extension.zip`, the file to upload to the Chrome Web Store. Raise `version` in `manifest.json` for each upload.
- Texts come from the site's own files: never edit `data/items.json` by hand. The adhkar are by Seen Arabic (MIT, `src/data/adhkar/LICENSE-Seen-Arabic.txt`).
- `core.js`: settings, choice, schedule, notification. `background.js`: the alarm. `popup.*`: the window. `_locales/`: ar, en, fr (Chrome picks by its own language).
