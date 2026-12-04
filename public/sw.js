// Service worker mínimo: guarda en caché los recursos estáticos y muestra una página
// sin conexión si no hay red. Los datos (API) nunca se cachean.
const CACHE = 'ironrivals-v2';
const OFFLINE = '/offline.html';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll([OFFLINE, '/icon.svg', '/icon-192.png'])));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;

  if (url.pathname.startsWith('/_next/static/') || /\.(png|svg|woff2)$/.test(url.pathname)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
      return res;
    })));
    return;
  }
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match(OFFLINE)));
  }
});

// Avisos push: retos, liga y recordatorio de pesarse.
self.addEventListener('push', (e) => {
  let n = { title: 'IronRivals', body: '', url: '/entrenar' };
  try { n = { ...n, ...e.data.json() }; } catch { /* aviso sin datos */ }
  e.waitUntil(self.registration.showNotification(n.title, {
    body: n.body, icon: '/icon-192.png', badge: '/icon-192.png', tag: n.tag, renotify: !!n.tag, data: { url: n.url },
  }));
});

// Al tocar el aviso: abre la app en la página del aviso (o la trae al frente si ya estaba abierta).
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/entrenar', location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) if ('focus' in c) { c.navigate(url).catch(() => {}); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
