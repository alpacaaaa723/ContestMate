// ContestMate Service Worker - PWA Support
// v2: 공모전 데이터(/data/)와 페이지 HTML은 '네트워크 우선' → 새 배포·새 데이터가 바로 보임
const CACHE_NAME = 'contestmate-cache-v4'; // v4: 예전 배포의 JS/CSS를 지워 저장 용량이 계속 늘지 않게 함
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

// 새 페이지(HTML)를 받으면, 그 버전이 쓰는 /assets/ 파일만 남기고 예전 배포의 파일은 캐시에서 지움
const assetNames = (text) => new Set((text.match(/[\w.-]+\.(?:js|css)/g) || []));
const pruneAssets = async (html) => {
  const keep = assetNames((html.match(/\/assets\/[\w.-]+/g) || []).join(' '));
  if (!keep.size) return;
  // 첫 화면 JS 안에 적힌 나중에 받는 조각(캘린더 등)도 남김
  for (const name of [...keep]) {
    if (!name.endsWith('.js')) continue;
    const res = (await caches.match('/assets/' + name)) || (await fetch('/assets/' + name).catch(() => null));
    if (res && res.ok) assetNames(await res.text()).forEach((n) => keep.add(n));
  }
  const cache = await caches.open(CACHE_NAME);
  for (const req of await cache.keys()) {
    const { pathname } = new URL(req.url);
    if (pathname.startsWith('/assets/') && !keep.has(pathname.slice(8))) await cache.delete(req);
  }
};

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // 페이지 이동과 공모전 데이터는 최신 우선 (오프라인이면 마지막 저장본)
  if (event.request.mode === 'navigate') {
    // 화면에 넘기기 전에 사본을 떠 둬야 HTML을 읽을 수 있음
    let html = null;
    const res = networkFirst(event.request).then((r) => {
      if (r && r.ok && !r.redirected) html = r.clone().text();
      return r;
    });
    event.respondWith(res);
    event.waitUntil(
      res
        .then(() => html)
        .then((text) => text && pruneAssets(text))
        .catch(() => {})
    );
    return;
  }
  if (url.pathname.startsWith('/data/')) {
    event.respondWith(networkFirst(event.request));
    return;
  }

  // 빌드된 JS/CSS/아이콘은 파일명이 바뀌므로 캐시 우선
  event.respondWith(
    caches.match(event.request).then((cached) => cached || networkFirst(event.request))
  );
});
