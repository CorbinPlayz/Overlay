/* Minimal service worker so the browser offers "Install". It never caches anything, so updates always arrive fresh. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
