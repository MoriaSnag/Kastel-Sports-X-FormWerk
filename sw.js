// Formwerk – Offline-Speicher. CACHE bei jeder Änderung erhöhen.
const CACHE = 'formwerk-v66';
const FILES = ['./', 'index.html', 'style.css', 'manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'js/app.js', 'js/anim.js', 'js/exercises.js', 'js/plans.js', 'js/stats.js', 'js/store.js', 'js/body.js', 'js/food.js', 'js/scan.js', 'js/eat.js', 'js/coach.js', 'js/health.js', 'js/onb.js', 'js/level.js', 'js/me.js', 'js/docs.js', 'js/editor.js', 'js/micro.js', 'js/pose.js', 'js/check.js', 'js/capture.js', 'js/rom.js', 'js/gear.js', 'js/spec.js', 'js/koerper.js', 'js/muskel.js', 'js/muskel-worker.js', 'lib/zxing.min.js', 'lib/three.module.min.js', 'lib/addons/loaders/GLTFLoader.js', 'lib/addons/utils/BufferGeometryUtils.js', 'models/mann.gltf', 'models/mann.bin', 'models/haut_m.png', 'models/haut_m_n.png', 'models/auge.png', 'models/haar1.png', 'models/haar_kurz.gltf', 'models/haar_kurz.bin'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((n) => { if (n.ok) { const k = n.clone(); caches.open(CACHE).then((c) => c.put(e.request, k)); } return n; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
});
