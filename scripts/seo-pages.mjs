// Every public page with its own title and description, built from the site's data and Arabic strings.
// One list feeds the sitemap and the per-page HTML heads written at build time (see vite.config.js), so crawlers and
// link previews (which don't run JavaScript) get the right title, description and canonical URL for each page.
import { readFileSync } from "node:fs";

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

/** Arabic-Indic digits, as the Arabic interface shows them. */
const num = (n) => new Intl.NumberFormat("ar-u-nu-arab", { useGrouping: false }).format(n);

export function seoPages(brandName) {
  const ar = json("src/lib/i18n/ar.json");
  const t = (k, v) => tr(ar, k, v);
  const title = (s) => `${s} · ${brandName}`;
  const chapters = json("public/data/chapters.json");
  const juzs = json("public/data/juz.json");
  const books = json("public/data/hadith/books.json");
  const ch = (id) => chapters.find((c) => c.id === Number(id));
  const adhkarBundled = json("src/data/adhkar/morning-evening.json");
  const quran = (id) => json(`public/data/quran/${String(id).padStart(3, "0")}.json`).verses;
  const home = [brandName, "/"];
  const sec = {
    quran: [t("nav.quranFull"), "/quran"],
    prayer: [t("nav.prayer"), "/prayer-times"],
    adhkar: [t("nav.adhkar"), "/adhkar"],
    hadith: [t("nav.hadithFull"), "/hadith"],
  };

  const pages = [
    { path: "/", title: `${brandName} · ${t("site.titleTail")}`, description: t("site.description"), priority: "1.0" },
    { path: "/quran", title: title(t("nav.quranFull")), description: t("quran.metaDescription") },
    { path: "/prayer-times", title: title(t("nav.prayer")), description: t("prayer.metaDescription") },
    { path: "/prayer-times/calendar", crumbs: [home, sec.prayer], title: title(t("prayer.monthly")), description: t("prayer.monthlyMetaDescription") },
    { path: "/prayer-times/qibla", crumbs: [home, sec.prayer], title: title(t("prayer.qibla")), description: t("qibla.metaDescription") },
    { path: "/prayer-times/log", crumbs: [home, sec.prayer], title: title(t("log.title")), description: t("log.metaDescription") },
    { path: "/adhkar", title: title(t("nav.adhkar")), description: t("adhkar.metaDescription") },
    ...[
      ["morning", "adhkar.morning"],
      ["evening", "adhkar.evening"],
      ["after-prayer", "adhkar.afterPrayer"],
      ["sleep", "adhkar.sleep"],
      ["waking", "adhkar.waking"],
    ].map(([slug, key]) => ({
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
    { path: "/tasbih", crumbs: [home, sec.adhkar], title: title(t("tasbih.title")), description: t("tasbih.metaDescription") },
    { path: "/listen", title: title(t("nav.listen")), description: t("listen.metaDescription") },
    { path: "/hadith", title: title(t("nav.hadithFull")), description: t("hadith.metaDescription") },
    ...books.map((b) => ({
      path: `/hadith/${b.key}`,
      title: title(b.ar),
      crumbs: [home, sec.hadith],
      description: t("hadith.bookMetaDescription", { name: b.ar, author: b.authorAr, n: num(b.hadithCount) }),
    })),
    { path: "/about", title: title(t("footer.about")), description: t("about.metaDescription"), changefreq: "monthly", priority: "0.5" },
    ...chapters.map((c) => ({
      path: `/surah/${c.id}`,
      title: title(`سورة ${c.name_arabic} · ${t("reader.titleTail")}`),
      heading: `سورة ${c.name_arabic}`,
      crumbs: [home, sec.quran],
      // The surah's full Uthmani text, as the reader shows it.
      text: quran(c.id).map((v) => `${v.u} ﴿${num(v.n)}﴾`),
      links: [c.id > 1 && [`سورة ${ch(c.id - 1).name_arabic}`, `/surah/${c.id - 1}`], c.id < 114 && [`سورة ${ch(c.id + 1).name_arabic}`, `/surah/${c.id + 1}`]].filter(Boolean),
      description: t("reader.metaDescription", { name: c.name_arabic, count: c.verses_count, n: num(c.verses_count) }),
      changefreq: "monthly",
      priority: "0.7",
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
        changefreq: "monthly",
        priority: "0.6",
      };
    }),
  ];
  // Section pages (and the rest) sit under Home; every page links to the main sections.
  const main = [sec.quran, sec.prayer, sec.adhkar, sec.hadith, [t("nav.listen"), "/listen"]];
  return pages.map((p) => ({
    changefreq: "weekly",
    priority: "0.8",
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
    page.links.length ? `<p>${page.links.map(a).join(" · ")}</p>` : "",
    `<nav>${page.main.map(a).join(" · ")}</nav>`,
    `</div>`,
  ].join("");
}

/** BreadcrumbList structured data: Home › section › this page. */
function crumbsFor(page, siteUrl) {
  if (page.path === "/") return "";
  const trail = [...page.crumbs, [page.heading, page.path]];
  const ld = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${siteUrl}${path}` })),
  };
  return `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`;
}

/** index.html with one page's title, description, canonical, social tags, crawler body and breadcrumbs swapped in. */
export function headFor(html, page, siteUrl) {
  const url = `${siteUrl}${page.path === "/" ? "/" : page.path}`;
  const out = html
    .replace(/<div id="root"><\/div>/, `<div id="root">${bodyFor(page)}</div>`)
    .replace("</head>", `${crumbsFor(page, siteUrl)}</head>`)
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

/** dist-relative file for a page: "/surah/2" → "surah/2.html" (served at /surah/2 with Vercel's cleanUrls). */
export const fileFor = (path) => `${path.slice(1)}.html`;
