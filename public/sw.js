const CACHE = "tale-shell-v5";

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const response = await fetch("/");
      if (!response.ok) throw new Error("Could not cache Tale");
      await cache.put("/", response.clone());
      const html = await response.text();
      const assets = [
        ...html.matchAll(/(?:src|href)="(\/_next\/static\/[^\"]+)"/g),
      ].map((match) => match[1]);
      await cache.addAll([
        "/manifest.webmanifest",
        "/icon-192.png",
        "/icon-512.png",
        ...assets,
      ]);
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith("tale-shell-") && name !== CACHE)
          await caches.delete(name);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin)
    return;
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response.ok && url.pathname === "/")
            void caches
              .open(CACHE)
              .then((cache) => cache.put("/", response.clone()));
          return response;
        })
        .catch(async () => (await caches.match("/")) || Response.error()),
    );
  } else if (
    url.pathname.startsWith("/_next/static/") ||
    ["/manifest.webmanifest", "/icon-192.png", "/icon-512.png"].includes(
      url.pathname,
    )
  ) {
    event.respondWith(
      caches.match(event.request).then(
        (cached) =>
          cached ||
          fetch(event.request).then((response) => {
            if (response.ok)
              void caches
                .open(CACHE)
                .then((cache) => cache.put(event.request, response.clone()));
            return response;
          }),
      ),
    );
  }
});
