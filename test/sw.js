// Offline support: keeps a copy of the app on the tablet.
// Change the version number after uploading a new index.html to force an update.
const CACHE = 'visit-report-test-v11';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './icon-maskable-192.png', './icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return; // API calls go straight to the internet
  // Use the saved copy (works offline), and quietly fetch a newer version in the background when online.
  const isPage = req.mode === 'navigate' || (req.destination === '' && req.url.endsWith('.html'));
  e.respondWith(caches.open(CACHE).then(async cache => {
    const cached = await cache.match(req, { ignoreSearch: true });
    const fresh = fetch(req).then(res => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => null);
    // pages: take the newest one when online, fall back to the saved copy offline
    if (isPage) return (await fresh) || cached || cache.match('./index.html');
    return cached || (await fresh) || cache.match('./index.html');
  }));
});
