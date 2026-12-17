const CACHE = 'huntingcoach-v1.2.1';
const TILES = 'hc-tiles';
const FILES = ['./', 'index.html', 'app.js', 'data.js', 'manifest.webmanifest', 'vendor/leaflet/leaflet.js', 'vendor/leaflet/leaflet.css', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== TILES).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.hostname === 'basemap.nationalmap.gov' && url.pathname.includes('/tile/')) {
    e.respondWith(caches.open(TILES).then(async c => {
      const hit = await c.match(e.request.url); if (hit) return hit;
      try { let r; try { r = await fetch(e.request.url, { mode: 'cors' }); } catch (x) { r = await fetch(e.request.url, { mode: 'no-cors' }); }
        if (r.ok || r.type === 'opaque') c.put(e.request.url, r.clone()); return r; }
      catch (x) { return new Response('', { status: 504 }); }
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => {
    const net = fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; }).catch(() => hit || caches.match('index.html'));
    return hit || net;
  }));
});
