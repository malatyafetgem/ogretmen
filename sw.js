importScripts('./version.js');

const CACHE_NAME = 'ogretmen-bilgi-' + APP_VERSION;
const BASE_PATH = new URL(self.registration.scope).pathname.replace(/\/?$/, '/');
const APP_FILES = [
  '',
  'index.html',
  'version.js',
  'teacher-style.css',
  'teacher-theme.css',
  'teacher-core.js',
  'teacher-firebase-config.js',
  'teacher-ui.js',
  'teacher-teachers.js',
  'teacher-classes.js',
  'teacher-schedule.js',
  'teacher-duty.js',
  'teacher-settings.js',
  'teacher-print.js',
  'manifest.json',
  'icon.png',
  'sw.js'
];
const appPath = file => BASE_PATH + file;
// index.html bu dosyaları ?v=<sürüm> ile yükler; önbelleğe de aynı adreslerle alınır
const VERSIONED = file => /\.(js|css)$/.test(file) && file !== 'version.js' && file !== 'sw.js';
const ASSETS = APP_FILES.map(file => appPath(VERSIONED(file) ? file + '?v=' + encodeURIComponent(APP_VERSION) : file));
const NETWORK_TIMEOUT = 3000;
const INDEX_URL = appPath('index.html');

function isAppAsset(url) {
  if (!url.pathname.startsWith(BASE_PATH)) return false;
  const name = url.pathname.slice(BASE_PATH.length).split('/').pop() || '';
  return APP_FILES.includes(name);
}

function safeCachePut(cache, request, response) {
  const url = new URL(typeof request === 'string' ? request : request.url, self.location.href);
  if (url.origin !== self.location.origin || !response || !response.ok || response.type === 'opaque') return Promise.resolve();
  return cache.put(request, response).catch(() => {});
}

// Ağı en fazla ms kadar bekler; yavaşsa önbelleğe düşülür (açılış ağ yüzünden takılmasın)
function fetchWithTimeout(request, options, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    fetch(request, options).then(
      response => { clearTimeout(timer); resolve(response); },
      error => { clearTimeout(timer); reject(error); }
    );
  });
}

function precache(cache) {
  return cache.addAll(ASSETS.map(asset => new Request(asset, { cache: 'reload' }))).catch(() => {});
}

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(precache).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith('ogretmen-bilgi-') && key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  if (event.request.mode === 'navigate' || url.pathname === BASE_PATH || url.pathname === INDEX_URL) {
    event.respondWith(
      fetchWithTimeout(event.request, undefined, NETWORK_TIMEOUT).then(response => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => safeCachePut(cache, INDEX_URL, copy));
        return response;
      }).catch(() => caches.match(INDEX_URL, { ignoreSearch: true }).then(hit => hit || fetch(event.request)))
    );
    return;
  }

  if (isAppAsset(url)) {
    // Sürüm numaralı (?v=) dosyalar o sürüm için değişmez: önce önbellek, ağa gerek yok.
    // Sürüm her değişiklikte artırıldığı için yeni sürüm yeni adres = önbellekte yok = ağdan gelir.
    if (url.searchParams.has('v')) {
      event.respondWith(
        caches.match(event.request).then(hit => hit || fetch(event.request).then(response => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => safeCachePut(cache, event.request, copy));
          return response;
        }))
      );
      return;
    }
    // Sürümsüz dosyalar (version.js, manifest, simge): taze olsun diye ağ öncelikli, yavaşsa önbellek
    event.respondWith(
      fetchWithTimeout(event.request, { cache: 'no-store' }, NETWORK_TIMEOUT).then(response => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => safeCachePut(cache, event.request, copy));
        return response;
      }).catch(() => caches.match(event.request, { ignoreSearch: true }).then(hit => hit || fetch(event.request)))
    );
    return;
  }

  event.respondWith(caches.match(event.request, { ignoreSearch: true }).then(response => response || fetch(event.request)));
});
