const CACHE = 'hyc-v1';
const SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './logo.png',
  './logo2.jpg'
];

// Install: cache the app shell
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

// Activate: remove old caches
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Fetch strategy:
//   Supabase / external API calls → network only (always fresh data)
//   Everything else → cache first, fall back to network, update cache
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);

  // Let Supabase and other API calls go straight to network
  if (url.hostname.includes('supabase.co') || url.hostname.includes('supabase.io')) {
    return; // browser handles it normally
  }

  e.respondWith(
    caches.match(e.request).then(cached => {
      const networkFetch = fetch(e.request).then(response => {
        if (response.ok && e.request.method === 'GET') {
          const clone = response.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return response;
      });
      return cached || networkFetch;
    })
  );
});
