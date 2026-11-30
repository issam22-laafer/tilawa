import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
import { fileURLToPath, URL } from "node:url";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      strategies: "injectManifest",
      srcDir: "src",
      filename: "sw.ts",
      registerType: "autoUpdate",
      injectRegister: false,
      injectManifest: {
        globPatterns: ["**/*.{js,css,html,woff2,png,svg,ico,webmanifest}", "audio/*.mp3"],
        // Only the Arabic + Latin font subsets the UI actually uses.
        globIgnores: ["**/*cyrillic*", "**/*greek*", "**/*vietnamese*"],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
      },
      manifest: {
        name: "تلاوة",
        short_name: "تلاوة",
        description: "قراءة القرآن الكريم والاستماع إليه، ومواقيت الصلاة، والأذكار، بلا تسجيل ولا إعلانات.",
        lang: "ar",
        dir: "rtl",
        start_url: "/",
        scope: "/",
        display: "standalone",
        background_color: "#F6F2EA",
        theme_color: "#F6F2EA",
        categories: ["books", "education", "lifestyle"],
        icons: [
          { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
        shortcuts: [
          { name: "القرآن", url: "/quran" },
          { name: "مواقيت الصلاة", url: "/prayer-times" },
          { name: "الأذكار", url: "/adhkar" },
        ],
      },
    }),
  ],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          react: ["react", "react-dom", "react-router-dom"],
          query: ["@tanstack/react-query", "@tanstack/react-query-persist-client", "@tanstack/query-async-storage-persister", "idb-keyval"],
        },
      },
    },
  },
});
