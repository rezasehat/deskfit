self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", () => {
  // A lightweight placeholder service worker so the app is installable.
  // Offline caching can be extended later without changing the app shell.
});
