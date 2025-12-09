/**
 * Gateway Worker
 *
 * Routes all requests from pixelflare.cc to the appropriate backend:
 * - /api/*           -> API Worker (via service binding)
 * - /i/:id           -> Short URL (API Worker CDN)
 * - /docs/*          -> Docs Pages project
 * - /{user}/{album}/* -> CDN (API Worker)
 * - /*               -> Frontend Pages project
 */

interface Env {
  API_WORKER: Fetcher;
  FRONTEND_HOST: string; // e.g., "pixflare-frontend.pages.dev"
  DOCS_HOST: string; // e.g., "pixflare-docs.pages.dev"
  ENVIRONMENT: string;
}

// Known frontend routes that should NOT be treated as CDN paths
const RESERVED_PATHS = new Set([
  'app',
  'docs',
  'api',
  'i',
  'auth',
  'health',
  '_app',
  '_auth-check',
  '_gateway',
  'favicon.ico',
  'robots.txt',
  'sitemap.xml',
  '.well-known',
]);

/**
 * Determine if a path looks like a CDN image request
 * Pattern: /{user}/{album}/{filename} or /{user}/{album}/{filename}/{variant}
 */
function isCdnPath(pathname: string): boolean {
  const segments = pathname.split('/').filter(Boolean);

  // Must have 3-4 segments: user/album/filename or user/album/filename/variant
  if (segments.length < 3 || segments.length > 4) {
    return false;
  }

  // First segment must not be a reserved path
  if (RESERVED_PATHS.has(segments[0])) {
    return false;
  }

  // Basic validation: user and album should look like slugs (no dots)
  const [user, album] = segments;
  if (user.includes('.') || album.includes('.')) {
    return false;
  }

  return true;
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    // Health check for the gateway itself
    if (path === '/_gateway/health') {
      return new Response(JSON.stringify({ status: 'ok', service: 'gateway' }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // /_auth-check -> API Worker (auth verification endpoint)
    if (path === '/_auth-check') {
      return env.API_WORKER.fetch(request);
    }

    // /health -> API Worker (health check endpoint)
    if (path === '/health') {
      return env.API_WORKER.fetch(request);
    }

    // /auth/* -> API Worker (Auth.js endpoints)
    if (path.startsWith('/auth/')) {
      return env.API_WORKER.fetch(request);
    }

    // /api/* -> API Worker (strip /api prefix)
    if (path.startsWith('/api/') || path === '/api') {
      const apiPath = path === '/api' ? '/' : path.slice(4); // Remove /api
      const apiUrl = new URL(apiPath + url.search, url.origin);
      const apiRequest = new Request(apiUrl, request);
      return env.API_WORKER.fetch(apiRequest);
    }

    // /docs/* -> Docs Pages
    if (path.startsWith('/docs/') || path === '/docs') {
      const docsPath = path === '/docs' ? '/' : path.slice(5); // Remove /docs
      const docsUrl = `https://${env.DOCS_HOST}${docsPath}${url.search}`;
      const response = await fetch(docsUrl, {
        method: request.method,
        headers: request.headers,
      });

      // Clone response to modify headers
      const newResponse = new Response(response.body, response);
      // Preserve caching from Pages
      return newResponse;
    }

    // /i/:id -> Short URL redirect (rewrite to /:id and pass to API Worker)
    if (path.startsWith('/i/')) {
      const imageId = path.slice(3); // Remove /i/
      const shortUrl = new URL(`/${imageId}${url.search}`, url.origin);
      const shortRequest = new Request(shortUrl, request);
      return env.API_WORKER.fetch(shortRequest);
    }

    // /{user}/{album}/{filename} -> CDN (API Worker)
    if (isCdnPath(path)) {
      // Pass through to API worker which handles CDN routes
      return env.API_WORKER.fetch(request);
    }

    // Everything else -> Frontend Pages
    const frontendUrl = `https://${env.FRONTEND_HOST}${path}${url.search}`;
    const response = await fetch(frontendUrl, {
      method: request.method,
      headers: request.headers,
      body: request.method !== 'GET' && request.method !== 'HEAD' ? request.body : undefined,
    });

    return response;
  },
};
