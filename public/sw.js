const CACHE_NAME = 'last-light-v3'
const APP_SHELL = ['./', './index.html', './offline.html', './manifest.webmanifest', './pwa-icon.svg']
const isSameOrigin = url => { try { return new URL(url, self.location.href).origin === self.location.origin } catch { return false } }
const cacheUrls = async (cache, urls) => {
  const requests = [...new Set(urls)].filter(isSameOrigin).map(url => new Request(new URL(url, self.location.href).href, { cache: 'reload' }))
  const results = await Promise.allSettled(requests.map(async request => {
    const response = await fetch(request)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    await cache.put(request, response)
  }))
  results.forEach((result, index) => { if (result.status === 'rejected') console.warn('[sw] cache failed', requests[index].url, result.reason) })
}
self.addEventListener('install', event => { event.waitUntil(caches.open(CACHE_NAME).then(cache => cacheUrls(cache, APP_SHELL)).then(() => self.skipWaiting())) })
self.addEventListener('activate', event => { event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim())) })
self.addEventListener('message', event => { if (event.data?.type === 'CACHE_RESOURCES' && Array.isArray(event.data.urls)) event.waitUntil(caches.open(CACHE_NAME).then(cache => cacheUrls(cache, event.data.urls))) })
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return
  const cacheResponse = (request, response) => {
    if (!response.ok || new URL(request.url).origin !== self.location.origin) return Promise.resolve()
    try {
      const copy = response.clone()
      return caches.open(CACHE_NAME).then(cache => cache.put(request, copy)).catch(() => undefined)
    } catch {
      return Promise.resolve()
    }
  }
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).then(response => {
      event.waitUntil(cacheResponse(event.request, response))
      return response
    }).catch(() => caches.match('./index.html').then(response => response || caches.match('./offline.html'))))
    return
  }
  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
    event.waitUntil(cacheResponse(event.request, response))
    return response
  }).catch(() => new Response('Last Light asset unavailable', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }))))
})
