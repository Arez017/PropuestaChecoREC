/* Checo REC · service worker. Red primero, copia guardada si no hay internet.
   Cuando cambies archivos, sube el número de CACHE para forzar la actualización. */
const CACHE = 'checorec-demo-v1';
const ASSETS = ['./', './index.html', './styles.css', './app.js', './manifest.webmanifest', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('checorec') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  // CAMBIO: solo los archivos de la app. Los datos (/api) y la firma (/firmar) nunca se guardan aquí: sin internet devolvían datos viejos.
  if (!new URL(r.url).pathname.startsWith(new URL(self.registration.scope).pathname) || /^\/(api|firmar)\//.test(new URL(r.url).pathname)) return;
  e.respondWith(
    // CAMBIO v8: siempre pregunta si hay versión nueva; antes podía mezclar la página nueva con estilos viejos
    fetch(r, { cache: 'no-cache' }).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); return res; })
      .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('./index.html')))
  );
});
