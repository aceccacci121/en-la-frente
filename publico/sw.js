// Guarda la web para poder jugar en Local sin internet. Siempre intenta primero la version nueva.
const CACHE = 'enlafrente-5';
const ARCHIVOS = ['./', 'app.js', 'juego.js', 'mazos.js', 'cartas.js', 'voz.js', 'qrcode.js', 'manifest.webmanifest', 'icono-192.png', 'icono-512.png', 'marcador.woff2', 'figtree.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('enlafrente-') && k !== CACHE).map(k => caches.delete(k))))));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || /\/(salud|ranking\.json)$/.test(url.pathname) || url.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copia = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copia))); }
    return r;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) ?? Response.error()));
});
