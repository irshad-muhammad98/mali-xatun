// کارکردن بێ ئینتەرنێت: هەموو فایلەکان لە یەکەم کردنەوەدا هەڵدەگیرێن.
// VERSION و FILES بە دەست مەگۆڕە؛ «npm run stamp» نوێیان دەکاتەوە.
const VERSION = 'd3447265f90d';
const FILES = [
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'fonts/marhey-arabic-wght-normal.woff2',
  'fonts/vazirmatn-arabic-wght-normal.woff2',
  'fonts/vazirmatn-latin-wght-normal.woff2',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/icon.svg',
  'js/app.js',
  'js/art.js',
  'js/icons.js',
  'js/logic.js',
  'js/nav.js',
  'js/photo.js',
  'js/seed.js',
  'js/store.js',
  'js/timers.js',
  'js/ui.js',
  'js/units.js',
  'js/util.js',
  'js/wakelock.js',
  'js/views/common.js',
  'js/views/convert.js',
  'js/views/cook.js',
  'js/views/edit.js',
  'js/views/family.js',
  'js/views/house.js',
  'js/views/plan.js',
  'js/views/recipe.js',
  'js/views/recipes.js',
  'js/views/setup.js',
  'js/views/shop.js',
];
const CACHE = `mali-xatun-${VERSION}`;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // reload: لە کاشی وێبگەڕەوە وەرمەگرە، تا فایلی کۆن و نوێ تێکەڵ نەبن.
    await cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })));
    // یەکەم جار: ڕاستەوخۆ دەست پێ بکە. نوێکردنەوە: چاوەڕێی ڕەزامەندی بکە.
    if (!self.registration.active) await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name.startsWith('mali-xatun-') && name !== CACHE) await caches.delete(name);
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'activate') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(request.mode === 'navigate' ? 'index.html' : request, { ignoreSearch: true });
    return hit ?? fetch(request);
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const [open] = await self.clients.matchAll({ type: 'window' });
    return open ? open.focus() : self.clients.openWindow('./#family');
  })());
});
