import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import * as Tooltip from "@radix-ui/react-tooltip";
import { del, get, set } from "idb-keyval";
import "@/styles/index.css";
import { initI18n } from "@/lib/i18n";
import App from "@/app/App";
import { queryClient } from "@/lib/queryClient";
import { registerSW } from "virtual:pwa-register";

if (import.meta.env.PROD) registerSW({ immediate: true });
// Routes render their own <meta name="description">; drop the static fallback used by non-JS crawlers.
document.querySelector('meta[name="description"][data-static]')?.remove();

// Query cache lives in IndexedDB so repeat visits are instant and work offline.
const persister = createAsyncStoragePersister({
  storage: { getItem: get, setItem: set, removeItem: del },
  key: "tilawa-query-cache",
  throttleTime: 2000,
});

void initI18n().then(() =>
  createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister,
        maxAge: 1000 * 60 * 60 * 24 * 30,
        buster: "v3",
        // Search results and geocoding are cheap to refetch; keep the persisted cache for Quran data.
        dehydrateOptions: {
          shouldDehydrateQuery: (q) => q.state.status === "success" && !["quran-search", "geocode", "chapter-verses-first"].includes(q.queryKey[0] as string),
        },
      }}
    >
      <Tooltip.Provider delayDuration={400}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </Tooltip.Provider>
    </PersistQueryClientProvider>
  </StrictMode>,
),
);
