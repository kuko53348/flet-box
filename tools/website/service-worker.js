// service-worker.js — shell de la landing (mismo patron que el del Studio):
// red-primero para el shell (html/js/json, nunca devuelve un app.js viejo
// tras un despliegue) y cache-primero solo para assets estaticos.
// v3: expulsa las caches de la demo servida desde la raiz del repo
// (fletbox-v1/v2 precacheaban rutas absolutas fuera del subpath /flet-box/).
const CACHE_NAME = "fletbox-landing-v3";
// Deployment prefix: la URL propia del worker esta en la raiz de la app,
// asi que esto es '/' en el host raiz y '/flet-box/' en Pages.
const BASE = new URL("./", self.location).pathname;
const PRECACHE = [BASE, BASE + "index.html", BASE + "src/app.js"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(CACHE_NAME);
        for (const url of PRECACHE) {
          try {
            const response = await fetch(url, { cache: "no-store" });
            if (response.ok) await cache.put(url, response);
          } catch (err) {
            console.log("No precacheado:", url, err.message);
          }
        }
        self.skipWaiting();
      } catch (err) {
        console.error("SW install:", err);
      }
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME && key !== "fletbox-ota")
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isStatic = /\.(png|jpe?g|svg|gif|webp|ico|woff2?|ttf|otf|css)$/i.test(url.pathname);

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      if (isStatic) {
        const hit = await cache.match(req);
        if (hit) return hit;
      }
      try {
        const fresh = await fetch(req, { cache: "no-store" });
        if (fresh.ok) cache.put(req, fresh.clone());
        return fresh;
      } catch (err) {
        const cached = await cache.match(req);
        if (cached) return cached;
        if (req.mode === "navigate") {
          const shell = await cache.match(BASE + "index.html");
          if (shell) return shell;
        }
        throw err;
      }
    })(),
  );
});
