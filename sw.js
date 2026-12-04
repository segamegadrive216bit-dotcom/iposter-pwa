const prefix = "iposter:" + self.registration.scope + ":";
const cacheName = prefix + "v1";
const app = new URL("index.html", self.registration.scope).href;
const assets = ["index.html", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"]
  .map(path => new URL(path, self.registration.scope).href);

self.addEventListener("install", event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(
    assets.map(url => new Request(url, {cache:"reload"}))
  )));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(prefix) && key !== cacheName)
    .map(key => caches.delete(key)))));
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  if (request.mode === "navigate" &&
      [self.registration.scope, app].includes(request.url.split("?")[0])) {
    event.respondWith(caches.open(cacheName).then(async cache => {
      try {
        const response = await fetch(request);
        if (response.ok) return response;
        return (await cache.match(app)) || response;
      } catch {
        return (await cache.match(app)) || Response.error();
      }
    }));
  } else if (assets.includes(request.url)) {
    event.respondWith(caches.open(cacheName).then(async cache =>
      (await cache.match(request)) || fetch(request)));
  }
});
