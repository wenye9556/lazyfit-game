// 离线 service worker：懒缓存策略。
// 设计取舍：零依赖项目没有构建管线，硬编码文件清单必然腐烂（文件增删即过期）。
// 正确做法：核心壳预缓存 + 首次访问过的运行时资源全部进缓存——
// 玩家第一次打开后，断网也能完整玩三课；这正是"一分钟健身"该有的可靠感。
// 版本号只需在大改缓存策略时递增。
const VERSION = 'lazyfit-v3.0';
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // 只接管同源静态资源；跨域请求一律放行直连
  if (url.origin !== location.origin) return;

  event.respondWith(
    caches.match(request).then((cached) => {
      const fetched = fetch(request).then((response) => {
        // 成功的同源响应进缓存（含 ES modules、图标、诊断页）
        if (response.ok) {
          const copy = response.clone();
          caches.open(VERSION).then((cache) => cache.put(request, copy));
        }
        return response;
      }).catch(() => cached);
      // 缓存优先（秒开），未命中走网络并回填；双无则 rejected promise → 浏览器默认错误
      return cached || fetched;
    }),
  );
});
