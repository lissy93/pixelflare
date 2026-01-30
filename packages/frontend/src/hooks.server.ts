import type { Handle, HandleServerError } from '@sveltejs/kit';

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
export const handleError: HandleServerError = async ({ error, status, message }) => {
  // Log error server-side for debugging (Cloudflare logs)
  console.error('SSR Error:', {
    status,
    message,
    error: error instanceof Error ? error.message : String(error),
  });

  // Return safe, user-friendly error message
  return {
    message: status === 500 ? 'Something went wrong. Please try again.' : message,
  };
};
