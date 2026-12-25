// Service Worker for DNKC Daily Production Report PWA
const CACHE_NAME = 'dnkc-vuon-cay-v101';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './app.js',
  './firebase-config.js',
  './rain-report.js',
  './cassava-seed-data.js',
  './cassava-report.js',
  './transport-report.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  'https://cdn.tailwindcss.com',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
  'https://cdn.sheetjs.com/xlsx-0.20.1/package/dist/xlsx.full.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',
  'https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore-compat.js',
  'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth-compat.js'
];

// Tải trước từng asset để một CDN lỗi không làm hỏng toàn bộ quá trình cài đặt offline
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      console.log('[ServiceWorker] Pre-caching app shell & dependencies');
      await Promise.allSettled(
        ASSETS_TO_CACHE.map((url) =>
          cache.add(url).catch((err) => {
            console.warn('[ServiceWorker] Skip pre-cache:', url, err);
          })
        )
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keyList) => {
      return Promise.all(
        keyList.map((key) => {
          if (key !== CACHE_NAME) {
            console.log('[ServiceWorker] Removing old cache', key);
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

function fetchWithTimeout(request, timeoutMs = 2500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(request, { signal: controller.signal }).finally(() => clearTimeout(timer));
}

function isExternalCdn(url) {
  return (
    url.includes('cdn.tailwindcss.com') ||
    url.includes('cdnjs.cloudflare.com') ||
    url.includes('cdn.sheetjs.com') ||
    url.includes('www.gstatic.com/firebasejs') ||
    url.includes('fonts.googleapis.com') ||
    url.includes('fonts.gstatic.com')
  );
}

self.addEventListener('fetch', (event) => {
  const url = event.request.url;
  if (!url.startsWith('http')) return;
  if (event.request.method !== 'GET') return;
  if (url.includes('firestore.googleapis.com')) return;
  if (url.includes('identitytoolkit.googleapis.com')) return;
  if (url.includes('securetoken.googleapis.com')) return;

  // 1. Thư viện CDN bên ngoài: Cache-First (mở tức thì 0ms khi offline, tự cập nhật nền khi có mạng)
  if (isExternalCdn(url)) {
    event.respondWith(
      caches.match(event.request, { ignoreSearch: true }).then((cached) => {
        const networkUpdate = fetchWithTimeout(event.request, 4000)
          .then((res) => {
            if (res && (res.status === 200 || res.type === 'opaque')) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
            }
            return res;
          })
          .catch(() => null);

        return cached || networkUpdate.then((res) => res || new Response('', { status: 504 }));
      })
    );
    return;
  }

  // 2. File ứng dụng nội bộ: Network-First có timeout ngắn 2.5s -> rơi về Cache (ignoreSearch) ngay khi mất mạng
  event.respondWith(
    fetchWithTimeout(event.request, 2500)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        return caches.match(event.request, { ignoreSearch: true }).then((cachedResponse) => {
          if (cachedResponse) return cachedResponse;
          if (event.request.destination === 'document' || event.request.mode === 'navigate') {
            return caches.match('./index.html', { ignoreSearch: true });
          }
          return new Response('', { status: 504 });
        });
      })
  );
});
