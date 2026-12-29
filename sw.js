const CACHE_NAME = 'meal-picker-shell-v1';

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  './js/core.js',
  './js/images.js',
  './js/storage.js',
  './js/app.js',
  './apple-touch-icon.png',
  './images/icons/favicon-64.png',
  './images/icons/apple-touch-icon.png',
  './images/icons/icon-192.png',
  './images/icons/icon-512.png',
  './images/bf_01.jpg',
  './images/bf_06.jpg',
  './images/ln_01.jpg',
  './images/ln_06.jpg',
  './images/ln_07.jpg',
  './images/dn_01.jpg',
  './images/dn_02.jpg',
  './images/dn_03.jpg',
  './images/dn_05.jpg',
  './images/dn_06.jpg',
  './images/dn_07.jpg',
  './images/dn_10.jpg'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(PRECACHE_ASSETS);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (key) {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
          return Promise.resolve();
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') {
    return;
  }
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  // Network-first with offline cache fallback so updates apply immediately while offline PWA stays 100% usable
  event.respondWith(
    fetch(req)
      .then(function (res) {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(req, clone);
          });
        }
        return res;
      })
      .catch(function () {
        return caches.match(req).then(function (cached) {
          if (cached) {
            return cached;
          }
          if (req.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return Response.error();
        });
      })
  );
});
