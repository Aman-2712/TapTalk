const CACHE_NAME = "taptalk-shell-v44";
const APP_SHELL = [
  "/",
  "/dashboard",
  "/board",
  "/eye-gaze",
  "/eye-gaze/calibrate",
  "/eye-gaze/live",
  "/alerts",
  "/calibration",
  "/studio",
  "/simulations",
  "/accessibility",
  "/analytics",
  "/pricing",
  "/login",
  "/register",
  "/manifest.json",
  "/icon-192.png",
  "/logo-emblem-dark.png",
  "/logo-emblem-light.png",
  "/handshake-bridge.png",
  "/voice-speaker.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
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

  const isHtmlOrScript =
    event.request.mode === "navigate" ||
    url.pathname.startsWith("/_next/static/") ||
    url.searchParams.has("_rsc");

  if (isHtmlOrScript) {
    // Network-first so code updates take effect immediately, falling back to cache offline.
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
