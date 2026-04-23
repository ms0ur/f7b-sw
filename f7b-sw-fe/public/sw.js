const SHELL_CACHE = 'app-shell-v1'
const DYNAMIC_CACHE = 'dynamic-v1'

const PRECACHE_URLS = [
  '/',
  '/manifest.json',
  '/icons/icon-72.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
]

let networkAvailable = true

function broadcast(msg) {
  self.clients.matchAll({ includeUncontrolled: true }).then((clients) => {
    clients.forEach((c) => c.postMessage(msg))
  })
}

function setNetworkAvailable(val) {
  if (networkAvailable === val) return
  networkAvailable = val
  broadcast({ type: 'NETWORK_STATUS', online: val })
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .catch(() => { })
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== SHELL_CACHE && k !== DYNAMIC_CACHE)
          .map((k) => caches.delete(k))
      )
    )
  )
  self.clients.claim()
})

self.addEventListener('message', async (event) => {
  const type = event.data?.type
  if (!type) return

  if (type === 'GET_STATUS') {
    event.source?.postMessage({ type: 'NETWORK_STATUS', online: networkAvailable })
    return
  }

  if (type === 'CHECK_NETWORK') {
    try {
      const resp = await fetch('/?_sw_ping=' + Date.now(), { cache: 'no-store' })
      setNetworkAvailable(resp.ok)
    } catch {
      setNetworkAvailable(false)
    }
    broadcast({ type: 'NETWORK_STATUS', online: networkAvailable })
  }
})

self.addEventListener('push', (event) => {
  let data = { title: 'Новое уведомление', body: '', reminderId: null }
  if (event.data) {
    try { data = event.data.json() } catch { data.body = event.data.text() }
  }

  const isReminder = !!data.reminderId

  const options = {
    body: data.body,
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-72.png',
    data: { reminderId: data.reminderId },
    requireInteraction: isReminder,
    ...(isReminder
      ? { actions: [{ action: 'snooze', title: 'Отложить на 5 минут' }] }
      : {}),
  }

  event.waitUntil(self.registration.showNotification(data.title, options))
})

self.addEventListener('notificationclick', (event) => {
  const notification = event.notification
  const action = event.action

  if (action === 'snooze') {
    const reminderId = notification.data?.reminderId
    event.waitUntil(
      fetch(`/snooze?reminderId=${reminderId}`, { method: 'POST' })
        .then(() => notification.close())
        .catch((err) => console.error('Snooze failed:', err))
    )
  } else {
    notification.close()
  }
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  const isStaticAsset =
    /^\/assets\//.test(url.pathname) || /\.(png|svg|ico|woff2?)$/.test(url.pathname)

  if (!networkAvailable) {
    event.respondWith(fromCacheOnly(request))
    return
  }

  if (isStaticAsset) {
    event.respondWith(cacheFirst(request))
  } else {
    event.respondWith(networkFirst(request))
  }
})

async function fromCacheOnly(request) {
  const cached = await caches.match(request)
  if (cached) return cached
  if (request.mode === 'navigate') {
    const shell = await caches.match('/')
    if (shell) return shell
  }
  return new Response('Offline', { status: 503 })
}

async function cacheFirst(request) {
  const cached = await caches.match(request)
  if (cached) return cached
  try {
    const response = await fetch(request)
    if (response.ok) {
      const cache = await caches.open(SHELL_CACHE)
      cache.put(request, response.clone())
    }
    return response
  } catch {
    setNetworkAvailable(false)
    return fromCacheOnly(request)
  }
}

async function networkFirst(request) {
  try {
    if (!networkAvailable) {
      return fromCacheOnly(request)
    }
    const response = await fetch(request)
    if (response.ok) {
      setNetworkAvailable(true)
      const cache = await caches.open(DYNAMIC_CACHE)
      cache.put(request, response.clone())
    }
    return response
  } catch {
    setNetworkAvailable(false)
    return fromCacheOnly(request)
  }
}
