// Opens without a signal. Online, the newest files always win, so publishing
// an update never needs a version bump here.
const CACHE = 'duncan-v2';
const FILES = [
  './', './styles.css', './config.js', './manifest.webmanifest',
  './js/app.js', './js/logic.js', './js/store.js', './js/charts.js',
  './vendor/firebase/firebase-app.js', './vendor/firebase/firebase-auth.js', './vendor/firebase/firebase-firestore.js',
  './art/calm.webp', './art/now.webp', './art/sleep.webp', './art/portrait.webp',
  './icons/icon-180.png', './icons/icon-192.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('duncan-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // Firebase traffic goes straight through
  const key = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(key, { ignoreSearch: true });
    if (saved && url.pathname.includes('/vendor/')) return saved;
    const fresh = fetch(e.request, { cache: 'no-cache' }).then((r) => {
      if (r.ok) cache.put(key, r.clone());
      return r;
    });
    if (!saved) return fresh;
    const slow = new Promise((r) => setTimeout(r, 2500, saved)); // one bar of signal shouldn't hang the app
    return Promise.race([fresh.catch(() => saved), slow]);
  })());
});
