import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
import { fileURLToPath, URL } from "node:url";
import { BRAND } from "./src/config/brand.ts";
import { readTokens } from "./scripts/tokens.mjs";
import ar from "./src/lib/i18n/ar.json";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileFor, headFor, llmsTxt, seoPages, shellFor } from "./scripts/seo-pages.mjs";

/** They collect data for SEO tools and send no reader, yet open every hadith and ayah (Ahrefs: a million requests in a day). Search engines stay welcome. */
const SEO_CRAWLERS = ["AhrefsBot", "AhrefsSiteAudit", "SemrushBot", "SiteAuditBot", "MJ12bot", "DotBot", "BLEXBot", "DataForSeoBot"];

const DESCRIPTION_AR = ar.site.description;
const FULL_NAME_AR = `${BRAND.nameAr} · القرآن والحديث ومواقيت الصلاة`;

// Status bar / manifest colours come from the tokens file, so the CSS stays the only source.
const tokens = readTokens();

/** Replaces __APP_NAME_AR__ / __APP_FULL_NAME_AR__ / __TAGLINE_AR__ / __SITE_URL__ / __SITE_HOST__ / __THEME_LIGHT__ / __THEME_DARK__ / __THEME_SEPIA__ (each theme's --bg, the paper the app bar sits on) in index.html and emits sitemap + robots. */
function brand(siteUrl, googleVerification) {
  // One list of public pages feeds the sitemap and the per-page heads (scripts/seo-pages.mjs).
  const pages = seoPages(BRAND.nameAr);
  return {
    name: "brand",
    transformIndexHtml: (html) =>
      html
        .replaceAll("__APP_FULL_NAME_AR__", FULL_NAME_AR)
        .replaceAll("__APP_NAME_AR__", BRAND.nameAr)
        .replaceAll("__APP_NAME_LATIN__", BRAND.nameLatin)
        .replaceAll("__TAGLINE_AR__", BRAND.taglineAr)
        .replaceAll("__SITE_HOST__", new URL(siteUrl).host)
        .replaceAll("__SITE_URL__", siteUrl)
        .replaceAll("__THEME_LIGHT__", tokens.light.bg)
        .replaceAll("__THEME_DARK__", tokens.dark.bg)
        .replaceAll("__THEME_SEPIA__", tokens.sepia.bg)
        // Search Console's "HTML tag" ownership check (VITE_GOOGLE_VERIFICATION, docs/SEO.md).
        .replace("</head>", googleVerification ? `<meta name="google-site-verification" content="${googleVerification}" /></head>` : "</head>"),
    generateBundle() {
      // Addresses only: Google ignores changefreq and priority, and distrusts a lastmod that says "today" on every build.
      const urls = pages.map((p) => `  <url><loc>${siteUrl}${p.path}</loc></url>`);
      this.emitFile({ type: "asset", fileName: "sitemap.xml", source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n` });
      this.emitFile({ type: "asset", fileName: "robots.txt", source: `${SEO_CRAWLERS.map((b) => `User-agent: ${b}`).join("\n")}\nDisallow: /\n\nUser-agent: *\nAllow: /\nDisallow: /search?\n\nSitemap: ${siteUrl}/sitemap.xml\n` });
      this.emitFile({ type: "asset", fileName: "llms.txt", source: llmsTxt(pages, siteUrl, BRAND) });
    },
    // After the build: one HTML file per public page, the built index.html with that page's title, description,
    // canonical and social tags, so crawlers and link previews that don't run JavaScript see the right page.
    writeBundle(options) {
      const dir = options.dir;
      const html = readFileSync(join(dir, "index.html"), "utf8");
      writeFileSync(join(dir, "app.html"), shellFor(html));
      writeFileSync(join(dir, "404.html"), shellFor(html, { notFound: true }));
      for (const page of pages) {
        // Home is index.html itself (also what the service worker opens every route with; its crawler text stays hidden there).
        const file = join(dir, page.path === "/" ? "index.html" : fileFor(page.path));
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, headFor(html, page, siteUrl));
      }
    },
  };
}

/** The per-page HTML files are for crawlers; the service worker serves the app itself, so they stay out of the precache. */
const SEO_PAGE_FILES = ["app.html", "404.html", "quran.html", "prayer-times.html", "prayer-times/**", "adhkar.html", "adhkar/**", "duas.html", "duas/**", "sunan.html", "sunan/**", "tasbih.html", "habits.html", "listen.html", "mushaf.html", "hadith.html", "hadith/**", "about.html", "surah/**", "juz/**"];

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const siteUrl = (env.VITE_SITE_URL || BRAND.siteUrl).replace(/\/$/, "");
  return {
    // Shown in the footer, More, About and Settings: the build date (no separate release numbering).
    define: { __APP_VERSION__: JSON.stringify(new Date().toISOString().slice(0, 10).replaceAll("-", ".")) },
    plugins: [
      react(),
      tailwindcss(),
      brand(siteUrl, env.VITE_GOOGLE_VERIFICATION),
      VitePWA({
        strategies: "injectManifest",
        srcDir: "src",
        filename: "sw.ts",
        // Never reload under a reader: the new version waits until the user taps "update".
        registerType: "prompt",
        injectRegister: false,
        injectManifest: {
          globPatterns: [
            "**/*.{js,css,html,woff2,png,svg,ico,webmanifest}",
            "data/chapters.json",
            "data/juz.json",
            "data/quarters.json",
            "data/quran/*.json",
            "data/quran-hafs/*.json",
            "data/mushaf-lines*.json",
            "data/search/*.json",
            "data/hadith/books.json",
            "data/hadith/daily-pool.json",
            "data/hadith/40/nawawi.json",
            "data/hadith/40/qudsi.json",
            "data/hadith/40/dehlawi.json",
            "data/hadith/*/sections.json",
            "audio/adhan-1.mp3",
          ],
          // Only the Arabic + Latin font subsets; screenshots and large optional files load on demand.
          globIgnores: ["**/*cyrillic*", "**/*greek*", "**/*vietnamese*", "screenshots/**", "legacy/**", "moved.html", "brand/**", "assets/recite-*", ...SEO_PAGE_FILES],
          maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        },
        manifest: {
          // A new origin is a new app for the browser: id and start_url are set once here and never change.
          id: "/",
          name: FULL_NAME_AR,
          short_name: BRAND.shortAr,
          description: DESCRIPTION_AR,
          lang: "ar",
          dir: "rtl",
          start_url: "/?source=pwa",
          scope: "/",
          display: "standalone",
          background_color: tokens.light.bg,
          theme_color: tokens.light.bg,
          categories: ["books", "education", "lifestyle"],
          icons: [
            { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
            { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
            { src: "/icons/icon-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
            { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
          ],
          screenshots: [
            { src: "/screenshots/mobile.png", sizes: "780x1688", type: "image/png", form_factor: "narrow", label: BRAND.nameAr },
            { src: "/screenshots/desktop.png", sizes: "1440x900", type: "image/png", form_factor: "wide", label: BRAND.nameAr },
          ],
          // Same labels as the nav config (src/components/layout/nav.ts): full name + tab-bar short name.
          shortcuts: [
            { name: ar.nav.quranFull, short_name: ar.nav.quran, url: "/quran", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
            { name: ar.nav.prayer, short_name: ar.nav.prayerShort, url: "/prayer-times", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
            { name: ar.nav.adhkar, url: "/adhkar", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
            { name: ar.home.continue, short_name: ar.home.continue, url: "/continue", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
            { name: ar.tasbih.title, url: "/tasbih", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
            { name: ar.prayer.qibla, url: "/prayer-times/qibla", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
            { name: ar.log.title, url: "/prayer-times/log", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
          ],
          // "Share to رحيقنا" from any app: the shared words (an ayah, "2:255", a surah name, a hadith phrase) open in Search.
          share_target: { action: "/search", method: "GET", params: { title: "title", text: "q", url: "url" } },
        },
      }),
    ],
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
        // Tilawa runs on the CPU here: the runtime without the WebGPU part is half the size.
        "onnxruntime-web/all": "onnxruntime-web/wasm",
      },
    },
    worker: { format: "es" },
    build: {
      rollupOptions: {
        // moved.html: the old host's hand-off page (vercel.json), built so the brand placeholders are filled.
        input: { main: fileURLToPath(new URL("./index.html", import.meta.url)), moved: fileURLToPath(new URL("./moved.html", import.meta.url)) },
        output: {
          manualChunks: {
            react: ["react", "react-dom", "react-dom/client", "react-router-dom"],
            // Tasmee' by voice, loaded when it is used (src/features/recite/engine.ts).
            recite: ["./src/features/recite/engine.ts", "@tilawa/core/web", "onnxruntime-web/wasm"],
            query: ["@tanstack/react-query", "@tanstack/react-query-persist-client", "@tanstack/query-async-storage-persister", "idb-keyval"],
          },
        },
      },
    },
  };
});
