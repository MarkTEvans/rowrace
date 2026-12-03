// Offline support: keeps a copy of the app on the tablet so it opens with no internet.
// Bump VERSION whenever you upload a new index.html so tablets pick up the update.
const VERSION = 'row24-v31';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable.png', './alarm.mp3', './celebrate.mp3', './finale.mp3'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Network first (so updates arrive when online), fall back to the saved copy when offline.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // Give the network 3 s; on a hotspot with no signal, fall back to the saved copy quickly.
  const net = Promise.race([fetch(e.request), new Promise((_, rej) => setTimeout(() => rej('timeout'), 3000))]);
  e.respondWith(
    net
      .then(res => {
        if (res.ok && new URL(e.request.url).origin === location.origin) {
          const copy = res.clone();
          caches.open(VERSION).then(c => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
