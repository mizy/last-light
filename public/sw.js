const CACHE_NAME = 'last-light-v2'
const APP_SHELL = ['./', './index.html', './manifest.webmanifest', './pwa-icon.svg']
self.addEventListener('install', event => { event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())) })
self.addEventListener('activate', event => { event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim())) })
self.addEventListener('message', event => { if (event.data?.type === 'CACHE_RESOURCES' && Array.isArray(event.data.urls)) event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(event.data.urls.filter(url => url.startsWith(self.location.origin)).map(url => new Request(url, { cache: 'reload' }))))) })
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return
  if (event.request.mode === 'navigate') { event.respondWith(fetch(event.request).then(response => { caches.open(CACHE_NAME).then(cache => cache.put(event.request, response.clone())); return response }).catch(() => caches.match('./index.html'))); return }
  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request).then(response => { if (response.ok && new URL(event.request.url).origin === self.location.origin) caches.open(CACHE_NAME).then(cache => cache.put(event.request, response.clone())); return response }).catch(() => caches.match('./index.html'))))
})
