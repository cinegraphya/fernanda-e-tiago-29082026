/* ═══════════════════════════════════════════════════════════════════
   Cinegraphya — Service Worker (Fernanda & Tiago)
   Página: rede primeiro (versões novas aparecem logo)
   Assets locais: cache primeiro · YouTube / fotos / galeria: sempre rede
   ═══════════════════════════════════════════════════════════════════ */

const PREFIX      = 'cinegraphya-ft-';
const CACHE_NAME  = PREFIX + 'v3';
const CACHE_FONTS = PREFIX + 'fonts-v1';

const PRECACHE = [
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './favicon.png',
];

self.addEventListener('install', function(e) {
  e.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      return cache.addAll(PRECACHE);
    }).then(function() {
      return self.skipWaiting();
    })
  );
});

/* Limpa só os caches deste casal (o domínio é compartilhado com outros streamings)
   (o cache antigo 'cinegraphya-v2' é compartilhado com outros casais: não apagar) */
self.addEventListener('activate', function(e) {
  e.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(
        keys
          .filter(function(k) { return k.indexOf(PREFIX) === 0 && k !== CACHE_NAME && k !== CACHE_FONTS; })
          .map(function(k)    { return caches.delete(k); })
      );
    }).then(function() {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function(e) {
  var req = e.request;
  var url = req.url;
  if (req.method !== 'GET') return;

  /* Externos dinâmicos: sempre rede (YouTube, fotos do Google, galeria) */
  if (url.includes('youtube.com') || url.includes('googleapis.com') || url.includes('ytimg.com') ||
      url.includes('accounts.google.com') || url.includes('googleusercontent.com') ||
      url.includes('workers.dev') || url.includes('weduploader.com') ||
      url.includes('galeria.cinegraphya.com.br')) {
    if (!url.includes('fonts.googleapis.com')) return;
  }

  /* Google Fonts: Cache First */
  if (url.includes('fonts.gstatic.com') || url.includes('fonts.googleapis.com')) {
    e.respondWith(
      caches.open(CACHE_FONTS).then(function(cache) {
        return cache.match(req).then(function(cached) {
          if (cached) return cached;
          return fetch(req).then(function(res) {
            cache.put(req, res.clone());
            return res;
          });
        });
      })
    );
    return;
  }

  /* Navegação (a página em si): rede primeiro, cache só se estiver offline */
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function(res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function(c) { c.put('./index.html', copy); });
        }
        return res;
      }).catch(function() {
        return caches.match('./index.html');
      })
    );
    return;
  }

  /* Assets locais: Cache First com fallback */
  e.respondWith(
    caches.match(req).then(function(cached) {
      if (cached) return cached;
      return fetch(req).then(function(res) {
        if (res && res.status === 200 && res.type !== 'opaque') {
          var toCache = res.clone();
          caches.open(CACHE_NAME).then(function(c) { c.put(req, toCache); });
        }
        return res;
      });
    })
  );
});
