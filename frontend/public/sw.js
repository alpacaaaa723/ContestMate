// ContestMate Service Worker - PWA Support
// v2: 공모전 데이터(/data/)와 페이지 HTML은 '네트워크 우선' → 새 배포·새 데이터가 바로 보임
const CACHE_NAME = 'contestmate-cache-v5'; // v5: 마감 알림(백그라운드 확인)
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
    caches.keys().then((names) => Promise.all(names.filter((n) => n !== CACHE_NAME && n !== REMINDER_CACHE).map((n) => caches.delete(n))))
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

// ───────────── 마감 알림 ─────────────
// 앱이 /__reminders.json(별도 캐시)에 북마크 마감 목록을 넣어 둠. 설치한 앱에서 기기가 허락하면
// 하루 한두 번 periodicsync로 깨어나 D-3·D-1·D-day 알림을 띄움. 같은 알림은 한 번만.
const REMINDER_CACHE = 'contestmate-reminders';
const kstToday = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
const ddayOf = (end) => Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${kstToday()}T00:00:00Z`)) / 86400000);

const checkDeadlines = async () => {
  const cache = await caches.open(REMINDER_CACHE);
  const res = await cache.match('/__reminders.json');
  if (!res) return;
  const { days = [3, 1, 0], items = [] } = await res.json();
  const sentRes = await cache.match('/__reminders-sent.json');
  const sent = sentRes ? await sentRes.json() : {};
  for (const c of items) {
    const d = ddayOf(c.end_date);
    const key = `${c.id}:${c.end_date}:${d}`;
    if (!days.includes(d) || sent[key]) continue;
    await self.registration.showNotification(`${d === 0 ? '오늘 마감' : `마감 ${d}일 전`} · ${c.title}`, {
      body: `${c.end_date.replace(/-/g, '.')}${c.end_time ? ` ${c.end_time}` : ''} 마감${c.organizer ? ` · ${c.organizer}` : ''}`,
      tag: `deadline-${c.id}`,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      data: { url: '/bookmarks' },
    });
    sent[key] = kstToday();
  }
  await cache.put('/__reminders-sent.json', new Response(JSON.stringify(sent)));
};

self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'deadline-check') event.waitUntil(checkDeadlines().catch(() => {}));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const win = list.find((c) => 'focus' in c);
      if (win) return win.navigate(url).then((w) => (w || win).focus());
      return self.clients.openWindow(url);
    })
  );
});
