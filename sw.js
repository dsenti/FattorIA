// Service worker: caches every game file so the game keeps working offline.
// VERSION is replaced with the commit hash by the GitHub Pages workflow on every deploy.
// If you add a file, add it to FILES.
const VERSION = 'dev';
const CACHE = `fattoria-${VERSION}`;
const FILES = [
  './',
  'index.html',
  'admin.html',
  'manifest.webmanifest',
  'css/style.css',
  'js/config.js',
  'js/i18n.js',
  'js/main.js',
  'js/admin.js',
  'js/cloud.js',
  'js/names.js',
  'js/storage.js',
  'js/leaderboard.js',
  'js/debug.js',
  'js/slider.js',
  'js/stats.js',
  'js/pixel.js',
  'js/valley.js',
  'js/profile.js',
  'js/version.js',
  'assets/fonts/chakra-petch-600.woff2',
  'assets/fonts/chakra-petch-700.woff2',
  'assets/map/map-day-s0l0.png',
  'assets/map/map-day-s0l1.png',
  'assets/map/map-day-s1l0.png',
  'assets/map/map-day-s1l1.png',
  'assets/map/map-night-s0l0.png',
  'assets/map/map-night-s0l1.png',
  'assets/map/map-night-s1l0.png',
  'assets/map/map-night-s1l1.png',
  'js/weighing/farmers.js',
  'js/weighing/round.js',
  'js/weighing/game.js',
  'js/weighing/draw.js',
  'js/weighing/pile.js',
  'js/weighing/scanner.js',
  'js/weighing/vehicles.js',
  'js/weighing/unloaders.js',
  'js/weighing/previews.js',
  'js/weighing/sprites.js',
  'js/weighing/scene.js',
  'assets/weigh/sprites.png',
  'assets/weigh/sprites.json',
  'assets/weigh/shed.png',
  'assets/ui/sprites.png',
  'assets/ui/sprites.json',
  'assets/ui/barnwall.png',
  'assets/ui/alpine.png',
  'assets/ui/orchard.png',
  'assets/ui/cobbles.png',
  'assets/ui/piazza-1.png',
  'assets/ui/piazza-2.png',
  'assets/ui/piazza-3.png',
  'assets/ui/piazza-4.png',
  'assets/ui/machine.png',
  'assets/ui/road.png',
  'js/uiart.js',
  'js/sorting/questions.js',
  'js/sorting/levels.js',
  'js/sorting/tree.js',
  'js/sorting/progress.js',
  'js/sorting/art.js',
  'js/sorting/game.js',
  'js/sorting/shop.js',
  'js/sorting/trucks.js',
  'js/orchard/levels.js',
  'js/orchard/model.js',
  'js/orchard/scout.js',
  'js/orchard/game.js',
  'js/herd/levels.js',
  'js/herd/model.js',
  'js/herd/art.js',
  'js/herd/bias.js',
  'js/herd/rl.js',
  'js/herd/stakes.js',
  'js/herd/anomaly.js',
  'js/herd/game.js',
  'js/quiz/cards.js',
  'js/quiz/model.js',
  'js/quiz/game.js',
  'js/forest/levels.js',
  'js/forest/model.js',
  'js/forest/flock.js',
  'js/forest/sensors.js',
  'js/forest/capacity.js',
  'js/forest/knn.js',
  'js/forest/game.js',
  'js/farm/data.js',
  'js/farm/art.js',
  'js/farm/minigames.js',
  'js/farm/game.js',
  'assets/icon.svg',
  'assets/icon-192.png',
  'assets/icon-512.png',
  'assets/ui/agroscope-logo.png',
  'assets/ui/neurips-logo.svg',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('fattoria-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Network first: when online, always load the newest files (so a push shows up on the next
// load) and update the cache. When offline or the network is too slow, answer from the cache.
const NETWORK_TIMEOUT_MS = 3000;
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const fromNetwork = fetch(req, { cache: 'no-cache' }).then((res) => {
        if (res.ok) cache.put(req, res.clone());
        return res;
      });
      const timeout = new Promise((resolve) => setTimeout(resolve, NETWORK_TIMEOUT_MS));
      try {
        const res = await Promise.race([fromNetwork, timeout]);
        if (res) return res;
      } catch { /* offline: fall through to the cache */ }
      const cached = await cache.match(req, { ignoreSearch: true });
      return cached || fromNetwork.catch(() => Response.error());
    }),
  );
});
