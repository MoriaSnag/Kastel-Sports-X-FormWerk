// Formwerk – Offline-Speicher. CACHE bei jeder Änderung erhöhen.
const CACHE = 'formwerk-v37';
const FILES = ['./', 'index.html', 'style.css', 'manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'js/app.js', 'js/anim.js', 'js/exercises.js', 'js/plans.js', 'js/stats.js', 'js/store.js', 'js/level.js', 'js/body.js', 'js/editor.js', 'lib/three.module.min.js', 'lib/addons/loaders/GLTFLoader.js', 'lib/addons/utils/BufferGeometryUtils.js', 'models/mensch_m.glb', 'models/mensch_f.glb'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((n) => { if (n.ok) { const k = n.clone(); caches.open(CACHE).then((c) => c.put(e.request, k)); } return n; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
});
