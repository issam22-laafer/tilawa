import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import type { PersistedClient, Persister } from "@tanstack/react-query-persist-client";
import { del, get, set } from "idb-keyval";
import { idbStore } from "./storage";

type Saved = PersistedClient["clientState"]["queries"][number];

/** Opened hadith sections are large (up to 1 MB each); the service worker keeps many more of their files (src/sw.ts). */
const HADITH_SECTIONS = 40;

/** The newest sections, and everything else. */
function trim(queries: Saved[]) {
  const sections = queries.filter((q) => q.queryKey[0] === "hadith" && q.queryKey[1] === "section");
  if (sections.length <= HADITH_SECTIONS) return queries;
  const old = new Set(sections.sort((a, b) => b.state.dataUpdatedAt - a.state.dataUpdatedAt).slice(HADITH_SECTIONS));
  return queries.filter((q) => !old.has(q));
}

/**
 * Keeps the answers of the internet on the device. `wanted` says which: it is asked when they are written and also when
 * they are read back, since an older version may have saved what is made of the app's own files, and those change.
 */
export function savedAnswers(wanted: (key: readonly unknown[]) => boolean): Persister {
  const base = createAsyncStoragePersister({
    storage: { getItem: (k) => get(k, idbStore), setItem: (k, v) => set(k, v, idbStore), removeItem: (k) => del(k, idbStore) },
    key: "rahiquna-query-cache",
    throttleTime: 2000,
    deserialize: (s) => {
      const c = JSON.parse(s) as PersistedClient;
      return { ...c, clientState: { ...c.clientState, queries: c.clientState.queries.filter((q) => wanted(q.queryKey)) } };
    },
  });
  // Every event of the cache asks for a save: the whole of it (megabytes) is written only when an answer is new.
  let last = "";
  return {
    ...base,
    persistClient: (c) => {
      const queries = trim(c.clientState.queries);
      const now = queries.map((q) => `${q.queryHash}@${q.state.dataUpdatedAt}`).join();
      if (now === last) return;
      last = now;
      return base.persistClient({ ...c, clientState: { ...c.clientState, queries } });
    },
  };
}
