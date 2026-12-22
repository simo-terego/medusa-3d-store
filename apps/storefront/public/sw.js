// LAMSA PWA: offline fallback + images only. Never cache Next.js chunks:
// Turbopack dev chunk names are reused across restarts, so cache-first
// /_next/static/ serves stale modules ("module factory is not available").
const C = "lamsa-v2"
self.addEventListener("install", (e) => { e.waitUntil(caches.open(C).then(c => c.addAll(["/offline.html", "/lamsa-logo.png"])).then(() => self.skipWaiting())) })
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())) })
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url)
  if (e.request.method !== "GET" || u.origin !== location.origin) return
  // App code always from the network so updates never serve stale chunks.
  if (u.pathname.startsWith("/_next/") || /\.(js|css|json|webmanifest)$/.test(u.pathname)) return
  if (/\.(png|jpg|jpeg|webp|svg|woff2)$/.test(u.pathname)) {
    // Stale-while-revalidate for images/fonts only.
    e.respondWith(caches.open(C).then(async (cache) => {
      const hit = await cache.match(e.request)
      const network = fetch(e.request).then(r => { if (r.ok) cache.put(e.request, r.clone()); return r }).catch(() => hit)
      return hit || network
    }))
  } else if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).catch(() => caches.match("/offline.html")))
  }
})
