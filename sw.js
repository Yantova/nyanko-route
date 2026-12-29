// 電波がなくても開けるように、本体を端末に残す。通信できるときは新しい方を使う
const CORE = 'nyanko-route-app-1', FONT = 'nyanko-route-font-1';
const FILES = ['./', 'stats.json', 'manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CORE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('nyanko-route-') && n !== CORE && n !== FONT).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.open(FONT).then(async c => { const h = await c.match(q); if (h) return h; const r = await fetch(q); if (r.ok) c.put(q, r.clone()); return r; })); return;
  }
  if (u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  const key = q.mode === 'navigate' ? './' : q;
  e.respondWith((async () => {
    const c = await caches.open(CORE), old = await c.match(key, { ignoreSearch: true });
    const net = fetch(q.mode === 'navigate' ? u.href : q, { cache: 'no-cache' }).then(r => { if (r.ok) { c.put(key, r.clone()); return r; } return old || r; });
    if (!old) return net;
    e.waitUntil(net.catch(() => {}));
    return Promise.race([net.catch(() => old), new Promise(ok => setTimeout(() => ok(old), 2500))]);
  })());
});
