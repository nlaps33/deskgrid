// DeskGrid offline support. Network first, so a new version shows as soon as you're online;
// the saved copy is used only when the network fails. Your list itself lives in localStorage,
// not here: this cache holds only the app's own files. Other sites (fonts, counter) are skipped.
// Bump CACHE on each release so old copies are dropped.
const CACHE = 'deskgrid-v1.2.2';
// Every file the app needs to open offline, so it works offline after the FIRST visit
// (tests/offline.test.mjs checks this list against the js/ folder).
const SHELL = [
  './', './index.html', './app.html', './free.html', './privacy.html', './manifest.webmanifest', './css/app.css',
  './icons/icon-192.png', './icons/icon-512.png', './icons/favicon-32.png',
  './js/main.js', './js/config.js', './js/analytics.js', './js/pwa.js',
  './js/core/backup.js', './js/core/dates.js', './js/core/payments.js', './js/core/selectors.js', './js/core/sheet.js',
  './js/core/store.js', './js/core/topics.js', './js/core/triggers.js',
  './js/data/packs.js', './js/data/plans.js', './js/data/sample.js', './js/data/topics.js',
  './js/ui/attention.js', './js/ui/backup.js', './js/ui/clipboard.js', './js/ui/conversion.js', './js/ui/dom.js',
  './js/ui/drawer.js', './js/ui/filters.js', './js/ui/grid.js', './js/ui/header.js', './js/ui/topicsDialog.js',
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
      .catch(() =>
        caches.match(req, { ignoreSearch: req.mode === 'navigate' }).then((hit) => hit || (req.mode === 'navigate' ? caches.match('./app.html') : Response.error())),
      ),
  );
});
