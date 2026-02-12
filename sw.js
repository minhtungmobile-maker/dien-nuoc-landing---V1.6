/* =====================================================
   VMGS ENTERPRISE SERVICE WORKER
   Version: 1.0.0
   Strategy: Cache First + Stale While Revalidate
===================================================== */

const CACHE_VERSION = "vmgs-v1.0.0";
const STATIC_CACHE = ${CACHE_VERSION}-static;
const DYNAMIC_CACHE = ${CACHE_VERSION}-dynamic;

const STATIC_ASSETS = [
  "/",
  "/index.html",
  "/assets/css/style.css",
  "/assets/js/main.js",
  "/assets/js/tracking.js",
  "/assets/js/form-handler.js",
  "/manifest.json",
  "/assets/img/hero.webp",
  "/assets/img/product-1.webp",
  "/assets/img/product-2.webp",
  "/assets/img/product-3.webp"
];

/* =========================
   INSTALL
========================= */
self.addEventListener("install", event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then(cache => cache.addAll(STATIC_ASSETS))
      .catch(err => console.error("Cache install failed:", err))
  );
});

/* =========================
   ACTIVATE
========================= */
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.map(key => {
          if (!key.includes(CACHE_VERSION)) {
            return caches.delete(key);
          }
        })
      )
    )
  );
  self.clients.claim();
});

/* =========================
   FETCH STRATEGY
========================= */
self.addEventListener("fetch", event => {

  if (event.request.method !== "GET") return;

  event.respondWith(
    caches.match(event.request).then(cachedResponse => {

      const fetchPromise = fetch(event.request)
        .then(networkResponse => {

          if (
            !networkResponse ||
            networkResponse.status !== 200 ||
            networkResponse.type !== "basic"
          ) {
            return networkResponse;
          }

          const responseClone = networkResponse.clone();

          caches.open(DYNAMIC_CACHE).then(cache => {
            cache.put(event.request, responseClone);
          });

          return networkResponse;
        })
        .catch(() => {
          if (event.request.headers.get("accept").includes("text/html")) {
            return caches.match("/index.html");
          }
        });

      return cachedResponse || fetchPromise;
    })
  );
});

/* =========================
   BACKGROUND SYNC (optional future use)
========================= */
self.addEventListener("sync", event => {
  if (event.tag === "sync-form") {
    event.waitUntil(syncFormData());
  }
});

async function syncFormData() {
  // Placeholder for future offline form sync
  console.log("Background sync triggered");
}

/* =========================
   PUSH NOTIFICATION (Ready)
========================= */
self.addEventListener("push", event => {
  const data = event.data ? event.data.json() : {};
  const title = data.title || "VMGS Notification";
  const options = {
    body: data.body || "Thông báo mới từ hệ thống",
    icon: "/assets/img/product-1.webp",
    badge: "/assets/img/product-1.webp"
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

/* =========================
   NOTIFICATION CLICK
========================= */
self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil(
    clients.openWindow("/")
  );
});
