/* Service Worker — پنل عملکرد تیم منتورینگ
   استراتژی:
   - هسته برنامه (index و آیکون‌ها) هنگام نصب کش می‌شود.
   - منابع CDN (فونت، Tailwind، کتابخانه PDF) در اولین بازِ آنلاین به‌صورت خودکار کش می‌شوند
     تا پس از آن برنامه کاملاً آفلاین کار کند.
   نسخه کش را با هر تغییر بالا ببرید تا مرورگر فایل‌ها را تازه کند. */
const CACHE = 'mentor-panel-v1';
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-180.png'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // add تک‌به‌تک تا اگر یک مورد به هر دلیلی نبود، نصب شکست نخورد
    await Promise.allSettled(CORE.map(url => cache.add(url)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  // درخواست ناوبری (باز کردن صفحه): شبکه‌محور، در آفلاین از کش index
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        const cache = await caches.open(CACHE);
        cache.put('./index.html', fresh.clone());
        return fresh;
      } catch (e) {
        const cached = await caches.match('./index.html');
        return cached || Response.error();
      }
    })());
    return;
  }

  // بقیه منابع (هم‌مبدأ و CDN): کش‌محور، سپس شبکه و کش‌کردن نتیجه
  event.respondWith((async () => {
    const cached = await caches.match(req);
    if (cached) return cached;
    try {
      const fresh = await fetch(req);
      const cache = await caches.open(CACHE);
      cache.put(req, fresh.clone()).catch(() => {});
      return fresh;
    } catch (e) {
      return cached || Response.error();
    }
  })());
});
