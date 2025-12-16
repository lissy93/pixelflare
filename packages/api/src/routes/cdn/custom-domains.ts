/**
 * CDN Custom Domain Handler
 * Handles requests from custom domains and routes them to appropriate image serving
 */

import { images } from '@database';
import { eq } from 'drizzle-orm';
import { VARIANT_PRESETS, DEFAULT_VARIANT, type VariantPreset } from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import { getDb } from '@/lib/db';

interface CustomDomainContext {
  req: { header: (name: string) => string | undefined; url: string };
  env: Env;
  json: (data: unknown, status: number) => Response;
  executionCtx: ExecutionContext;
}

export async function handleCustomDomainRequest(
  c: CustomDomainContext,
  hostname: string,
  pathname: string,
  serveImage: (
    c: CustomDomainContext,
    owner: string,
    album: string,
    filename: string,
    variant: VariantPreset
  ) => Promise<Response>
): Promise<Response | null> {
  if (c.env.ENABLE_CUSTOM_DOMAINS !== 'true') {
    return null;
  }

  const { resolveCustomDomain, parseCustomDomainPath } = await import('@/lib/custom-domain-handler');
  const defaultHosts = [
    c.env.CDN_PUBLIC_HOST,
    c.env.API_HOST.replace('/api', ''),
    c.env.APP_HOST,
  ].filter((h) => h && !h.includes('/'));

  const customDomainResult = await resolveCustomDomain(
    hostname,
    c.env.KV_CACHE,
    c.env.DB,
    defaultHosts
  );

  if (!customDomainResult.isCustomDomain) {
    return null;
  }

  if (!customDomainResult.isActive || !customDomainResult.owner) {
    return c.json(
      {
        code: 'CUSTOM_DOMAIN_NOT_ACTIVE',
        message: 'Custom domain is not verified or active. Please verify your domain in settings.',
      },
      503
    );
  }

  const customPath = parseCustomDomainPath(pathname);

  if (customPath.type === 'invalid') {
    return c.json(
      {
        code: 'INVALID_PATH',
        message: 'Invalid path for custom domain. Use /:id or /:album/:filename',
      },
      404
    );
  }

  if (customPath.type === 'id' && customPath.imageId) {
    const db = getDb(c.env.DB);
    const result = await db.select().from(images).where(eq(images.id, customPath.imageId)).limit(1);

    if (result.length === 0 || result[0].owner !== customDomainResult.owner) {
      return c.json({ code: 'NOT_FOUND', message: 'Image not found' }, 404);
    }

    if (result[0].deleted_at) {
      return c.json({ code: 'GONE', message: 'Image has been deleted' }, 410);
    }

    const requestedVariant = (customPath.variant || DEFAULT_VARIANT) as VariantPreset;

    if (!VARIANT_PRESETS.includes(requestedVariant)) {
      return c.json(
        {
          code: 'INVALID_VARIANT',
          message: 'Invalid variant specified',
          details: { allowed_variants: VARIANT_PRESETS },
        },
        400
      );
    }

    const image = result[0];
    return await serveImage(c, image.owner, image.album_slug, image.filename, requestedVariant);
  }

  if (customPath.type === 'album' && customPath.album && customPath.filename) {
    const requestedVariant = (customPath.variant || DEFAULT_VARIANT) as VariantPreset;

    if (!VARIANT_PRESETS.includes(requestedVariant)) {
      return c.json(
        {
          code: 'INVALID_VARIANT',
          message: 'Invalid variant specified',
          details: { allowed_variants: VARIANT_PRESETS },
        },
        400
      );
    }

    return await serveImage(c, customDomainResult.owner, customPath.album, customPath.filename, requestedVariant);
  }

  return null;
}
