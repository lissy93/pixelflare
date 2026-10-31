import type { Handle, HandleServerError } from '@sveltejs/kit/hooks';

export const handle: Handle = async ({ event, resolve }) => {
  const response = await resolve(event, {
    filterSerializedResponseHeaders: (name) => {
      // Allow these headers to be serialized when making server-side requests
      return name === 'content-type' || name === 'content-length';
    },
  });

  // Disable caching for authenticated HTML pages
  // Static assets (JS/CSS/images) remain cacheable for performance
  if (
    event.url.pathname.startsWith('/app') &&
    response.headers.get('content-type')?.includes('text/html')
  ) {
    response.headers.set('Cache-Control', 'private, no-store');
  }

  return response;
};

/**
 * Global error handler for SSR errors
 * Ensures sensitive error details never leak to clients
 */
export const handleError: HandleServerError = ({ kind, error }) => {
  // Kit 3 routes our own error(...) calls through here too, they're already safe and not worth logging
  if (kind === 'app') return error;

  // Log error server-side for debugging (Cloudflare logs)
  console.error('SSR Error:', {
    kind,
    error: error instanceof Error ? error.message : error,
  });

  // Framework errors (404s etc) already carry a safe message, anything unexpected stays generic
  return kind === 'unknown' ? { message: 'Something went wrong. Please try again.' } : error;
};
