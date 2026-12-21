// LAMSA PWA: cache-first static assets, network-first pages with offline fallback.
const C = "lamsa-v1"
self.addEventListener("install", (e) => { e.waitUntil(caches.open(C).then(c => c.addAll(["/offline.html", "/lamsa-logo.png"])).then(() => self.skipWaiting())) })
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())) })
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url)
  if (e.request.method !== "GET" || u.origin !== location.origin) return
  if (u.pathname.startsWith("/_next/static/") || /\.(png|jpg|webp|svg|woff2)$/.test(u.pathname)) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); return r })))
  } else if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).catch(() => caches.match("/offline.html")))
  }
})
