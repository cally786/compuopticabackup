// Service Worker for CompuÓptica
// Optimized for Colombian market with intelligent caching strategies

const CACHE_VERSION = 'compuoptica-v1.0.0'
const STATIC_CACHE = `${CACHE_VERSION}-static`
const DYNAMIC_CACHE = `${CACHE_VERSION}-dynamic`
const IMAGE_CACHE = `${CACHE_VERSION}-images`
const API_CACHE = `${CACHE_VERSION}-api`

// Cache duration strategies (optimized for Colombian market)
const CACHE_STRATEGIES = {
  static: 86400000,      // 24 hours - static assets
  dynamic: 3600000,      // 1 hour - dynamic content
  images: 604800000,     // 7 days - product images
  api: 300000,           // 5 minutes - API responses
  offline: 2592000000    // 30 days - offline fallbacks
}

// Resources to cache immediately on install
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/offline.html', // Offline fallback page
  '/images/logo.webp',
  '/images/offline-fallback.webp',
  // Critical CSS and JS will be added dynamically
]

// API endpoints to cache
const CACHEABLE_APIS = [
  /\/api\/products/,
  /\/api\/categories/,
  /\/api\/brands/,
  /\/api\/featured/
]

// Image domains to cache
const IMAGE_DOMAINS = [
  'cdn.compuoptica.co',
  'images.compuoptica.co',
  'static.compuoptica.co'
]

// Install event - cache static assets
self.addEventListener('install', (event) => {
  console.log('🔧 Service Worker installing...')
  
  event.waitUntil(
    Promise.all([
      // Cache static assets
      caches.open(STATIC_CACHE).then((cache) => {
        console.log('📦 Caching static assets')
        return cache.addAll(STATIC_ASSETS)
      }),
      
      // Cache critical fonts
      caches.open(STATIC_CACHE).then((cache) => {
        return cache.add('/fonts/inter-var.woff2')
      })
    ]).then(() => {
      console.log('✅ Service Worker installed successfully')
      // Skip waiting to activate immediately
      return self.skipWaiting()
    })
  )
})

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('🚀 Service Worker activating...')
  
  event.waitUntil(
    Promise.all([
      // Clean up old caches
      caches.keys().then((cacheNames) => {
        return Promise.all(
          cacheNames
            .filter((cacheName) => {
              return cacheName.startsWith('compuoptica-') && 
                     !cacheName.includes(CACHE_VERSION)
            })
            .map((cacheName) => {
              console.log('🗑️ Deleting old cache:', cacheName)
              return caches.delete(cacheName)
            })
        )
      }),
      
      // Take control of all clients
      self.clients.claim()
    ]).then(() => {
      console.log('✅ Service Worker activated successfully')
    })
  )
})

// Fetch event - implement caching strategies
self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  
  // Skip non-GET requests
  if (request.method !== 'GET') return
  
  // Skip chrome-extension requests
  if (url.protocol === 'chrome-extension:') return
  
  // Apply different strategies based on request type
  if (isStaticAsset(url)) {
    event.respondWith(cacheFirstStrategy(request, STATIC_CACHE))
  } else if (isImage(url)) {
    event.respondWith(cacheFirstWithFallback(request, IMAGE_CACHE))
  } else if (isAPIRequest(url)) {
    event.respondWith(networkFirstStrategy(request, API_CACHE))
  } else if (isNavigationRequest(request)) {
    event.respondWith(navigationStrategy(request))
  } else {
    event.respondWith(dynamicCacheStrategy(request, DYNAMIC_CACHE))
  }
})

// Cache-first strategy (for static assets)
async function cacheFirstStrategy(request, cacheName) {
  try {
    const cachedResponse = await caches.match(request)
    if (cachedResponse) {
      // Check if cache is still valid
      const cacheTime = await getCacheTime(request, cacheName)
      if (cacheTime && (Date.now() - cacheTime) < CACHE_STRATEGIES.static) {
        return cachedResponse
      }
    }
    
    // Fetch from network and update cache
    const networkResponse = await fetch(request)
    if (networkResponse.ok) {
      const cache = await caches.open(cacheName)
      await cache.put(request, networkResponse.clone())
      await setCacheTime(request, cacheName, Date.now())
    }
    return networkResponse
  } catch (error) {
    console.warn('Cache-first strategy failed:', error)
    const cachedResponse = await caches.match(request)
    return cachedResponse || new Response('Offline', { status: 503 })
  }
}

// Cache-first with image optimization fallback
async function cacheFirstWithFallback(request, cacheName) {
  try {
    const cachedResponse = await caches.match(request)
    if (cachedResponse) {
      return cachedResponse
    }
    
    // Try to fetch optimized image
    const networkResponse = await fetch(request)
    if (networkResponse.ok) {
      const cache = await caches.open(cacheName)
      await cache.put(request, networkResponse.clone())
      return networkResponse
    }
    
    throw new Error('Network request failed')
  } catch (error) {
    console.warn('Image cache strategy failed:', error)
    
    // Return offline fallback image
    const fallbackResponse = await caches.match('/images/offline-fallback.webp')
    return fallbackResponse || new Response('Image not available', { 
      status: 503,
      headers: { 'Content-Type': 'text/plain' }
    })
  }
}

// Network-first strategy (for API requests)
async function networkFirstStrategy(request, cacheName) {
  try {
    // Try network first
    const networkResponse = await fetch(request)
    if (networkResponse.ok) {
      const cache = await caches.open(cacheName)
      await cache.put(request, networkResponse.clone())
      await setCacheTime(request, cacheName, Date.now())
      return networkResponse
    }
    throw new Error('Network response not ok')
  } catch (error) {
    console.warn('Network-first strategy falling back to cache:', error)
    
    // Fall back to cache
    const cachedResponse = await caches.match(request)
    if (cachedResponse) {
      return cachedResponse
    }
    
    // Return error response for Colombian market
    return new Response(JSON.stringify({
      error: 'Servicio no disponible',
      message: 'Por favor, verifica tu conexión a internet',
      offline: true
    }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' }
    })
  }
}

// Navigation strategy (for page requests)
async function navigationStrategy(request) {
  try {
    // Try network first for navigation
    const networkResponse = await fetch(request)
    if (networkResponse.ok) {
      const cache = await caches.open(DYNAMIC_CACHE)
      await cache.put(request, networkResponse.clone())
      return networkResponse
    }
    throw new Error('Network response not ok')
  } catch (error) {
    console.warn('Navigation strategy falling back to cache:', error)
    
    // Try cached version
    const cachedResponse = await caches.match(request)
    if (cachedResponse) {
      return cachedResponse
    }
    
    // Fall back to offline page
    const offlineResponse = await caches.match('/offline.html')
    return offlineResponse || new Response('Offline', { 
      status: 503,
      headers: { 'Content-Type': 'text/html' }
    })
  }
}

// Dynamic cache strategy (for other requests)
async function dynamicCacheStrategy(request, cacheName) {
  try {
    // Skip TypeScript files from caching
    if (request.url.includes('.ts')) {
      return fetch(request)
    }
    
    const networkResponse = await fetch(request)
    if (networkResponse.ok) {
      const cache = await caches.open(cacheName)
      await cache.put(request, networkResponse.clone())
    }
    return networkResponse
  } catch (error) {
    console.warn('Dynamic cache strategy failed:', error)
    const cachedResponse = await caches.match(request)
    return cachedResponse || new Response('Service unavailable', { status: 503 })
  }
}

// Utility functions
function isStaticAsset(url) {
  return url.pathname.match(/\.(js|css|woff2?|ttf|eot|ico)$/)
}

function isImage(url) {
  return url.pathname.match(/\.(jpg|jpeg|png|gif|webp|avif|svg)$/) ||
         IMAGE_DOMAINS.some(domain => url.host.includes(domain))
}

function isAPIRequest(url) {
  return CACHEABLE_APIS.some(pattern => pattern.test(url.pathname)) ||
         url.pathname.startsWith('/api/')
}

function isNavigationRequest(request) {
  return request.mode === 'navigate' || 
         (request.method === 'GET' && request.headers.get('accept').includes('text/html'))
}

// Cache time management
async function setCacheTime(request, cacheName, timestamp) {
  const cache = await caches.open(`${cacheName}-meta`)
  const response = new Response(timestamp.toString())
  await cache.put(request, response)
}

async function getCacheTime(request, cacheName) {
  try {
    const cache = await caches.open(`${cacheName}-meta`)
    const response = await cache.match(request)
    if (response) {
      const timestamp = await response.text()
      return parseInt(timestamp)
    }
  } catch (error) {
    console.warn('Failed to get cache time:', error)
  }
  return null
}

// Background sync for failed requests (Colombian market optimization)
self.addEventListener('sync', (event) => {
  if (event.tag === 'background-sync') {
    event.waitUntil(retryFailedRequests())
  }
})

async function retryFailedRequests() {
  console.log('🔄 Retrying failed requests...')
  
  // Get failed requests from IndexedDB (would be implemented in real app)
  const failedRequests = await getFailedRequests()
  
  for (const request of failedRequests) {
    try {
      const response = await fetch(request)
      if (response.ok) {
        console.log('✅ Successfully retried request:', request.url)
        await removeFailedRequest(request)
      }
    } catch (error) {
      console.warn('❌ Retry failed for:', request.url, error)
    }
  }
}

// Mock functions for failed request management
async function getFailedRequests() {
  // In real implementation, this would read from IndexedDB
  return []
}

async function removeFailedRequest(request) {
  // In real implementation, this would remove from IndexedDB
  console.log('Removing failed request:', request.url)
}

// Push notifications for Colombian market
self.addEventListener('push', (event) => {
  if (!event.data) return
  
  const data = event.data.json()
  const options = {
    body: data.body,
    icon: '/images/logo.webp',
    badge: '/images/badge.webp',
    vibrate: [200, 100, 200],
    data: data.data,
    actions: [
      {
        action: 'view',
        title: 'Ver',
        icon: '/images/view-icon.webp'
      },
      {
        action: 'dismiss',
        title: 'Cerrar',
        icon: '/images/close-icon.webp'
      }
    ],
    requireInteraction: true,
    tag: data.tag || 'compuoptica-notification'
  }
  
  event.waitUntil(
    self.registration.showNotification(data.title, options)
  )
})

// Handle notification clicks
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  
  if (event.action === 'view' || !event.action) {
    const url = event.notification.data?.url || '/'
    event.waitUntil(
      clients.matchAll({ type: 'window' }).then((clientList) => {
        for (const client of clientList) {
          if (client.url === url && 'focus' in client) {
            return client.focus()
          }
        }
        if (clients.openWindow) {
          return clients.openWindow(url)
        }
      })
    )
  }
})

// Performance optimization: Preload critical resources
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'PRELOAD_CRITICAL') {
    event.waitUntil(preloadCriticalResources(event.data.resources))
  }
})

async function preloadCriticalResources(resources) {
  const cache = await caches.open(STATIC_CACHE)
  
  for (const resource of resources) {
    try {
      const response = await fetch(resource)
      if (response.ok) {
        await cache.put(resource, response)
        console.log('✅ Preloaded critical resource:', resource)
      }
    } catch (error) {
      console.warn('❌ Failed to preload resource:', resource, error)
    }
  }
}

// Colombian market: Handle poor connectivity
self.addEventListener('fetch', (event) => {
  // Add network timeout for Colombian market (slower connections)
  if (event.request.url.includes('api/')) {
    event.respondWith(
      Promise.race([
        fetch(event.request),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Request timeout')), 10000) // 10s timeout
        )
      ]).catch(async (error) => {
        console.warn('Request timed out or failed:', error)
        
        // Try to serve from cache
        const cachedResponse = await caches.match(event.request)
        if (cachedResponse) {
          return cachedResponse
        }
        
        // Return appropriate error for Colombian users
        return new Response(JSON.stringify({
          error: 'Conexión lenta detectada',
          message: 'Intentando desde caché local...',
          retry: true
        }), {
          status: 408,
          headers: { 'Content-Type': 'application/json' }
        })
      })
    )
  }
})

console.log('🇨🇴 CompuÓptica Service Worker loaded - Optimized for Colombian market')