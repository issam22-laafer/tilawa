import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import * as Tooltip from "@radix-ui/react-tooltip";
import { del, get, set } from "idb-keyval";
import "@/styles/index.css";
import "@/lib/i18n";
import App from "@/app/App";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 2, refetchOnWindowFocus: false, gcTime: 1000 * 60 * 60 * 24 * 30, networkMode: "offlineFirst" },
  },
});

// Query cache lives in IndexedDB so repeat visits are instant and work offline.
const persister = createAsyncStoragePersister({
  storage: { getItem: get, setItem: set, removeItem: del },
  key: "tilawa-query-cache",
  throttleTime: 2000,
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{ persister, maxAge: 1000 * 60 * 60 * 24 * 30, buster: "v1" }}
    >
      <Tooltip.Provider delayDuration={400}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </Tooltip.Provider>
    </PersistQueryClientProvider>
  </StrictMode>,
);
