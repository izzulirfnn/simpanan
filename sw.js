'use strict';
// Simpan fail app supaya boleh dibuka tanpa internet. Data pengguna tak disimpan di sini.
const BEKAS = 'simpanan-app';
const ASAS = ['./', 'app.webmanifest', 'gambar/utama.jpg', 'gambar/tabung.jpg', 'gambar/belanja.jpg', 'gambar/cabaran.jpg', 'gambar/kalendar-192.png', 'fon/BigShoulders-Bold.ttf', 'fon/WorkSans-Regular.ttf', 'fon/WorkSans-Bold.ttf'];
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(BEKAS);
  const html = await (await fetch('./', { cache: 'reload' })).text();
  const fail = [...html.matchAll(/(?:src|href)="([a-z]+\.(?:js|css)\?v=\d+)"/g)].map(m => m[1]);
  await c.addAll([...ASAS, ...fail]);
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
// Internet dulu supaya versi baru sentiasa dipakai, salinan hanya bila tiada talian.
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(BEKAS);
    try {
      const r = await fetch(e.request);
      if (r.ok) await c.put(e.request, r.clone());
      return r;
    } catch {
      return await c.match(e.request) || (e.request.mode === 'navigate' && await c.match('./')) || Response.error();
    }
  })());
});
