const CACHE_NAME = 'tokantranoko-v2.8.0'
const BASE_FILES = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icon-192.png',
  '/icon-512.png'
]

async function precacheBuildAssets() {
  const cache = await caches.open(CACHE_NAME)
  await cache.addAll(BASE_FILES)

  try {
    const response = await fetch('/index.html', { cache: 'no-store' })
    if (!response.ok) return

    const html = await response.clone().text()
    await cache.put('/index.html', response.clone())
    await cache.put('/', response)

    const assetPaths = new Set()
    const pattern = /(?:src|href)=["'](\/assets\/[^"']+)["']/g
    let match
    while ((match = pattern.exec(html)) !== null) assetPaths.add(match[1])

    if (assetPaths.size > 0) {
      await cache.addAll([...assetPaths])
    }
  } catch (error) {
    console.warn('Pré-cache partiel :', error)
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(precacheBuildAssets().then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith('tokantranoko-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return

  const url = new URL(event.request.url)
  if (url.origin !== self.location.origin) return

  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone()
            event.waitUntil(
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy))
            )
          }
          return response
        })
        .catch(async () => {
          return (
            (await caches.match(event.request)) ||
            (await caches.match('/index.html')) ||
            Response.error()
          )
        })
    )
    return
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached

      return fetch(event.request).then((response) => {
        if (!response || response.status !== 200) return response

        const copy = response.clone()
        event.waitUntil(
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy))
        )
        return response
      })
    })
  )
})
