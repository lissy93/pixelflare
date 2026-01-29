/**
 * CDN Route Handlers
 * OpenAPI route handlers that delegate to core serving functions
 */

import { images } from '@database';
import type { RouteHandler } from '@hono/zod-openapi';
import { eq } from 'drizzle-orm';
import { DEFAULT_VARIANT, type VariantPreset, parseCustomTransformParams } from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import { serveImage } from './core-serving';
import { serveImageWithCustomTransform } from './custom-transforms';
import { getDb } from '@/lib/db';
import type {
  serveImageOriginalRoute,
  serveImageVariantRoute,
  serveImageByIdRoute,
  serveImageVariantByIdRoute,
} from '@/schemas/cdn';

export const handleServeImageOriginal: RouteHandler<
  typeof serveImageOriginalRoute,
  { Bindings: Env }
> = async (c) => {
  const { owner, album, filename } = c.req.valid('param');

  const url = new URL(c.req.url);
  const searchParamsObj = Object.fromEntries(url.searchParams.entries());
  const customParams = parseCustomTransformParams(searchParamsObj);

  if (customParams) {
    return await serveImageWithCustomTransform(c, owner, album, filename, customParams);
  }

  return await serveImage(c, owner, album, filename, DEFAULT_VARIANT);
};

export const handleServeImageVariant: RouteHandler<
  typeof serveImageVariantRoute,
  { Bindings: Env }
> = async (c) => {
  const { owner, album, filename, variant } = c.req.valid('param');

  const url = new URL(c.req.url);
  const searchParamsObj = Object.fromEntries(url.searchParams.entries());
  const customParams = parseCustomTransformParams(searchParamsObj);

  if (customParams) {
    return await serveImageWithCustomTransform(c, owner, album, filename, customParams);
  }

  return await serveImage(c, owner, album, filename, variant as VariantPreset);
};

export const handleServeImageById: RouteHandler<
  typeof serveImageByIdRoute,
  { Bindings: Env }
> = async (c) => {
  const { id } = c.req.valid('param');
  const db = getDb(c.env.DB);

  const result = await db.select().from(images).where(eq(images.id, id)).limit(1);

  if (result.length === 0) {
    return c.json({ code: 'NOT_FOUND', message: 'Image not found' }, 404);
  }

  const image = result[0];

  if (image.deleted_at) {
    return c.json({ code: 'GONE', message: 'Image has been deleted' }, 410);
  }

  const url = new URL(c.req.url);
  const searchParamsObj = Object.fromEntries(url.searchParams.entries());
  const customParams = parseCustomTransformParams(searchParamsObj);

  if (customParams) {
    return await serveImageWithCustomTransform(
      c,
      image.owner,
      image.album_slug,
      image.filename,
      customParams
    );
  }

  return await serveImage(c, image.owner, image.album_slug, image.filename, DEFAULT_VARIANT);
};

export const handleServeImageVariantById: RouteHandler<
  typeof serveImageVariantByIdRoute,
  { Bindings: Env }
> = async (c) => {
  const { id, variant } = c.req.valid('param');
  const db = getDb(c.env.DB);

  const result = await db.select().from(images).where(eq(images.id, id)).limit(1);

  if (result.length === 0) {
    return c.json({ code: 'NOT_FOUND', message: 'Image not found' }, 404);
  }

  const image = result[0];

  if (image.deleted_at) {
    return c.json({ code: 'GONE', message: 'Image has been deleted' }, 410);
  }

  const url = new URL(c.req.url);
  const searchParamsObj = Object.fromEntries(url.searchParams.entries());
  const customParams = parseCustomTransformParams(searchParamsObj);

  if (customParams) {
    return await serveImageWithCustomTransform(
      c,
      image.owner,
      image.album_slug,
      image.filename,
      customParams
    );
  }

  return await serveImage(
    c,
    image.owner,
    image.album_slug,
    image.filename,
    variant as VariantPreset
  );
};
