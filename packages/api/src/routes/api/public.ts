/**
 * Pixelflare CDN - Public Profile API Router
 *
 * Public (unauthenticated) profile endpoints with OpenAPI documentation
 */

import { RATE_LIMIT_PUBLIC_ENDPOINT, RATE_LIMIT_PUBLIC_ENDPOINT_WINDOW_MS } from '@pixflare/config';
import { createRouter } from '@/lib/router';
import { createRateLimitMiddleware } from '@/middleware/rate-limiter';
import {
  getPublicProfileRoute,
  listPublicAlbumsRoute,
  getPublicAlbumRoute,
  listPublicImagesRoute,
  getPublicImageRoute,
} from '@/schemas/public';
import {
  getPublicProfile,
  listPublicAlbums,
  getPublicAlbum,
  listPublicImages,
  getPublicImage,
} from '@/services/public-profile';

export const publicRouter = createRouter();

// NOTE: No authentication middleware - these endpoints are public
// Rate limiting applied to prevent abuse and enumeration attacks
publicRouter.use(
  '*',
  createRateLimitMiddleware({
    limit: RATE_LIMIT_PUBLIC_ENDPOINT,
    windowMs: RATE_LIMIT_PUBLIC_ENDPOINT_WINDOW_MS,
    keyPrefix: 'ratelimit:public',
  })
);

/**
 * GET /public/users/:owner - Get public profile
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
publicRouter.openapi(getPublicProfileRoute, async (c) => {
  const { owner } = c.req.valid('param');
  const db = c.env.DB;

  const profile = await getPublicProfile(db, owner);

  return c.json(profile);
});

/**
 * GET /public/users/:owner/albums - List public albums
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
publicRouter.openapi(listPublicAlbumsRoute, async (c) => {
  const { owner } = c.req.valid('param');
  const { limit, cursor } = c.req.valid('query');
  const db = c.env.DB;

  const albums = await listPublicAlbums(db, owner, { limit, cursor });

  return c.json(albums);
});

/**
 * GET /public/users/:owner/albums/:slug - Get public album
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
publicRouter.openapi(getPublicAlbumRoute, async (c) => {
  const { owner, slug } = c.req.valid('param');
  const { limit, cursor } = c.req.valid('query');
  const db = c.env.DB;

  const result = await getPublicAlbum(db, owner, slug, { limit, cursor }, c.env.CDN_PUBLIC_HOST);

  return c.json(result);
});

/**
 * GET /public/users/:owner/images - List public images
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
publicRouter.openapi(listPublicImagesRoute, async (c) => {
  const { owner } = c.req.valid('param');
  const { limit, cursor } = c.req.valid('query');
  const db = c.env.DB;

  const images = await listPublicImages(db, owner, { limit, cursor }, c.env.CDN_PUBLIC_HOST);

  return c.json(images);
});

/**
 * GET /public/users/:owner/albums/:slug/images/:filename - Get public image
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
publicRouter.openapi(getPublicImageRoute, async (c) => {
  const { owner, slug, filename } = c.req.valid('param');
  const db = c.env.DB;

  const result = await getPublicImage(db, owner, slug, filename, c.env.CDN_PUBLIC_HOST);

  return c.json(result);
});
