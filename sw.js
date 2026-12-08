// DeskGrid offline support. Network first, so a new version shows as soon as you're online;
// the saved copy is used only when the network fails. Your list itself lives in localStorage,
// not here: this cache holds only the app's own files. Other sites (fonts, counter) are skipped.
const CACHE = 'deskgrid-v1';
const SHELL = [
  './', './index.html', './app.html', './privacy.html', './manifest.webmanifest', './css/app.css',
  './js/main.js', './js/config.js', './js/analytics.js', './icons/icon-192.png', './icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: req.mode === 'navigate' }).then((hit) => hit || caches.match('./app.html'))),
  );
});
