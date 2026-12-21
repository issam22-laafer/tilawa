# Moving to rahiquna.com

Manual steps to move the site from `tilawa-website.vercel.app` to `www.rahiquna.com` without users losing
their data. The code for this is already in place: you only do the Vercel, DNS and Search Console
steps below.

## Why the old address can't just redirect

Bookmarks, notes, khatma, history, settings and downloads are stored per origin, so the new domain
starts empty. A plain 301 redirect would leave each user's data behind on the old address.

The old address therefore serves a small hand-off page, `moved.html`. The page:

1. reads the visitor's data (localStorage);
2. compresses it;
3. opens `https://www.rahiquna.com{same path}#transfer=…`. The part after `#` is never sent to any server.

The new site then merges that data into its own storage and shows "نُقلت محفوظاتك وإعداداتك إلى رحيقنا".

## 1. Domains (Vercel → Project → Settings → Domains)

1. Add `rahiquna.com` and `www.rahiquna.com`. `www` is the main address: set the apex
   (`rahiquna.com`) to redirect to it.
2. Copy the DNS records Vercel shows into your registrar. Usually that's an `A` record for the apex and a
   `CNAME` for `www`.
3. Wait until Vercel shows both domains as valid, with SSL issued.
4. **Keep `tilawa-website.vercel.app` on the same project.** The host-conditioned rewrite in `vercel.json`
   only applies to domains of this project. That rewrite sends every path on the old host to `/moved.html`.

## 2. Environment

Set `VITE_SITE_URL=https://www.rahiquna.com` for Production (Settings → Environment Variables). It feeds:
- the canonical URL and OG tags;
- the sitemap and robots.txt;
- share links;
- the target of the hand-off page.

`.ics` UIDs use the domain from `src/config/brand.ts`.

If you leave the variable unset, the default in `src/config/brand.ts` is the same value.

## 3. Deploy

Deploy once. The same build serves both hosts:

| Host | What it serves |
|---|---|
| `www.rahiquna.com` | the app |
| `rahiquna.com` | a permanent redirect to `www` |
| `tilawa-website.vercel.app` | `moved.html` for every path |

The service worker also checks the host. On the old host it deletes every cache and stops serving the
app, so an installed old PWA loads `moved.html` on its next launch.

## 4. Test on real devices

Do three runs before announcing the move:

1. **Old installed PWA (Android Chrome)** that has saved ayahs and notes:
   - Open it. It should show "انتقلنا إلى رحيقنا" with the install steps and the button "انقل محفوظاتي وافتح رحيقنا".
   - Tap the button. Rahiquna should open with the same bookmarks and notes and the confirmation toast.
2. **Old Safari tab with data:** visit any old URL, e.g. `tilawa-website.vercel.app/surah/2/255`. It should land on
   `www.rahiquna.com/surah/2/255` with the data and the toast, and with no `#transfer=` left in the address bar.
3. **Fresh visitor:** an old URL with no saved data should go straight to the same path on `rahiquna.com`.

If someone has a very large data set (over about 1.5 MB, which is rare), the hand-off page offers
"نزّل نسخة احتياطية" instead. They then import the file on rahiquna.com in Settings › Data.

## 5. Search Console

1. Follow [SEO.md](SEO.md): add the property and submit `https://www.rahiquna.com/sitemap.xml`.
2. Leave the old host as is. `moved.html` carries `canonical` → the new URL and `noindex`.

## What users have to redo

- **Downloaded recitations:** the browser can't move Cache Storage between domains. After a hand-off,
  Settings › التحميلات shows a one-time note: "أعد تحميل السور للاستماع دون إنترنت".
- **Offline translations / tafsir packs:** these download again when needed.
- **The installed app:** users install Rahiquna from rahiquna.com and delete the old app. The hand-off page
  explains how on Android and iOS.

## Storage names after the rename

| Where | Before | After |
|---|---|---|
| localStorage | `tilawa-<store>`, `palette-recent`, `search-recent` | `rahiquna-<store>` (moved once on start, flag `rahiquna:migrated-v1`) |
| IndexedDB | `keyval-store` (idb-keyval default) | `rahiquna-db` (text packs moved; query cache rebuilt) |
| Cache Storage | `data-v1`, `api-v1`, `audio-v1`, `hadith-v1`, `tilawa-audio` | `rahiquna-data-v1`, `rahiquna-api-v1`, `rahiquna-audio-v1`, `rahiquna-hadith-v1` (downloaded audio copied over on the same origin) |
| Backup file | `app: "tilawa"` | `app: "rahiquna"`, file `rahiquna-backup-YYYY-MM-DD.json`. Old files still import |

The PWA manifest on the new origin has `id: "/"` and `start_url: "/?source=pwa"`. Don't change them later.
