/**
 * CDN Route Handlers
 * OpenAPI route handlers that delegate to core serving functions
 */

import { images } from '@database';
import type { RouteHandler } from '@hono/zod-openapi';
import { eq } from 'drizzle-orm';
import { DEFAULT_VARIANT, type VariantPreset, parseCustomTransformParams } from '@pixflare/config';
import { extractRequestedFormat } from '@pixflare/shared';
import type { Env } from '@pixflare/shared/types';
import { getDb } from '@/lib/db';
import type {
  serveImageOriginalRoute,
  serveImageVariantRoute,
  serveImageByIdRoute,
  serveImageVariantByIdRoute,
} from '@/schemas/cdn';
import { serveImage } from './core-serving';
import { serveImageWithCustomTransform } from './custom-transforms';

export const handleServeImageOriginal: RouteHandler<
  typeof serveImageOriginalRoute,
  { Bindings: Env }
> = async (c) => {
  const { owner, album, filename } = c.req.valid('param');

  const url = new URL(c.req.url);
  const searchParamsObj = Object.fromEntries(url.searchParams.entries());
  const customParams = parseCustomTransformParams(searchParamsObj);

  if (customParams) {
    // For custom transforms, extract format from filename for the transform
    const { requestedFormat } = extractRequestedFormat(filename);
    return await serveImageWithCustomTransform(
      c,
      owner,
      album,
      filename,
      customParams,
      requestedFormat
    );
  }

  // Let serveImage and lookupImageByPath handle format extraction
  // to properly detect exact filename matches vs format conversion requests
  return await serveImage(c, owner, album, filename, DEFAULT_VARIANT, null);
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
    // For custom transforms, extract format from filename for the transform
    const { requestedFormat } = extractRequestedFormat(filename);
    return await serveImageWithCustomTransform(
      c,
      owner,
      album,
      filename,
      customParams,
      requestedFormat
    );
  }

  // Let serveImage and lookupImageByPath handle format extraction
  // to properly detect exact filename matches vs format conversion requests
  return await serveImage(c, owner, album, filename, variant as VariantPreset, null);
};

export const handleServeImageById: RouteHandler<
  typeof serveImageByIdRoute,
  { Bindings: Env }
> = async (c) => {
  const { id } = c.req.valid('param');

  // Extract requested format from ID (e.g., "abc123.webp" -> "abc123" + format "webp")
  const { baseFilename: cleanId, requestedFormat } = extractRequestedFormat(id);

  const db = getDb(c.env.DB);
  const result = await db.select().from(images).where(eq(images.id, cleanId)).limit(1);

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
      customParams,
      requestedFormat
    );
  }

  return await serveImage(
    c,
    image.owner,
    image.album_slug,
    image.filename,
    DEFAULT_VARIANT,
    requestedFormat
  );
};

export const handleServeImageVariantById: RouteHandler<
  typeof serveImageVariantByIdRoute,
  { Bindings: Env }
> = async (c) => {
  const { id, variant } = c.req.valid('param');

  // Extract requested format from ID (e.g., "abc123.webp" -> "abc123" + format "webp")
  const { baseFilename: cleanId, requestedFormat } = extractRequestedFormat(id);

  const db = getDb(c.env.DB);
  const result = await db.select().from(images).where(eq(images.id, cleanId)).limit(1);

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
      customParams,
      requestedFormat
    );
  }

  return await serveImage(
    c,
    image.owner,
    image.album_slug,
    image.filename,
    variant as VariantPreset,
    requestedFormat
  );
};
