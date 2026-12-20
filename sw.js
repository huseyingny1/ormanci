// Çevrimdışı oynanış: oyun dosyaları ilk açılışta saklanır, sonra önce önbellekten gelir.
const CACHE = 'ormanci-v1';
const FILES = [
  './',
  './assets/models/axe.json',
  './assets/models/bear.json',
  './assets/models/bush.json',
  './assets/models/coin.json',
  './assets/models/customer1.json',
  './assets/models/customer2.json',
  './assets/models/fence.json',
  './assets/models/grass.json',
  './assets/models/grill.json',
  './assets/models/log.json',
  './assets/models/meat.json',
  './assets/models/player.json',
  './assets/models/rock.json',
  './assets/models/stump.json',
  './assets/models/tree1.json',
  './assets/models/tree2.json',
  './assets/models/worker.json',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './index.html',
  './manifest.webmanifest',
  './src/main.js',
  './src/render/assets.js',
  './src/render/fx.js',
  './src/render/labels.js',
  './src/render/scene.js',
  './src/render/sync.js',
  './src/sim/combat.js',
  './src/sim/config.js',
  './src/sim/economy.js',
  './src/sim/goal.js',
  './src/sim/production.js',
  './src/sim/rng.js',
  './src/sim/save.js',
  './src/sim/stack.js',
  './src/sim/state.js',
  './src/sim/step.js',
  './src/sim/workers.js',
  './src/ui/hud.js',
  './src/ui/input.js',
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
    if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  })));
});
