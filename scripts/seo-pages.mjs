// Every public page with its own title and description, built from the site's data and Arabic strings.
// One list feeds the sitemap and the per-page HTML heads written at build time (see vite.config.js), so crawlers and
// link previews (which don't run JavaScript) get the right title, description and canonical URL for each page.
import { readFileSync } from "node:fs";
import { hadithSnippet } from "../src/features/hadith/parse.ts";
import { distanceKm, MAKKAH, qiblaBearing } from "../src/lib/geo.ts";
import { computeTimings, dayInZone } from "../src/lib/prayer/calc.ts";
import { METHOD_NAMES_AR, methodForCountry, schoolForCountry } from "../src/lib/prayer/methods.ts";

const json = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), "utf8"));

/** "{{name}}" interpolation, with Arabic plural forms for keys that have them (key_one, key_few, key_other…). */
function tr(ar, key, vars = {}) {
  const parts = key.split(".");
  const holder = parts.slice(0, -1).reduce((o, p) => o?.[p], ar);
  const leaf = parts.at(-1);
  let s = holder?.[leaf];
  if (s == null && "count" in vars) s = holder?.[`${leaf}_${new Intl.PluralRules("ar").select(vars.count)}`] ?? holder?.[`${leaf}_other`];
  if (typeof s !== "string") throw new Error(`missing string ${key}`);
  return s.replace(/\{\{(\w+)\}\}/g, (_, k) => String(vars[k] ?? ""));
}

/** 123, as the interface shows them by default. */
const num = (n) => new Intl.NumberFormat("ar-u-nu-latn", { useGrouping: false }).format(n);

const ADHKAR = [
  ["morning", "adhkar.morning"],
  ["evening", "adhkar.evening"],
  ["after-prayer", "adhkar.afterPrayer"],
  ["sleep", "adhkar.sleep"],
  ["waking", "adhkar.waking"],
];

export function seoPages(brandName) {
  const ar = json("src/lib/i18n/ar.json");
  // As the page itself writes them (the "digits" postprocessor in src/lib/i18n).
  const t = (k, v) => tr(ar, k, { brand: brandName, ...v }).replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/٪/g, "%");
  const title = (s) => `${s} · ${brandName}`;
  const chapters = json("public/data/chapters.json");
  const juzs = json("public/data/juz.json");
  const books = json("public/data/hadith/books.json");
  const ch = (id) => chapters.find((c) => c.id === Number(id));
  const adhkarBundled = json("src/data/adhkar/morning-evening.json");
  const sunan = json("src/data/sunan.json");
  const duas = json("src/data/duas.json");
  const sectionsAr = json("src/data/hadith/sections-ar.json");
  const quran = (id) => json(`public/data/quran/${String(id).padStart(3, "0")}.json`).verses;
  const home = [brandName, "/"];
  const sec = {
    quran: [t("nav.quranFull"), "/quran"],
    prayer: [t("nav.prayer"), "/prayer-times"],
    adhkar: [t("nav.adhkar"), "/adhkar"],
    hadith: [t("nav.hadithFull"), "/hadith"],
    sunan: [t("sunan.title"), "/sunan"],
    duas: [t("duas.title"), "/duas"],
  };

  const range = (a, b) => (a === b ? num(a) : `${num(a)}–${num(b)}`);
  const surahLinks = chapters.map((c) => [`سورة ${c.name_arabic}`, `/surah/${c.id}`]);
  const juzLinks = juzs.map((j) => [t("index.juzName", { n: num(j.juz_number) }), `/juz/${j.juz_number}`]);
  const juzRange = (id) => {
    const inside = juzs.filter((j) => j.verse_mapping[id]).map((j) => j.juz_number);
    return range(inside[0], inside.at(-1));
  };
  /** A hadith book, then its own pages: every hadith of the "forty" books, every named kitab of the large ones. */
  const bookPages = (b) => {
    const crumbs = [home, sec.hadith, [b.ar, `/hadith/${b.key}`]];
    const kids = b.hasSections
      ? json(`public/data/hadith/${b.key}/sections.json`)
          .map((s) => ({ s, name: sectionsAr[b.key]?.[s.n]?.trim() }))
          .filter((x) => x.name)
          .map(({ s, name }) => ({
            path: `/hadith/${b.key}/section/${s.n}`,
            title: title(`${name} · ${b.ar}`),
            heading: name,
            crumbs,
            description: t("hadith.sectionMetaDescription", { section: name, book: b.ar, count: num(s.count), first: num(s.first), last: num(s.last) }),
          }))
      : json(`public/data/hadith/40/${b.key}.json`).map((h) => ({
          path: `/hadith/${b.key}/${h.n}`,
          title: title(`${t("hadith.hadithN", { n: num(h.n) })} · ${b.ar}`),
          heading: `${t("hadith.hadithN", { n: num(h.n) })} · ${b.ar}`,
          crumbName: t("hadith.hadithN", { n: num(h.n) }),
          crumbs,
          description: hadithSnippet(h.text),
          text: [h.text],
        }));
    // Previous / next, as on the page itself.
    kids.forEach((k, i) => (k.links = [kids[i - 1], kids[i + 1]].filter(Boolean).map((x) => [x.crumbName ?? x.heading, x.path])));
    const book = {
      path: `/hadith/${b.key}`,
      title: title(b.ar),
      crumbs: [home, sec.hadith],
      description: t(b.hasSections ? "hadith.bookMetaDescription" : "hadith.fortyMetaDescription", { name: b.ar, author: b.authorAr, n: num(b.hadithCount) }),
      links: kids.map((k) => [k.crumbName ?? k.heading, k.path]),
    };
    return [book, ...kids];
  };
  /** A city's prayer times (PrayerCity.tsx). Today's times come from JavaScript; this HTML has what stays true: the year's table. */
  const cities = json("src/data/prayer/cities.json");
  const PRAYERS = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"];
  const monthYear = new Intl.DateTimeFormat("ar-MA-u-nu-latn", { month: "long", year: "numeric", timeZone: "UTC" });
  const clock = (hhmm) => hhmm.replace(/^0/, "");
  const cityLink = (c) => [c.ar, `/prayer-times/${c.slug}`];
  const cityPages = cities.map((c) => {
    const deg = num(Math.round(qiblaBearing(c.lat, c.lng)));
    const { y, m } = dayInZone(c.tz);
    const km = (o) => distanceKm(c.lat, c.lng, o.lat, o.lng);
    return {
      path: `/prayer-times/${c.slug}`,
      title: title(`${t("prayerCity.heading", { city: c.ar })} · ${t("prayerCity.titleTail")}`),
      heading: t("prayerCity.heading", { city: c.ar }),
      crumbName: c.ar,
      crumbs: [home, sec.prayer],
      description: t("prayerCity.metaDescription", { city: c.ar, deg }),
      facts: [
        t("prayerCity.facts", { city: c.ar }),
        [
          [t("prayerCity.factMethod"), METHOD_NAMES_AR[methodForCountry(c.cc)]],
          [t("prayerCity.factQibla"), t("prayerCity.deg", { n: deg })],
          [t("prayerCity.factDistance"), t("prayerCity.km", { n: num(Math.round(km(MAKKAH) / 10) * 10) })],
        ],
      ],
      table: {
        heading: t("prayerCity.year"),
        intro: t("prayerCity.yearIntro", { city: c.ar }),
        head: [t("prayerCity.monthCol"), ...PRAYERS.map((k) => t(`prayer.${k.toLowerCase()}`))],
        rows: Array.from({ length: 12 }, (_, i) => {
          const day = { y: y + Math.floor((m - 1 + i) / 12), m: ((m - 1 + i) % 12) + 1, d: 1 };
          const times = computeTimings(c.lat, c.lng, c.tz, day, { method: methodForCountry(c.cc), school: schoolForCountry(c.cc), latitudeRule: null, tune: {} });
          return [monthYear.format(Date.UTC(day.y, day.m - 1, 1)), ...PRAYERS.map((k) => clock(times[k]))];
        }),
      },
      note: t("prayerCity.note"),
      links: cities.filter((o) => o !== c).sort((a, b) => km(a) - km(b)).slice(0, 6).map(cityLink),
    };
  });
  const tailed = (name, tail) => title(`${t(name)} · ${t(tail)}`);
  const faq = [1, 2, 3, 4, 5, 6].map((i) => [t(`about.q${i}`), t(`about.a${i}`)]);

  const pages = [
    { path: "/", title: `${brandName} · ${t("site.titleTail")}`, description: t("site.description"), links: surahLinks },
    { path: "/quran", title: tailed("nav.quranFull", "quran.titleTail"), description: t("quran.metaDescription"), links: [["المصحف", "/mushaf"], ...surahLinks, ...juzLinks] },
    { path: "/mushaf", crumbs: [home, sec.quran], title: tailed("mushaf.title", "mushaf.subtitle"), description: t("mushaf.metaDescription", { n: num(604) }), links: surahLinks },
    {
      path: "/prayer-times",
      title: tailed("nav.prayer", "prayer.titleTail"),
      description: t("prayer.metaDescription"),
      links: [
        [t("prayer.monthly"), "/prayer-times/calendar"],
        [t("prayer.qibla"), "/prayer-times/qibla"],
        ...cities.map(cityLink),
      ],
    },
    ...cityPages,
    { path: "/prayer-times/calendar", crumbs: [home, sec.prayer], title: title(t("prayer.monthly")), description: t("prayer.monthlyMetaDescription") },
    { path: "/prayer-times/qibla", crumbs: [home, sec.prayer], title: title(t("prayer.qibla")), description: t("qibla.metaDescription") },
    { path: "/prayer-times/log", crumbs: [home, sec.prayer], title: title(t("log.title")), description: t("log.metaDescription") },
    {
      path: "/adhkar",
      title: title(t("nav.adhkar")),
      description: t("adhkar.metaDescription"),
      links: [...ADHKAR.map(([slug, key]) => [t(key), `/adhkar/${slug}`]), [t("tasbih.title"), "/tasbih"]],
    },
    ...ADHKAR.map(([slug, key]) => ({
      path: `/adhkar/${slug}`,
      title: title(`${t(key)} · ${t("adhkar.titleTail")}`),
      heading: t(key),
      description: t("adhkar.categoryMetaDescription", { title: t(key) }),
      crumbs: [home, sec.adhkar],
      // Morning and evening adhkar ship with the app: their full text goes in the page for crawlers.
      text:
        slug === "morning" || slug === "evening"
          ? adhkarBundled
              .filter((x) => x.type === 0 || x.type === (slug === "morning" ? 1 : 2))
              .sort((a, b) => a.order - b.order)
              .map((x) => `${x.content} (${x.count_ar})`)
          : null,
    })),
    { path: "/sunan", title: title(t("sunan.title")), description: t("sunan.metaDescription"), links: sunan.map((c) => [c.title.ar, `/sunan/${c.slug}`]) },
    ...sunan.map((c) => ({
      path: `/sunan/${c.slug}`,
      title: title(`${c.title.ar} · ${t("nav.sunan")}`),
      description: t("sunan.categoryMetaDescription", { title: c.title.ar, about: c.about.ar }),
      crumbs: [home, sec.sunan],
      // Each sunnah, then its hadith and where it comes from.
      text: c.items.flatMap((x) => [`${x.title.ar}: ${x.how.ar}`, `${x.text} (${x.source ? `${x.source.name.ar}، ${x.source.site.ar}` : `${books.find((b) => b.key === x.book).ar}، ${num(x.known ?? x.number)}`})`]),
      links: c.items.filter((x) => x.book).map((x) => [`${books.find((b) => b.key === x.book).ar} ${num(x.known ?? x.number)}`, `/hadith/${x.book}/${x.number}`]),
    })),
    { path: "/duas", title: title(t("duas.title")), description: t("duas.metaDescription"), links: duas.map((c) => [c.title.ar, `/duas/${c.slug}`]) },
    ...duas.map((c) => ({
      path: `/duas/${c.slug}`,
      title: title(`${c.title.ar} · ${t("duas.title")}`),
      description: t("duas.categoryMetaDescription", { title: c.title.ar, about: c.about.ar }),
      crumbs: [home, sec.duas],
      // Each du'a: its words, when it is said, and where it comes from.
      text: c.items.flatMap((x) => [`${x.title.ar}: ${x.say.map(([a, b]) => x.text.slice(a, b)).join(" … ")}`, `${x.how.ar} (${x.source ? `${x.source.name.ar}، ${x.source.site.ar}` : `${books.find((b) => b.key === x.book).ar}، ${num(x.known ?? x.number)}`})`]),
      links: c.items.filter((x) => x.book).map((x) => [`${books.find((b) => b.key === x.book).ar} ${num(x.known ?? x.number)}`, `/hadith/${x.book}/${x.number}`]),
    })),
    { path: "/tasbih", crumbs: [home, sec.adhkar], title: title(t("tasbih.title")), description: t("tasbih.metaDescription") },
    { path: "/habits", title: title(t("habits.title")), description: t("habits.metaDescription") },
    { path: "/listen", title: tailed("nav.listen", "listen.titleTail"), description: t("listen.metaDescription") },
    { path: "/hadith", title: tailed("nav.hadithFull", "hadith.titleTail"), description: t("hadith.metaDescription"), links: books.map((b) => [b.ar, `/hadith/${b.key}`]) },
    ...books.flatMap((b) => bookPages(b)),
    { path: "/about", title: title(t("footer.about")), description: t("about.metaDescription"), text: [t("about.body")], faq },
    ...chapters.map((c) => ({
      path: `/surah/${c.id}`,
      title: title(`سورة ${c.name_arabic} · ${t("reader.titleTail")}`),
      heading: `سورة ${c.name_arabic}`,
      crumbs: [home, sec.quran],
      // The surah's full Uthmani text, as the reader shows it.
      text: quran(c.id).map((v) => `${v.u} ﴿${num(v.n)}﴾`),
      // The same facts the reader lists at the end of the surah (SurahFacts.tsx).
      facts: [
        t("reader.facts", { name: `سورة ${c.name_arabic}` }),
        [
          [t("reader.factType"), t(`index.${c.revelation_place}`)],
          [t("reader.factAyahs"), num(c.verses_count)],
          [t("reader.factOrder"), num(c.id)],
          [t("reader.factRevealed"), num(c.revelation_order)],
          [t("reader.factPages"), range(...c.pages)],
          [t("reader.factJuz"), juzRange(c.id)],
        ],
      ],
      links: [c.id > 1 && [`سورة ${ch(c.id - 1).name_arabic}`, `/surah/${c.id - 1}`], c.id < 114 && [`سورة ${ch(c.id + 1).name_arabic}`, `/surah/${c.id + 1}`]].filter(Boolean),
      description: t("reader.metaDescription", { name: c.name_arabic, count: c.verses_count, n: num(c.verses_count) }),
    })),
    ...juzs.map((j) => {
      const segs = Object.entries(j.verse_mapping);
      const [s0, r0] = segs[0];
      const [s1, r1] = segs.at(-1);
      const juz = t("index.juzName", { n: num(j.juz_number) });
      return {
        path: `/juz/${j.juz_number}`,
        title: title(juz),
        crumbs: [home, sec.quran],
        links: segs.map(([s]) => [`سورة ${ch(s).name_arabic}`, `/surah/${s}`]),
        description: t("juz.metaDescription", {
          juz,
          from: `سورة ${ch(s0).name_arabic} ${num(Number(r0.split("-")[0]))}`,
          to: `سورة ${ch(s1).name_arabic} ${num(Number(r1.split("-").at(-1)))}`,
        }),
      };
    }),
  ];
  // Section pages (and the rest) sit under Home; every page links to the main sections.
  const main = [sec.quran, sec.prayer, sec.adhkar, sec.duas, sec.sunan, sec.hadith, [t("nav.listen"), "/listen"]];
  return pages.map((p) => ({
    heading: p.title.split(" · ")[0],
    crumbs: p.path === "/" ? [] : [home],
    links: [],
    ...p,
    main,
  }));
}

const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * What crawlers without JavaScript read inside #root: the page's heading, description, its text (a surah, the adhkar)
 * and links. Hidden as soon as JavaScript runs (html.js, set in index.html), and the app then replaces it with the same
 * content, so visitors never see it.
 */
function bodyFor(page) {
  const a = ([label, href]) => `<a href="${href}">${esc(label)}</a>`;
  return [
    `<div class="seo-static" lang="ar" dir="rtl">`,
    `<h1>${esc(page.heading)}</h1>`,
    `<p>${esc(page.description)}</p>`,
    ...(page.text ?? []).map((line) => `<p>${esc(line)}</p>`),
    page.facts ? `<h2>${esc(page.facts[0])}</h2><dl>${page.facts[1].map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>` : "",
    page.table
      ? `<h2>${esc(page.table.heading)}</h2><p>${esc(page.table.intro)}</p><table><thead><tr>${page.table.head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${page.table.rows
          .map(([first, ...cells]) => `<tr><th>${esc(first)}</th>${cells.map((x) => `<td>${esc(x)}</td>`).join("")}</tr>`)
          .join("")}</tbody></table>`
      : "",
    page.note ? `<p>${esc(page.note)}</p>` : "",
    ...(page.faq ?? []).map(([q, a2]) => `<h2>${esc(q)}</h2><p>${esc(a2)}</p>`),
    page.links.length ? `<p>${page.links.map(a).join(" · ")}</p>` : "",
    `<nav>${page.main.map(a).join(" · ")}</nav>`,
    `</div>`,
  ].join("");
}

const ldScript = (ld) => `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", ...ld }).replace(/</g, "\\u003c")}</script>`;

/** Structured data: BreadcrumbList (Home › section › this page), and FAQPage where the page shows questions. */
function structuredFor(page, siteUrl) {
  const out = [];
  if (page.path !== "/") {
    const trail = [...page.crumbs, [page.crumbName ?? page.heading, page.path]];
    out.push(ldScript({ "@type": "BreadcrumbList", itemListElement: trail.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${siteUrl}${path}` })) }));
  }
  if (page.faq) out.push(ldScript({ "@type": "FAQPage", mainEntity: page.faq.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })) }));
  return out.join("");
}

/** index.html with one page's title, description, canonical, social tags, crawler body and breadcrumbs swapped in. */
export function headFor(html, page, siteUrl) {
  const url = `${siteUrl}${page.path === "/" ? "/" : page.path}`;
  const out = html
    .replace(/<div id="root"><\/div>/, `<div id="root">${bodyFor(page)}</div>`)
    .replace("</head>", `${structuredFor(page, siteUrl)}</head>`)
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(page.title)}</title>`)
    .replace(/(<meta name="description" data-static content=")[^"]*(")/, `$1${esc(page.description)}$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${esc(page.title)}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${esc(page.description)}$2`)
    .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`)
    .replace(/(<meta name="twitter:title" content=")[^"]*(")/, `$1${esc(page.title)}$2`)
    .replace(/(<meta name="twitter:description" content=")[^"]*(")/, `$1${esc(page.description)}$2`)
    .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`);
  for (const needle of [page.title, url]) if (!out.includes(esc(needle))) throw new Error(`head swap failed for ${page.path}`);
  return out;
}

/**
 * The app shell for routes without a page of their own (an ayah, a reciter, the library…; see vercel.json): no canonical
 * and no og:url, or crawlers would take every one of them for the home page. The app sets both (useBrandHousekeeping).
 * With `notFound`, the 404 page: the same app, answered with a real 404 status and never indexed.
 */
export function shellFor(html, { notFound = false } = {}) {
  const out = html.replace(/\s*<link rel="canonical"[^>]*>/, "").replace(/\s*<meta property="og:url"[^>]*>/, "");
  if (/rel="canonical"|og:url/.test(out)) throw new Error("app shell still names a page");
  return notFound ? out.replace("</head>", `<meta name="robots" content="noindex" /></head>`) : out;
}

/** llms.txt: a short plain-text map of the site for AI assistants that look for one. */
export function llmsTxt(pages, siteUrl, brand) {
  const at = (path) => {
    const p = pages.find((x) => x.path === path);
    return `- [${p.heading}](${siteUrl}${path}): ${p.description}`;
  };
  return `# ${brand.nameAr} (${brand.nameLatin})

> ${brand.taglineEn} ${pages[0].description}

## الأقسام

${["/quran", "/hadith", "/prayer-times", "/prayer-times/qibla", "/adhkar", "/listen", "/about"].map(at).join("\n")}

## كتب الحديث

${pages.filter((p) => /^\/hadith\/[a-z]+$/.test(p.path)).map((p) => at(p.path)).join("\n")}

## الروابط

- سورة كاملة: ${siteUrl}/surah/{1-114}، مثل ${siteUrl}/surah/2
- آية داخل سورتها: ${siteUrl}/surah/{سورة}/{آية}، مثل ${siteUrl}/surah/2/255
- جزء: ${siteUrl}/juz/{1-30}
- مواقيت الصلاة في مدينة: ${siteUrl}/prayer-times/{المدينة}، مثل ${siteUrl}/prayer-times/casablanca
- كل الصفحات: ${siteUrl}/sitemap.xml
`;
}

/** dist-relative file for a page: "/surah/2" → "surah/2.html" (served at /surah/2 with Vercel's cleanUrls). */
export const fileFor = (path) => `${path.slice(1)}.html`;
