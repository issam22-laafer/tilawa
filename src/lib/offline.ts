import { create } from "zustand";
import { persist } from "zustand/middleware";

/** Same cache name the service worker serves audio from (CacheFirst, with range support). */
export const AUDIO_CACHE = "tilawa-audio";

export interface DownloadEntry {
  url: string;
  title: string;
  size: number;
  at: number;
}

interface DownloadsState {
  items: Record<string, DownloadEntry>;
  progress: Record<string, number>; // url → 0..1 while downloading
  set: (p: Partial<Pick<DownloadsState, "items" | "progress">>) => void;
}

export const useDownloads = create<DownloadsState>()(
  persist((set) => ({ items: {}, progress: {}, set: (p) => set(p) }), {
    name: "tilawa-downloads",
    version: 1,
    partialize: (s) => ({ items: s.items }),
  }),
);

export async function remoteSize(url: string): Promise<number | null> {
  try {
    const res = await fetch(url, { method: "HEAD" });
    const len = Number(res.headers.get("content-length"));
    return len > 0 ? len : null;
  } catch {
    return null;
  }
}

/** Stream the file into Cache Storage, reporting progress. */
export async function downloadAudio(url: string, title: string) {
  const st = useDownloads.getState();
  st.set({ progress: { ...st.progress, [url]: 0 } });
  try {
    const res = await fetch(url, { mode: "cors" });
    if (!res.ok || !res.body) throw new Error(String(res.status));
    const total = Number(res.headers.get("content-length")) || 0;
    const reader = res.body.getReader();
    const chunks: BlobPart[] = [];
    let received = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.length;
      if (total) useDownloads.getState().set({ progress: { ...useDownloads.getState().progress, [url]: received / total } });
    }
    const blob = new Blob(chunks, { type: res.headers.get("content-type") ?? "audio/mpeg" });
    const cache = await caches.open(AUDIO_CACHE);
    await cache.put(
      url,
      new Response(blob, { headers: { "content-type": blob.type, "content-length": String(blob.size) } }),
    );
    const s = useDownloads.getState();
    const progress = { ...s.progress };
    delete progress[url];
    s.set({ items: { ...s.items, [url]: { url, title, size: blob.size, at: Date.now() } }, progress });
    return true;
  } catch {
    const s = useDownloads.getState();
    const progress = { ...s.progress };
    delete progress[url];
    s.set({ progress });
    return false;
  }
}

export async function removeDownload(url: string) {
  const cache = await caches.open(AUDIO_CACHE);
  await cache.delete(url);
  const s = useDownloads.getState();
  const items = { ...s.items };
  delete items[url];
  s.set({ items });
}

export function formatBytes(bytes: number, n: (v: number) => string) {
  if (bytes < 1024 * 1024) return `${n(Math.round(bytes / 1024))} KB`;
  return `${n(Math.round((bytes / 1024 / 1024) * 10) / 10)} MB`;
}
