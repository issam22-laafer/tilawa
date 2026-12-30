# Search visibility (Google, Bing and AI answers)

What the site does to be found, and the steps to get it listed. The code part is done at build time; the listing part
(sections 1 to 3) is done by the site owner, once.

## 1. Deploy, then check

After the deploy, open these in a private window:

| Address | Expected |
|---|---|
| `https://www.rahiquna.com/surah/2/255` | the ayah, not a 404 |
| `https://www.rahiquna.com/hadith/nawawi/1` | the hadith |
| `https://www.rahiquna.com/settings` | the settings page |
| `https://www.rahiquna.com/nope` | "page not found", with status 404 |
| `https://www.rahiquna.com/prayer-times/casablanca` | today's times in Casablanca |
| `https://www.rahiquna.com/sitemap.xml` | 504 addresses |

## 2. Google Search Console

1. Go to https://search.google.com/search-console and add a **Domain** property: `rahiquna.com`.
2. Google shows a TXT record. Add it at your DNS provider, wait a few minutes, then press **Verify**.
   - Without DNS access, add a **URL prefix** property for `https://www.rahiquna.com` instead and choose "HTML tag". Put
     only the tag's `content` value in Vercel as `VITE_GOOGLE_VERIFICATION` (Production), redeploy, then verify.
3. **Sitemaps** → submit `https://www.rahiquna.com/sitemap.xml`.
4. **URL Inspection** → paste an address → **Request indexing**. There is a small daily limit, so start with:
   `/`, `/quran`, `/surah/18`, `/surah/36`, `/surah/67`, `/surah/2`, `/adhkar/morning`, `/adhkar/evening`,
   `/hadith/nawawi`, `/prayer-times`.
5. Come back weekly to **Pages** (what is indexed and why the rest isn't) and **Performance** (the searches people used).

To see whether the site is listed, search Google for `site:rahiquna.com`.

New sites usually wait from days to several weeks. Google doesn't promise to index a page, and nobody can guarantee a
position.

## 3. Bing, and the assistants that use its index

1. Go to https://www.bing.com/webmasters and choose **Import from Google Search Console**.
2. After a deploy that changes pages, run `npm run indexnow`. It sends the live sitemap's addresses to Bing, Yandex and
   others. Google doesn't take part in IndexNow.

## 4. Links from other sites

A new domain with no links to it is trusted little, and this is the part code can't do. Useful places: your own social
profiles, the GitHub repository's website field, Arabic and Islamic app directories, mosque and school sites, and
forums where people ask for an ad-free Quran site. Don't buy links: Google treats them as spam.

## What the build does

- **One HTML file per public page** (`scripts/seo-pages.mjs`, written by `vite.config.js`): title, description, canonical,
  share tags, structured data and the page's real text. Crawlers that don't run JavaScript, which includes many AI ones,
  can read it.
- **788 pages:** the main pages, the sunnahs (one page per subject), 58 cities' prayer times, 114 surahs with their text, 30 juz, the adhkar, the hadith books, every hadith of the
  three forty-hadith books, and the chapters of Bukhari and Muslim.
- **Real 404s.** `vercel.json` lists the addresses the app answers without a prerendered file; they get `app.html`.
  Anything else gets `404.html` with status 404.
- **Structured data:** WebSite, BreadcrumbList and, on the About page, FAQPage. Google no longer shows FAQ rich results;
  the questions are there because people and AI assistants read the answers.
- **Facts at the end of each surah** (`SurahFacts.tsx`): place of revelation, ayahs, order, pages and juz, the things
  people ask in search.
- **Prayer times by city** (`/prayer-times/{city}`, `PrayerCity.tsx`): today's times, the month, the year, the qibla and
  nearby cities. The list is `src/data/prayer/cities.json`; add a line there and the page, links and sitemap entry follow.
  Google runs JavaScript and sees today's times. Crawlers that don't get the year's table, which starts at the month of
  the last deploy, so deploy at least a few times a year.
- **`robots.txt`, `sitemap.xml` and `llms.txt`.** `llms.txt` is a short guide for AI assistants. It is cheap to have,
  but there is no solid evidence that it helps.

## Rules to keep

- **A new route** goes in `scripts/seo-pages.mjs` if it is public, or in `vercel.json` rewrites if not.
  `npm run check:seo` fails otherwise. Run it after a build and it also checks every built page.
- **Never point a rewrite at `/index.html`.** With `cleanUrls` that is a 404 on Vercel. It broke every shared ayah link.
- **Don't add keywords or text that visitors can't see.**

## Limits

- **Only Arabic can rank.** The language is a setting, not part of the address, so Google never sees English or French.
  Fixing that needs separate addresses (`/en/…`, `/fr/…`).
- **City pages cover Morocco only.** Another country needs its cities in `src/data/prayer/cities.json`, with names in the
  three languages, and its method checked first (as `scripts/check-morocco-method.ts` does). Wait until the Moroccan
  pages get visits: many thin pages at once can count against a young site.
- **Ayah links point to their surah** as the canonical page, so single ayahs aren't listed separately.
