// MEERASH CHESS V6 - Production Service Worker
// Caches static application shell & 3D assets while strictly bypassing /api/* and Firestore/Auth streams.

const CACHE_NAME = 'meerash-chess-v48';
const CORE_ASSETS = [
  '/',
  '/index.html',
  '/style.css',
  '/ftech_v3.css',
  '/chess_engine.js',
  '/firebase_services.js',
  '/multiplayer.js',
  '/ftech_v2_system.js',
  '/ftech_v3_ui.js',
  '/ftech_social.js',
  '/chess_3d.js',
  '/wizardChessEngine.js',
  '/visualMaxChessEngine.js',
  '/audio_engine.js',
  '/manifest.json',
  '/icon.svg',
  '/icon-maskable.svg'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
          return null;
        })
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Never intercept API endpoints, Firebase Auth/Firestore streams, or cross-origin requests
  if (
    url.pathname.startsWith('/api/') ||
    url.hostname.includes('googleapis.com') ||
    url.hostname.includes('firebaseio.com') ||
    url.hostname.includes('firebaseapp.com') ||
    url.origin !== self.location.origin
  ) {
    return;
  }

  // Network-first for HTML navigation, Stale-While-Revalidate for static JS/CSS/3D assets
  if (req.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('.html')) {
    event.respondWith(
      fetch(req)
        .then((networkRes) => {
          const clone = networkRes.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
          return networkRes;
        })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req)
        .then((networkRes) => {
          if (networkRes && networkRes.status === 200) {
            const clone = networkRes.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
          }
          return networkRes;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
