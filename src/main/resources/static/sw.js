
// ネット優先。オフライン時のみキャッシュを利用する。

// スマホ対応修正に伴いキャッシュを更新
const VERSION = 'v4';
const CACHE = `oc-arg-${VERSION}`;

const FILES = [
  './chat',
  './offline.html',
  './css/chat.css',
  './js/chat.js',
  './css/season2.css',
  './js/season2.js',
  './season2',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(FILES))
  );

  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE)
          .map((key) => caches.delete(key))
      )
    )
  );

  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;

  if (req.method !== 'GET') return;

  if (new URL(req.url).origin !== location.origin) return;

  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();

          caches.open(CACHE).then((cache) => {
            cache.put(req, copy);
          });
        }

        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true }).then((hit) =>
          hit ||
          (
            req.mode === 'navigate'
              ? caches.match('./offline.html')
              : Response.error()
          )
        )
      )
  );
});
