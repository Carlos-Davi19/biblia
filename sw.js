// Service worker: guarda o app para funcionar sem internet.
// Ao atualizar o app no GitHub, aumente o número da versão abaixo.
const CACHE = 'biblia-v5';
const SHELL = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // baixa direto do GitHub, sem usar cópias antigas guardadas pelo navegador
    await c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })));
    // vindo das versões 1 a 4 (sem aviso de atualização), troca automaticamente
    const ks = await caches.keys();
    if (ks.some(k => /^biblia-v[1-4]$/.test(k))) self.skipWaiting();
  })());
});
// o app pede para instalar a versão nova quando você toca em "Atualizar"
self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Abre sempre a versão instalada (rápido e sem internet); a troca de versão acontece pelo aviso "Atualizar".
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(e.request, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const net = await fetch(e.request);
      if (net && net.ok) cache.put(e.request, net.clone());
      return net;
    } catch (err) {
      return (await cache.match('./index.html')) || Response.error();
    }
  })());
});
