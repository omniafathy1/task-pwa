const CACHE_NAME = "todo-pwa-v1";
const urlsToCache = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./db.js",
  "./manifest.json",
  "./sw.js"
];

// Install event - cache files
self.addEventListener("install", async (event) => {
  console.log("Service Worker installing...");
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      console.log("Caching app files");
      await cache.addAll(urlsToCache);
    })()
  );
  self.skipWaiting();
});

// Activate event - clean up old caches
self.addEventListener("activate", async (event) => {
  console.log("Service Worker activating...");
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys();
      const deletePromises = cacheNames.map(async (cacheName) => {
        if (cacheName !== CACHE_NAME) {
          console.log("Deleting old cache:", cacheName);
          return caches.delete(cacheName);
        }
      });
      await Promise.all(deletePromises);
    })()
  );
  self.clients.claim();
});

// Fetch event - cache first, then network
self.addEventListener("fetch", async (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip cross-origin requests
  if (url.origin !== location.origin) {
    return;
  }

  // Use cache-first strategy for GET requests
  if (request.method === "GET") {
    event.respondWith(
      (async () => {
        try {
          const response = await caches.match(request);
          if (response) {
            return response;
          }
          
          const fetchResponse = await fetch(request);
          if (!fetchResponse || fetchResponse.status !== 200 || fetchResponse.type === "error") {
            return fetchResponse;
          }
          
          const responseToCache = fetchResponse.clone();
          const cache = await caches.open(CACHE_NAME);
          cache.put(request, responseToCache);
          return fetchResponse;
        } catch (err) {
          // Return offline fallback
          try {
            const response = await caches.match("./index.html");
            return response || new Response("Offline - Using cached data", {
              status: 503,
              statusText: "Service Unavailable"
            });
          } catch (fallbackErr) {
            return new Response("Offline - Using cached data", {
              status: 503,
              statusText: "Service Unavailable"
            });
          }
        }
      })()
    );
  }
});

// Notification click handler
self.addEventListener("notificationclick", async (event) => {
  console.log("Notification clicked:", event.notification.title);
  event.notification.close();
  event.waitUntil(
    (async () => {
      const clientList = await clients.matchAll({ type: "window" });
      // Check if app is already open
      for (const client of clientList) {
        if (client.url === "/" && "focus" in client) {
          return client.focus();
        }
      }
      // Open app if not running
      if (clients.openWindow) {
        return clients.openWindow("./");
      }
    })()
  );
});

// Notification close handler
self.addEventListener("notificationclose", (event) => {
  console.log("Notification closed");
});