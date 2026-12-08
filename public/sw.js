const SHELL_CACHE = 'hausbuch-shell-v2';
const DATA_CACHE = 'hausbuch-data-v2';
const MEDIA_CACHE = 'hausbuch-media-v2';

const APP_SHELL = [
  '/',
  '/index.html',
  '/styles.css',
  '/app.js',
  '/favicon.svg',
  '/icon.png',
  '/apple-touch-icon.png',
  '/manifest.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const allowed = new Set([SHELL_CACHE, DATA_CACHE, MEDIA_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !allowed.has(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Nachricht von der App: Alle Screenshots & Medien vorab in den Offline-Cache laden
self.addEventListener('message', (event) => {
  const msg = event.data;
  if (!msg || typeof msg !== 'object') return;

  if (msg.type === 'PREFETCH_MEDIA' && Array.isArray(msg.urls)) {
    event.waitUntil(prefetchMediaUrls(msg.urls));
  }
});

async function prefetchMediaUrls(urls) {
  const cache = await caches.open(MEDIA_CACHE);
  const validUrls = urls.filter((u) => typeof u === 'string' && u.startsWith('/media/'));

  await Promise.all(
    validUrls.map(async (url) => {
      try {
        const response = await fetch(url, { cache: 'no-cache' });
        if (response && response.ok) {
          await cache.put(url, response.clone());
        }
      } catch (_err) {
        // Ignorieren, falls gerade offline
      }
    })
  );

  // Veraltete Bilder aufräumen, die nicht mehr in den Anleitungen vorkommen
  const keepSet = new Set(validUrls.map((u) => new URL(u, self.location.origin).href));
  const cachedKeys = await cache.keys();
  await Promise.all(
    cachedKeys
      .filter((req) => !keepSet.has(req.url))
      .map((req) => cache.delete(req))
  );
}

async function networkFirst(request, cacheName, fallbackUrl) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      cache.put(request, response.clone());
    }
    return response;
  } catch (_err) {
    const cached = await cache.match(request);
    if (cached) return cached;
    if (fallbackUrl) {
      const fallback = await caches.match(fallbackUrl);
      if (fallback) return fallback;
    }
    return new Response(JSON.stringify({ error: 'Offline – keine zwischengespeicherten Daten gefunden.' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const networkPromise = fetch(request)
    .then((response) => {
      if (response && response.ok) {
        cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => null);

  return cached || (await networkPromise) || new Response('', { status: 404 });
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Navigation (Seitenaufruf / Reload): Network-First mit Fallback auf gecachte Startseite
  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, SHELL_CACHE, '/index.html'));
    return;
  }

  // API-Abrufe: Immer erst frisch vom Server, bei Ausfall aus dem Cache
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(networkFirst(request, DATA_CACHE));
    return;
  }

  // Screenshots & Fotos: Sofort aus dem Cache (oder Netzwerk) + im Hintergrund aktualisieren
  if (url.pathname.startsWith('/media/')) {
    event.respondWith(staleWhileRevalidate(request, MEDIA_CACHE));
    return;
  }

  // App-Dateien (CSS, JS, Icons): Network-First damit Updates sofort ankommen, offline aus Cache
  event.respondWith(networkFirst(request, SHELL_CACHE));
});
