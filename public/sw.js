const CACHE_NAME = "taptalk-shell-v27";
const APP_SHELL = [
  "/",
  "/dashboard",
  "/board",
  "/studio",
  "/accessibility",
  "/analytics",
  "/pricing",
  "/login",
  "/register",
  "/eye-gaze",
  "/eye-gaze/calibrate",
  "/eye-gaze/live",
  "/manifest.json",
  "/icon-192.png",
  "/logo-emblem-dark.png",
  "/logo-emblem-light.png",
  "/handshake-bridge.png",
  "/voice-speaker.png",
  "/mediapipe/face_landmarker.task",
  "/mediapipe/wasm/vision_wasm_internal.js",
  "/mediapipe/wasm/vision_wasm_internal.wasm",
  "/mediapipe/ASSET_LICENSES.txt",
];

async function cacheSuccessfulResponse(cache, request, response) {
  if (!response || response.status !== 200 || !response.ok || response.type === "opaque") return false;
  const url = new URL(request.url || request, self.location.origin);
  if (url.pathname.startsWith("/mediapipe/")) {
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("text/html")) return false;
    const size = (await response.clone().arrayBuffer()).byteLength;
    if (size === 0) return false;
    if (url.pathname.endsWith(".task")) {
      if (size < 1000000) return false;
      const bytes = await response.clone().arrayBuffer();
      const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
      const hash = Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join("");
      if (hash !== "64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff") return false;
    }
    if (url.pathname.endsWith(".wasm") && size < 1000000) return false;
    if (url.pathname.endsWith(".js") && size < 100000) return false;
  }
  await cache.put(request, response);
  return true;
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      for (const path of APP_SHELL) {
        const response = await fetch(path, { cache: "reload" });
        if (!(await cacheSuccessfulResponse(cache, path, response))) {
          throw new Error(`App shell asset could not be cached: ${path}`);
        }
      }
    })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cached = await caches.match(event.request);
    if (cached) return cached;
    try {
      const response = await fetch(event.request);
      const cache = await caches.open(CACHE_NAME);
      await cacheSuccessfulResponse(cache, event.request, response.clone());
      return response;
    } catch (error) {
      const fallback = await caches.match(event.request);
      if (fallback) return fallback;
      throw error;
    }
  })());
});
