/**
 * Status API Routes
 *
 * GET /v1/status - Public system status and dependency health
 * GET /v1/status/detailed - Detailed status (authenticated)
 * GET /v1/status/stats - Public global statistics
 */

import type { Env, StatusResponse, DetailedStatusResponse } from '@pixflare/shared/types';
import { getVersion, getEnvironment, getCommit, getBundleSha, getDeploymentInfo } from '@/lib/env';
import { createRouter } from '@/lib/router';
import {
  checkDependencyHealth,
  getFeatureFlags,
  getLatestMigration,
  getResourceCounts,
  getScheduledJobsInfo,
  getBindingInfo,
  getOverallStatus,
} from '@/lib/status';
import { getStatsRoute, statsRouteHandler } from '@/routes/api/status-stats';
import { getStatusRoute, getDetailedStatusRoute } from '@/schemas/status';

export const statusRouter = createRouter();

/** Shared by both status handlers */
function getAppInfo(env: Env): StatusResponse['app'] {
  return {
    name: 'Pixelflare API',
    version: getVersion(env),
    environment: getEnvironment(env),
    commit: getCommit(env),
    bundle_sha256: getBundleSha(env),
  };
}

/**
 * GET /v1/status - Public system status
 * No authentication required
 */
statusRouter.openapi(getStatusRoute, async (c) => {
  const env = c.env;
  const db = c.get('db');

  // Check dependency health
  const dependencies = await checkDependencyHealth(env, db);

  // Determine overall status
  const status = getOverallStatus(dependencies);

  // Get feature flags
  const features = getFeatureFlags(env);

  const response: StatusResponse = {
    status,
    timestamp: new Date().toISOString(),
    app: getAppInfo(env),
    features,
    dependencies,
  };

  return c.json(response, 200);
});

/**
 * GET /v1/status/detailed - Detailed system status
 * Requires authentication
 */
statusRouter.openapi(getDetailedStatusRoute, async (c) => {
  const auth = c.get('auth');
  if (!auth?.owner) {
    return c.json({ code: 'UNAUTHORIZED', message: 'Not authenticated' }, 401);
  }

  const env = c.env;
  const db = c.get('db');

  // Get all basic status info (same as public endpoint)
  const dependencies = await checkDependencyHealth(env, db);
  const status = getOverallStatus(dependencies);
  const features = getFeatureFlags(env);

  // Get detailed system info (authenticated only)
  const [migrationVersion, resourceCounts] = await Promise.all([
    getLatestMigration(env.DB),
    getResourceCounts(db),
  ]);

  const scheduledJobs = getScheduledJobsInfo(env);
  const bindings = getBindingInfo(env);

  // Get request metadata
  const cf = c.req.raw.cf;
  const requestId = c.req.header('cf-ray') || 'unknown';

  const response: DetailedStatusResponse = {
    status,
    timestamp: new Date().toISOString(),
    app: getAppInfo(env),
    features,
    dependencies,
    deployment: getDeploymentInfo(env),
    system: {
      migration_version: migrationVersion,
      resource_counts: resourceCounts,
      scheduled_jobs: scheduledJobs,
      bindings,
    },
    request: {
      colo: (cf?.colo as string) || 'unknown',
      country: (cf?.country as string) || 'unknown',
      request_id: requestId,
      asn: cf?.asn?.toString(),
      asOrganization: cf?.asOrganization as string | undefined,
      httpProtocol: cf?.httpProtocol as string | undefined,
      tlsVersion: cf?.tlsVersion as string | undefined,
    },
  };

  return c.json(response, 200);
});

/**
 * GET /v1/status/stats - Public global statistics
 * No authentication required, cached for 1 hour
 */
statusRouter.openapi(getStatsRoute, statsRouteHandler);
