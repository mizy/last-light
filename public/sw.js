importScripts('./precache.js')
const prefix = 'last-light-shell-' + self.registration.scope + ':'
const name = prefix + self.gameFiles.join('|')
const files = ['./', 'index.html', 'offline.html', 'manifest.webmanifest', 'pwa-icon.svg',
  'assets/generated/characters/glb/protagonist-v1.glb', ...self.gameFiles]
self.addEventListener('install', event => {
  event.waitUntil(caches.open(name).then(cache => cache.addAll(files.map(path =>
    new Request(new URL(path, self.registration.scope), { cache: 'reload' })
  ))))
})
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith(prefix) && key !== name).map(key => caches.delete(key))
  )).then(() => self.clients.claim()))
})
self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  event.respondWith(caches.open(name).then(async cache => {
    const cached = await cache.match(request.mode === 'navigate' ? 'index.html' : request)
    return cached || fetch(request)
  }))
})
