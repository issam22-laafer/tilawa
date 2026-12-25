/**
 * Tilawa (tilawa.dev, MIT): follows a recitation word by word, on the device. This file and what it imports load only
 * when tasmee' by voice is used. The models come from tilawa.dev once, checked against their SHA-256, and stay in the
 * browser; the code that runs them (ONNX Runtime) is served by the site itself. No audio and no usage counts are sent.
 * It imports nothing of the app, so its file (assets/recite-*.js) keeps its name from one release to the next.
 */
import wasm from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url";
import { cacheStorage, createTilawa, type Tilawa } from "@tilawa/core/web";

export type { Tilawa };
export const loadTilawa = (cacheName: string, onProgress: (fraction: number) => void, signal: AbortSignal): Promise<Tilawa> =>
  createTilawa({
    storage: cacheStorage(cacheName),
    telemetry: false,
    // ONNX Runtime also takes { wasm }, for the one file it doesn't already carry in its script.
    wasmPaths: { wasm } as unknown as string,
    signal,
    onProgress: (p) => p.stage === "model" && !p.fromCache && onProgress(p.fraction),
  });

/**
 * Keeps this file and ONNX Runtime for offline use, where the service worker finds them, and drops those of an older
 * release. Read whole first: Chromium can fail to store a 14 MB answer straight from the network.
 */
export async function keepCode(cacheName: string) {
  if (!import.meta.env.PROD) return;
  const cache = await caches.open(cacheName);
  const files = [import.meta.url, new URL(wasm, location.href).href];
  for (const f of files) {
    if (await cache.match(f)) continue;
    const r = await fetch(f);
    if (r.ok) await cache.put(f, new Response(await r.arrayBuffer(), { headers: { "content-type": r.headers.get("content-type") ?? "" } }));
  }
  for (const r of await cache.keys()) if (!files.includes(r.url)) await cache.delete(r);
}
