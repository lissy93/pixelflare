/**
 * Service Worker
 *
 * Precaches the build output and static files, then serves them cache-first.
 * Everything else (pages, API, auth, CDN images) is left to the network
 */

import { dev, version } from '$app/env';
import { assets, immutable } from '$app/manifest';
import { self } from '$app/service-worker';

const CACHE = `pixflare-${version}`;

// Manifest paths are relative to the base path, which is also where this worker is served from
const toPathname = ({ path }: { path: string }) => new URL(path, self.location.href).pathname;

// Kit registers the worker in dev too, where caching would just serve stale files
const BUILD = dev ? [] : immutable.map(toPathname);
const STATIC = dev ? [] : assets.map(toPathname);
const PRECACHED = new Set([...BUILD, ...STATIC]);

async function precache() {
  const cache = await caches.open(CACHE);
  const toFetch = [...STATIC];

  // Build files are content hashed so never change, reuse last deploy's copy instead of re-downloading
  for (const path of BUILD) {
    const previous = await caches.match(path);
    if (previous) await cache.put(path, previous);
    else toFetch.push(path);
  }

  await cache.addAll(toFetch);
}

async function deleteOldCaches() {
  for (const key of await caches.keys()) {
    if (key !== CACHE) await caches.delete(key);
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
