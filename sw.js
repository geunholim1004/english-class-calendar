/* Edward English Coach — 앱 설치용 서비스 워커.
   항상 인터넷에서 최신 파일을 먼저 받아요(새 버전이 올라가면 바로 반영).
   인터넷이 끊겼을 때만 마지막으로 받은 파일을 보여줘요. */
const CACHE = 'eec-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.headers.has('range')) return; // 영상·음성 부분 요청은 그대로
  e.respondWith((async () => {
    try {
      const res = await fetch(r, { cache: 'no-cache' });
      if (res.ok && res.type === 'basic') {
        const c = await caches.open(CACHE);
        c.put(r, res.clone());
      }
      return res;
    } catch (err) {
      const hit = await caches.match(r, { ignoreSearch: r.mode === 'navigate' });
      if (hit) return hit;
      throw err;
    }
  })());
});
