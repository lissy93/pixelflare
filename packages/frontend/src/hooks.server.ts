import type { Handle } from '@sveltejs/kit';

export const handle: Handle = async ({ event, resolve }) => {
  return resolve(event, {
    filterSerializedResponseHeaders: (name) => {
      // Allow these headers to be serialized when making server-side requests
      return name === 'content-type' || name === 'content-length';
    },
  });
};
