// ContestMate Service Worker - PWA Support
// v2: 공모전 데이터(/data/)와 페이지 HTML은 '네트워크 우선' → 새 배포·새 데이터가 바로 보임
const CACHE_NAME = 'contestmate-cache-v3'; // v3: 새 앱 아이콘
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-192.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
  '/icons/favicon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) => Promise.all(names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n))))
  );
  self.clients.claim();
});

const networkFirst = (request) =>
  fetch(request)
    .then((res) => {
      if (res && res.status === 200 && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
      }
      return res;
    })
    .catch(() => caches.match(request).then((hit) => hit || caches.match('/index.html')));

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // 페이지 이동과 공모전 데이터는 최신 우선 (오프라인이면 마지막 저장본)
  if (event.request.mode === 'navigate' || url.pathname.startsWith('/data/')) {
    event.respondWith(networkFirst(event.request));
    return;
  }

  // 빌드된 JS/CSS/아이콘은 파일명이 바뀌므로 캐시 우선
  event.respondWith(
    caches.match(event.request).then((cached) => cached || networkFirst(event.request))
  );
});
