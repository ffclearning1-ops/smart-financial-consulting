// Smart Consulting – fonctionnement hors ligne
const V = 'sc-v3';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'maskable-512.png', 'apple-touch-icon.png'];
const FONTS = 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Inter:wght@400;500;600&display=swap';

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(V);
    await c.addAll(CORE);
    try { await c.add(new Request(FONTS, { mode: 'no-cors' })); } catch (x) {}
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== V) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  // Page : réseau d'abord (pour les mises à jour), sinon la copie du téléphone
  if (r.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const res = await fetch(r);
        (await caches.open(V)).put('index.html', res.clone());
        return res;
      } catch (x) {
        return (await caches.match('index.html')) || (await caches.match('./'));
      }
    })());
    return;
  }
  // Polices et fichiers : copie du téléphone d'abord
  if (u.origin === location.origin || u.host.endsWith('fonts.googleapis.com') || u.host.endsWith('fonts.gstatic.com')) {
    e.respondWith((async () => {
      const hit = await caches.match(r);
      if (hit) return hit;
      try {
        const res = await fetch(r);
        if (res.ok || res.type === 'opaque') (await caches.open(V)).put(r, res.clone());
        return res;
      } catch (x) {
        return hit || Response.error();
      }
    })());
  }
});
