/**
 * Analytics API Routes
 *
 * GET /v1/analytics/usage?days=30 - Get user's overall usage stats
 * GET /v1/analytics/images/:id?days=30 - Get per-image consumption stats
 * GET /v1/analytics/referrers/timeline?days=30 - Get top referrers timeline
 * GET /v1/analytics/countries/timeline?days=30 - Get top countries timeline
 */

import { images } from '@database';
import { eq, inArray } from 'drizzle-orm';
import { ANALYTICS_MAX_DAYS, ANALYTICS_DEFAULT_DAYS, PAGINATION } from '@pixflare/config';
import { NotFoundError, ForbiddenError, ValidationError } from '@/lib/errors';
import { createRouter, requireScopes } from '@/lib/router';
import { getUsageLimitInfo } from '@/lib/usage-limits';
import { authMiddleware } from '@/middleware/auth';
import {
  getUserUsageRoute,
  getImageStatsRoute,
  getImageFlowsRoute,
  getReferrerTimelineRoute,
  getCountryTimelineRoute,
  getUsageLimitsRoute,
} from '@/schemas/analytics';
import {
  getUserUsageStats,
  getImageStats,
  getImageStatsSummaryBatch,
  getImageFlows,
  getReferrerTimeline,
  getCountryTimeline,
} from '@/services/analytics';

export const analyticsRouter = createRouter();

// All analytics routes require authentication
analyticsRouter.use('*', authMiddleware);

// Analytics requires 'read' scope for API keys
analyticsRouter.use('*', requireScopes('read'));

// Note: Rate limiting is handled by global middleware in index.ts
// Analytics endpoints benefit from READ scope 2x multiplier automatically

/**
 * GET /v1/analytics/usage - Get user's overall usage statistics
 */
analyticsRouter.openapi(getUserUsageRoute, async (c) => {
  const auth = c.get('auth');
  const db = c.get('db');
  const {
    days: daysStr,
    offset: offsetStr,
    simple: simpleStr,
    include: includeStr,
  } = c.req.valid('query');

  const isSimpleMode = simpleStr === 'true';
  const maxDays = isSimpleMode ? 10000 : ANALYTICS_MAX_DAYS; // Allow much longer timeframes in simple mode

  const days = daysStr
    ? Math.min(Math.max(parseInt(daysStr, 10), 1), maxDays)
    : ANALYTICS_DEFAULT_DAYS;
  const offset = offsetStr ? Math.max(parseInt(offsetStr, 10), 0) : 0;

  // Parse include parameter: undefined = all, empty string = none, comma-separated = specific sections
  const include =
    includeStr !== undefined
      ? new Set(
          includeStr
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        )
      : undefined;

  const stats = await getUserUsageStats(
    c.env,
    db,
    c.env.DB,
    auth.owner,
    days,
    offset,
    isSimpleMode,
    include
  );

  return c.json(stats, 200);
});

/**
 * GET /v1/analytics/images/:id - Get per-image consumption statistics
 */
analyticsRouter.openapi(getImageStatsRoute, async (c) => {
  const auth = c.get('auth');
  const db = c.get('db');
  const { id: imageIds } = c.req.valid('param');
  const { days: daysStr, offset: offsetStr, fields } = c.req.valid('query');

  const days = daysStr
    ? Math.min(Math.max(parseInt(daysStr, 10), 1), ANALYTICS_MAX_DAYS)
    : ANALYTICS_DEFAULT_DAYS;
  const offset = offsetStr ? Math.max(parseInt(offsetStr, 10), 0) : 0;
  const useSummary = fields === 'summary';

  // Check if comma-separated IDs (batch request)
  if (imageIds.includes(',')) {
    const ids = imageIds
      .split(',')
      .map((id) => id.trim())
      .filter((id) => id.length > 0);

    // Limit batch size to prevent abuse
    if (ids.length > 100) {
      throw new ValidationError('Batch size limited to 100 images');
    }

    // Verify all images belong to authenticated user using Drizzle ORM
    const results = await db
      .select({ id: images.id, owner: images.owner })
      .from(images)
      .where(inArray(images.id, ids));

    // Filter to only user's images, preserving input order
    const ownedSet = new Set(results.filter((r) => r.owner === auth.owner).map((r) => r.id));
    const ownedImageIds = ids.filter((id) => ownedSet.has(id));

    // Summary mode: totals only, mostly from the image rollup (much faster)
    if (useSummary) {
      const stats = await getImageStatsSummaryBatch(
        c.env,
        c.env.DB,
        auth.owner,
        ownedImageIds,
        days,
        offset
      );
      return c.json(stats, 200);
    }

    // Standard mode: full per-image stats in parallel
    const statsPromises = ownedImageIds.map((imageId: string) =>
      getImageStats(c.env, db, c.env.DB, imageId, days, offset)
    );

    const stats = await Promise.all(statsPromises);
    return c.json(stats, 200);
  }

  // Single image request
  const imageId = imageIds;

  // Verify image belongs to authenticated user using Drizzle ORM
  const result = await db
    .select({ owner: images.owner })
    .from(images)
    .where(eq(images.id, imageId))
    .limit(1);

  if (result.length === 0) {
    throw new NotFoundError('Image not found');
  }

  if (result[0].owner !== auth.owner) {
    throw new ForbiddenError('Access denied');
  }

  const stats = await getImageStats(c.env, db, c.env.DB, imageId, days, offset);

  return c.json(stats, 200);
});

/**
 * GET /v1/analytics/flows - Get image request flows for Sankey diagram
 */
analyticsRouter.openapi(getImageFlowsRoute, async (c) => {
  const auth = c.get('auth');
  const { days: daysStr, offset: offsetStr, limit: limitStr } = c.req.valid('query');

  const days = daysStr
    ? Math.min(Math.max(parseInt(daysStr, 10), 1), ANALYTICS_MAX_DAYS)
    : ANALYTICS_DEFAULT_DAYS;
  const offset = offsetStr ? Math.max(parseInt(offsetStr, 10), 0) : 0;
  const limit = limitStr
    ? Math.min(Math.max(parseInt(limitStr, 10), 1), PAGINATION.MAX_LIMIT)
    : PAGINATION.DEFAULT_LIMIT;

  const flows = await getImageFlows(c.env, c.env.DB, auth.owner, days, offset, limit);

  return c.json(flows, 200);
});

/**
 * GET /v1/analytics/referrers/timeline - Get top referrers timeline
 */
analyticsRouter.openapi(getReferrerTimelineRoute, async (c) => {
  const auth = c.get('auth');
  const { days: daysStr, offset: offsetStr, top: topStr, host } = c.req.valid('query');

  const days = daysStr
    ? Math.min(Math.max(parseInt(daysStr, 10), 1), ANALYTICS_MAX_DAYS)
    : ANALYTICS_DEFAULT_DAYS;
  const offset = offsetStr ? Math.max(parseInt(offsetStr, 10), 0) : 0;
  const top = topStr ? Math.min(Math.max(parseInt(topStr, 10), 1), 25) : 25;

  const timeline = await getReferrerTimeline(c.env.DB, auth.owner, days, offset, top, host);

  return c.json(timeline, 200);
});

/**
 * GET /v1/analytics/countries/timeline - Get top countries timeline
 */
analyticsRouter.openapi(getCountryTimelineRoute, async (c) => {
  const auth = c.get('auth');
  const { days: daysStr, offset: offsetStr, top: topStr, country } = c.req.valid('query');

  const days = daysStr
    ? Math.min(Math.max(parseInt(daysStr, 10), 1), ANALYTICS_MAX_DAYS)
    : ANALYTICS_DEFAULT_DAYS;
  const offset = offsetStr ? Math.max(parseInt(offsetStr, 10), 0) : 0;
  const top = topStr ? Math.min(Math.max(parseInt(topStr, 10), 1), 20) : 10;

  const timeline = await getCountryTimeline(c.env.DB, auth.owner, days, offset, top, country);

  return c.json(timeline, 200);
});

/**
 * GET /v1/analytics/usage-limits - Get user's usage limit information
 */
analyticsRouter.openapi(getUsageLimitsRoute, async (c) => {
  const auth = c.get('auth');
  const db = c.get('db');

  const info = await getUsageLimitInfo(c.env, db, c.env.KV_CACHE, auth.owner);

  return c.json(info, 200);
});
