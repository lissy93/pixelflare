/**
 * Service Worker
 *
 * Precaches build and static files and serves them cache-first, everything else hits the network
 */

import { dev, version } from '$app/env';
import { assets, immutable } from '$app/manifest';
import { self } from '$app/service-worker';

const PREFIX = 'pixflare-';
const CACHE = `${PREFIX}${version}`;
const LEGACY_CACHE = `workbox-precache-v2-${self.registration.scope}`;

// Manifest paths are relative to where the worker is served
const toPathname = ({ path }: { path: string }) => new URL(path, self.location.href).pathname;

// Kit registers us in dev too, don't cache there
const BUILD = dev ? [] : immutable.map(toPathname);
const STATIC = dev ? [] : assets.map(toPathname);
const PRECACHED = new Set([...BUILD, ...STATIC]);

async function precache() {
  const cache = await caches.open(CACHE);
  const toFetch = [...STATIC];

  // Hashed build files never change, so reuse the last deploy's copies
  for (const path of BUILD) {
    const previous = await caches.match(path);
    if (previous) await cache.put(path, previous);
    else toFetch.push(path);
  }

  await cache.addAll(toFetch);
}

// Cache storage is shared with the /docs worker, so only clear our own
async function deleteOldCaches() {
  for (const key of await caches.keys()) {
    const ours = key.startsWith(PREFIX) || key === LEGACY_CACHE;
    if (ours && key !== CACHE) await caches.delete(key);
  }
}

async function cacheFirst(request: Request, path: string) {
  const cached = await (await caches.open(CACHE)).match(path);
  return cached ?? fetch(request);
}

self.addEventListener('install', (event) => event.waitUntil(precache()));

self.addEventListener('activate', (event) => event.waitUntil(deleteOldCaches()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  const isPrecached = url.origin === self.location.origin && PRECACHED.has(url.pathname);

  if (request.method === 'GET' && isPrecached) event.respondWith(cacheFirst(request, url.pathname));
});
