/* CK My Apps — scoped installable web app. */
'use strict';
const SCOPE = new URL(self.registration.scope);
const CACHE_PREFIX = "ckmyapps-pwa-cops-and-robbers-" + SCOPE.pathname + ':';
const CACHE = CACHE_PREFIX + "v2-6e68f1f29bdf";
const SHELL = new URL('index.html', SCOPE).href;
const STATIC = new Set(["index.html","manifest.webmanifest","favicon.ico","icons/favicon-32.png","icons/apple-touch-152.png","icons/apple-touch-167.png","icons/apple-touch-180.png","icons/app-192.png","icons/app-512.png","icons/maskable-512.png","style.css","ckmyapps-logo.png","menu-scene.webp","manhattan.js","engine.js","art.js","i18n.js","sound.js","drive-input.js","game.js"].map(p => new URL(p, SCOPE).href));
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE)
    .then(cache => cache.addAll([...STATIC].map(url => new Request(url, {cache: 'reload'}))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('Authorization') || request.headers.has('Range')) return;
  const url = new URL(request.url);
  if (url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return;
  const navigation = request.mode === 'navigate' &&
    (url.pathname === SCOPE.pathname || url.pathname === SCOPE.pathname + 'index.html');
  if (!navigation && !STATIC.has(url.href)) return;
  const key = navigation ? SHELL : url.href;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE).catch(() => null);
    try {
      const response = await fetch(request, {cache: 'no-cache'});
      // Query-bearing launch links (for example online invites) are never persisted.
      if (cache && !url.search && response.ok && !response.redirected && response.type !== 'opaque' &&
          !/no-store|private/i.test(response.headers.get('Cache-Control') || '')) {
        try { await cache.put(key, response.clone()); } catch (_) {}
      }
      return response;
    } catch (_) {
      return (cache && await cache.match(key)) || Response.error();
    }
  })());
});
