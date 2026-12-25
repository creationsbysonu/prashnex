/* Prashnex PWA service worker: public pages only, never caches signed-in or API responses. */
const CACHE = "prashnex-shell-v2";
const PUBLIC_PREFIXES = [
  "/en",
  "/ne",
  "/en/exams",
  "/ne/exams",
  "/en/support",
  "/ne/support",
  "/en/help",
  "/ne/help",
  "/en/pricing",
  "/ne/pricing",
  "/en/features",
  "/ne/features",
  "/en/about",
  "/ne/about",
  "/en/contact",
  "/ne/contact",
  "/en/security",
  "/ne/security",
  "/en/legal",
  "/ne/legal",
];
const PRIVATE_SEGMENTS = [
  "/dashboard",
  "/saved",
  "/progress",
  "/practice",
  "/settings",
  "/onboarding",
  "/account",
  "/auth/",
  "/vocab",
];

function isCacheablePublicPath(pathname) {
  if (PRIVATE_SEGMENTS.some((segment) => pathname.includes(segment))) return false;
  return PUBLIC_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;
  if (!isCacheablePublicPath(url.pathname)) {
    // Signed-in pages and app state must always come fresh from the network.
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          return (
            (await caches.match("/en")) ||
            new Response("You are offline. Please reconnect and try again.", {
              status: 503,
              headers: { "content-type": "text/plain; charset=utf-8" },
            })
          );
        }),
    );
  }
});
