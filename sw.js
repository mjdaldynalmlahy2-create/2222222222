// Service Worker for Family Expenses App (PWA) v9.0.2
// هذا الملف يتحكم في عمل التطبيق عند عدم الاتصال بالإنترنت
// تم تحسينه للعمل بدون إنترنت نهائياً

const CACHE_NAME = 'expenses-app-v9.0.2';
const OFFLINE_URL = '/index.html';

// قائمة الملفات التي يجب تخزينها - الملفات المحلية
const LOCAL_ASSETS = [
  '/index.html',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png'
];

// قائمة الموارد الخارجية التي يجب تخزينها
const EXTERNAL_ASSETS = [
  // Firebase SDK
  'https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.7.1/firebase-database-compat.js',
  'https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js',
  // Chart.js
  'https://cdn.jsdelivr.net/npm/chart.js',
  // SheetJS
  'https://cdn.sheetjs.com/xlsx-0.20.0/package/dist/xlsx.full.min.js',
  // Google Fonts
  'https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;500;600;700;800;900&display=swap',
  // Font Awesome
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css'
];

// متغير لتتبع حالة تحميل الموارد الخارجية
let externalAssetsCached = false;

// Install event - تخزين الملفات الثابتة + الموارد الخارجية
self.addEventListener('install', function(event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function(cache) {
        console.log('[SW] Starting to cache local assets...');
        // تخزين الملفات المحلية أولاً
        return cache.addAll(LOCAL_ASSETS)
          .then(function() {
            console.log('[SW] Local assets cached successfully');
            // ثم تخزين الموارد الخارجية في الخلفية
            cacheExternalAssets(cache);
          });
      })
      .then(function() {
        return self.skipWaiting();
      })
      .catch(function(error) {
        console.error('[SW] Error during install:', error);
        return self.skipWaiting();
      })
  );
});

// دالة تخزين الموارد الخارجية
async function cacheExternalAssets(cache) {
  console.log('[SW] Caching external assets in background...');
  for (const url of EXTERNAL_ASSETS) {
    try {
      const response = await fetch(url);
      if (response.ok) {
        await cache.put(url, response);
        console.log('[SW] Cached:', url);
      }
    } catch (error) {
      console.log('[SW] Failed to cache:', url, error.message);
    }
  }
  externalAssetsCached = true;
  console.log('[SW] External assets caching completed');
}

// Activate event - حذف الملفات القديمة وتنظيف الكاش
self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys()
      .then(function(cacheNames) {
        return Promise.all(
          cacheNames.map(function(cacheName) {
            // حذف أي كاش قديم
            if (cacheName.indexOf('expenses-app') !== -1 && cacheName !== CACHE_NAME) {
              console.log('[SW] Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(function() {
        console.log('[SW] Claiming control');
        return self.clients.claim();
      })
  );
});

// Fetch event - تحميل الملفات من الكاش أولاً أو من الشبكة
self.addEventListener('fetch', function(event) {
  const requestUrl = new URL(event.request.url);
  
  // Skip non-GET requests
  if (event.request.method !== 'GET') {
    return;
  }

  // التعامل مع طلبات الشبكة
  event.respondWith(
    caches.match(event.request)
      .then(function(response) {
        if (response) {
          // موجود في الكاش - إرجاعه مباشرة
          return response;
        }

        // غير موجود في الكاش - محاولة تحميله من الشبكة
        return fetch(event.request)
          .then(function(networkResponse) {
            // التحقق من صحة الاستجابة
            if (!networkResponse || networkResponse.status !== 200) {
              return networkResponse;
            }

            // تخزين الاستجابة في الكاش
            var responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME)
              .then(function(cache) {
                cache.put(event.request, responseToCache);
              });

            return networkResponse;
          })
          .catch(function() {
            // فشل الشبكة - محاولة إرجاع صفحة الأوفلاين أو أي كاش متاح
            
            // إذا كان طلب HTML، إرجاع index.html
            if (event.request.headers.get('accept').includes('text/html')) {
              return caches.match(OFFLINE_URL);
            }
            
            // إذا كان طلب CDN ولم يكن في الكاش، حاول إرجاع أي نسخة متاحة
            if (requestUrl.href.includes('cdn') || requestUrl.href.includes('gstatic') || requestUrl.href.includes('fonts.googleapis')) {
              return caches.match(event.request).then(function(cached) {
                if (cached) return cached;
                // إرجاع استجابة فارغة كحل أخير
                return new Response('', {
                  status: 200,
                  statusText: 'OK'
                });
              });
            }
            
            // لأي طلب آخر فشل
            return new Response('Offline - Resource not available', {
              status: 503,
              statusText: 'Service Unavailable'
            });
          });
      })
  );
});

// Handle messages from the main app
self.addEventListener('message', function(event) {
  if (event.data) {
    switch(event.data.type) {
      case 'SKIP_WAITING':
        self.skipWaiting();
        break;
      case 'CACHE_EXTERNAL':
        // طلب تخزين موارد خارجية إضافية
        caches.open(CACHE_NAME).then(function(cache) {
          if (event.data.urls && Array.isArray(event.data.urls)) {
            event.data.urls.forEach(function(url) {
              fetch(url).then(function(response) {
                if (response.ok) {
                  cache.put(url, response);
                  console.log('[SW] Manually cached:', url);
                }
              }).catch(function(e) {
                console.log('[SW] Failed to cache:', url);
              });
            });
          }
        });
        break;
      case 'GET_CACHE_STATUS':
        // إرجاع حالة الكاش
        caches.open(CACHE_NAME).then(function(cache) {
          cache.keys().then(function(keys) {
            event.source.postMessage({
              type: 'CACHE_STATUS',
              count: keys.length
            });
          });
        });
        break;
    }
  }
});

// Handle background sync
self.addEventListener('sync', function(event) {
  if (event.tag === 'sync-expenses') {
    event.waitUntil(syncExpenses());
  }
});

// Background sync function
function syncExpenses() {
  // This would sync data when connectivity is restored
  return Promise.resolve();
}

// Handle push notifications
self.addEventListener('push', function(event) {
  if (event.data) {
    const data = event.data.json();
    const options = {
      body: data.body || 'لديك إشعار جديد',
      icon: 'icon-192.png',
      badge: 'icon-192.png',
      vibrate: [100, 50, 100],
      data: {
        dateOfArrival: Date.now(),
        primaryKey: data.id
      }
    };

    event.waitUntil(
      self.registration.showNotification(data.title || 'مصاريف العائلة', options)
    );
  }
});

// Handle notification clicks
self.addEventListener('notificationclick', function(event) {
  event.notification.close();
  event.waitUntil(
    clients.openWindow('/')
  );
});
