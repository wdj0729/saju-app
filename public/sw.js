const CACHE_NAME = 'saju-v2';

// 오프라인일 때 보여줄 화면
const APP_SHELL = ['/'];

// 내용이 바뀌면 파일 이름도 바뀌거나 거의 바뀌지 않는 자산만 캐시한다.
// 페이지 데이터(RSC)까지 캐시하면 배포 후에도 예전 화면이 계속 나온다.
function isImmutableAsset(url) {
  return (
    url.origin === self.location.origin &&
    (url.pathname.startsWith('/_next/static/') || /^\/icon-\d+\.png$/.test(url.pathname))
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // API 요청은 캐시하지 않음
  if (request.url.includes('/api/')) {
    return;
  }

  // 네비게이션 요청: 네트워크 우선, 실패 시 캐시
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => caches.match('/') )
    );
    return;
  }

  // 정적 자산: 캐시 우선, 나머지는 브라우저 기본 동작
  if (!isImmutableAsset(new URL(request.url))) return;
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }
        const clone = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        return response;
      });
    })
  );
});
