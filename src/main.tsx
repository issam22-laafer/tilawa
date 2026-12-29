import "@/lib/migrate-first";
import "@/lib/backstack"; // before the router
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import * as Tooltip from "@radix-ui/react-tooltip";
import { guardStorage, migrateIndexedDb, receiveTransfer } from "@/lib/storage";
import { savedAnswers } from "@/lib/persist";
import "@/styles/index.css";
import { initI18n } from "@/lib/i18n";
import App from "@/app/App";
import { PageError } from "@/components/ui/PageError";
import { followLanguage } from "@/features/prayer/placeNames";
import { watchScrollFades } from "@/lib/scrollFade";
import { markRestored, queryClient } from "@/lib/queryClient";
import { listenForInstall } from "@/features/pwa/pwa";

guardStorage();
watchScrollFades();
followLanguage();

listenForInstall();
// Routes render their own <meta name="description">; drop the static fallback used by non-JS crawlers.
document.querySelector('meta[name="description"][data-static]')?.remove();

// Bundled Quran data is already precached by the service worker; don't duplicate it in IndexedDB.
const LOCAL_OR_CHEAP = new Set(["chapters", "juzs", "chapter-verses", "verse", "page-start", "quran-search", "geocode", "timings-day", "calendar-local"]);

// Bundled hadith files (precached): books, kitab lists, daily pool, 40-hadith books.
const LOCAL_HADITH = new Set(["books", "sections", "daily", "forty"]);

/** Made of the site's own files, which an update may correct. The last ones are of older versions, and no longer read. */
const OWN_FILES = new Set(["calendar-day", "clean-text", "warsh", "quarters", "hadith-search-index", "tajweed-colours", "timings-local", "mp3quran-reciters"]);

const wanted = (key: readonly unknown[]) => !LOCAL_OR_CHEAP.has(key[0] as string) && !OWN_FILES.has(key[0] as string) && !(key[0] === "hadith" && LOCAL_HADITH.has(key[1] as string));

// Query cache lives in IndexedDB so repeat visits are instant and work offline.
const persister = savedAnswers(wanted);

const render = () =>
  createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PersistQueryClientProvider
      client={queryClient}
      onSuccess={markRestored}
      onError={markRestored}
      persistOptions={{
        persister,
        maxAge: 1000 * 60 * 60 * 24 * 30,
        buster: "v4",
        // Search results and geocoding are cheap to refetch; keep the persisted cache for Quran data.
        dehydrateOptions: {
          shouldDehydrateQuery: (q) =>
            q.state.status === "success" && wanted(q.queryKey),
        },
      }}
    >
      <Tooltip.Provider delayDuration={400}>
        <BrowserRouter>
          <PageError at="">
            <App />
          </PageError>
        </BrowserRouter>
      </Tooltip.Provider>
    </PersistQueryClientProvider>
  </StrictMode>,
);

// A hand-off from the old site (#transfer=…) is merged before the first render, then the page reloads
// so every store starts from the merged data.
void receiveTransfer().then((reload) => {
  if (reload) return location.reload();
  void migrateIndexedDb();
  void initI18n().then(render);
});
