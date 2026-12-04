const BUILD_ID = '__AUTODASH_BUILD_ID__'
const CACHE_NAME = `autodash-${BUILD_ID}`
const APP_BASE_URL = self.registration.scope
const APP_BASE_PATH = new URL(APP_BASE_URL).pathname
const APP_SHELL = [
  APP_BASE_URL,
  new URL('manifest.webmanifest', APP_BASE_URL).href,
  new URL('favicon.svg', APP_BASE_URL).href,
  new URL('icons/icon-192.svg', APP_BASE_URL).href,
  new URL('icons/icon-512.svg', APP_BASE_URL).href,
]
const CACHEABLE_DESTINATIONS = new Set(['script', 'style', 'image', 'font', 'manifest'])

async function cacheAppShell() {
  const response = await fetch(APP_BASE_URL, { cache: 'reload' })
  if (!response.ok) {
    throw new Error(`No se pudo precargar el shell de AutoDash: ${response.status}`)
  }

  const html = await response.clone().text()
  const referencedResources = Array.from(html.matchAll(/(?:src|href)=["']([^"']+)["']/g))
    .map(([, resource]) => new URL(resource, APP_BASE_URL))
    .filter((url) => url.origin === self.location.origin && url.pathname.startsWith(APP_BASE_PATH))
    .map((url) => url.href)
  const resources = [...new Set([...APP_SHELL, ...referencedResources])]
  const cache = await caches.open(CACHE_NAME)

  await cache.put(APP_BASE_URL, response)
  await cache.addAll(resources.filter((url) => url !== APP_BASE_URL))
}

self.addEventListener('install', (event) => {
  event.waitUntil(cacheAppShell())
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith('autodash-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      ))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting()
  }
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const requestUrl = new URL(request.url)

  if (
    request.method !== 'GET'
    || requestUrl.origin !== self.location.origin
    || !requestUrl.pathname.startsWith(APP_BASE_PATH)
  ) {
    return
  }

  if (request.mode !== 'navigate' && !CACHEABLE_DESTINATIONS.has(request.destination)) {
    return
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME)

    if (request.mode === 'navigate') {
      try {
        const response = await fetch(request)
        if (response.ok) {
          await cache.put(request, response.clone())
        }
        return response
      } catch {
        return (
          (await cache.match(request, { ignoreVary: true }))
          || (await cache.match(APP_BASE_URL, { ignoreVary: true }))
        )
      }
    }

    const cached = await cache.match(request, { ignoreVary: true })
    if (cached) {
      return cached
    }

    const response = await fetch(request)
    if (response.ok) {
      await cache.put(request, response.clone())
    }
    return response
  })())
})
