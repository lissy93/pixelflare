/**
 * Pixelflare CDN - Custom Domain API Router
 *
 * Custom domain management endpoints with OpenAPI documentation
 */

import type { CreateCustomDomainRequest } from '@pixflare/shared/types';
import {
  ForbiddenError,
  NotFoundError,
  ServiceUnavailableError,
  ValidationError,
} from '@/lib/errors';
import { canAccessPremiumFeature, getPremiumFeatureErrorMessage } from '@/lib/feature-access';
import { createLogger } from '@/lib/logger';
import { createRouter, requireScopesByMethod } from '@/lib/router';
import {
  getCustomDomainRoute,
  createCustomDomainRoute,
  deleteCustomDomainRoute,
  verifyCustomDomainRoute,
} from '@/schemas/custom-domain';
import {
  createCustomHostname,
  deleteCustomHostname,
} from '@/services/custom-domains/cloudflare-api';
import {
  getCustomDomain,
  createCustomDomain,
  deleteCustomDomain,
  getCustomDomainCount,
} from '@/services/custom-domains/queries';
import { validateHostname, normalizeHostname } from '@/services/custom-domains/validation';
import {
  updateVerificationStatus,
  queueVerificationCheck,
  invalidateHostnameCache,
} from '@/services/custom-domains/verification';

export const customDomainRouter = createRouter();

const logger = createLogger({ service: 'custom-domain-api' });

customDomainRouter.use('*', requireScopesByMethod());

/**
 * GET /custom-domain - Get user's custom domain
 */
// @ts-expect-error - OpenAPI type mismatch with error responses
customDomainRouter.openapi(getCustomDomainRoute, async (c) => {
  if (c.env.ENABLE_CUSTOM_DOMAINS !== 'true') {
    throw new ServiceUnavailableError('Custom domains feature is not enabled');
  }

  const auth = c.get('auth');
  const db = c.get('db');

  const domain = await getCustomDomain(db, auth.owner);
  if (!domain) {
    throw new NotFoundError('No custom domain configured');
  }

  return c.json(domain);
});

/**
 * POST /custom-domain - Add or update custom domain
 */
customDomainRouter.openapi(createCustomDomainRoute, async (c) => {
  const auth = c.get('auth');
  const db = c.get('db');
  const body = c.req.valid('json') as CreateCustomDomainRequest;

  if (c.env.ENABLE_CUSTOM_DOMAINS !== 'true') {
    throw new ServiceUnavailableError('Custom domains feature is not enabled');
  }

  // Enforce plan tier - custom domains only available on paid plans (when billing is enabled)
  const { users } = await import('@database');
  const { eq } = await import('drizzle-orm');
  const user = await db
    .select({ plan_tier: users.plan_tier })
    .from(users)
    .where(eq(users.owner, auth.owner))
    .get();

  if (!user || !canAccessPremiumFeature(user.plan_tier, c.env)) {
    throw new ForbiddenError(getPremiumFeatureErrorMessage('Custom domains'));
  }

  // Check if credentials are actually configured (not just placeholder values)
  const hasValidCredentials =
    c.env.CLOUDFLARE_ZONE_ID && c.env.CLOUDFLARE_API_TOKEN && c.env.CUSTOM_DOMAIN_FALLBACK_CNAME;

  if (!hasValidCredentials) {
    logger.error('Custom domains not properly configured', {
      hasZoneId: !!c.env.CLOUDFLARE_ZONE_ID,
      hasApiToken: !!c.env.CLOUDFLARE_API_TOKEN,
      hasFallback: !!c.env.CUSTOM_DOMAIN_FALLBACK_CNAME,
    });
    throw new ServiceUnavailableError(
      'Custom domains feature requires valid Cloudflare credentials. ' +
        'Please configure CLOUDFLARE_ZONE_ID and CLOUDFLARE_API_TOKEN in wrangler.toml'
    );
  }

  const hostname = normalizeHostname(body.hostname);

  const existing = await getCustomDomain(db, auth.owner);
  const isUpdate = !!existing;

  if (existing && existing.hostname === hostname) {
    logger.info('Custom domain already configured with same hostname', {
      owner: auth.owner,
      hostname,
    });
    return c.json(existing, isUpdate ? 200 : 201);
  }

  if (!isUpdate) {
    const { MAX_CUSTOM_DOMAINS, ERROR_MESSAGES } = await import('@pixflare/config');
    const totalDomains = await getCustomDomainCount(db);

    if (totalDomains >= MAX_CUSTOM_DOMAINS) {
      logger.warn('Instance custom domain limit reached', {
        totalDomains,
        limit: MAX_CUSTOM_DOMAINS,
        requestedBy: auth.owner,
      });
      throw new ValidationError(ERROR_MESSAGES.INSTANCE_LIMIT_REACHED);
    }
  }

  await validateHostname(db, hostname);

  if (existing) {
    const { customDomains: customDomainsTable } = await import('@database');
    const existingRow = await db
      .select({ cf_id: customDomainsTable.cf_id })
      .from(customDomainsTable)
      .where(eq(customDomainsTable.owner, auth.owner))
      .get();

    if (existingRow?.cf_id) {
      await deleteCustomHostname(
        c.env.CLOUDFLARE_ZONE_ID!,
        c.env.CLOUDFLARE_API_TOKEN!,
        existingRow.cf_id
      );
    }
    await invalidateHostnameCache(c.env.KV_CACHE, existing.hostname);
  }

  const cfResult = await createCustomHostname(
    c.env.CLOUDFLARE_ZONE_ID!,
    c.env.CLOUDFLARE_API_TOKEN!,
    {
      hostname,
      fallbackOrigin: c.env.CUSTOM_DOMAIN_FALLBACK_CNAME!,
    }
  );

  if (!cfResult.success || !cfResult.cfId || !cfResult.result) {
    logger.error('Failed to create custom hostname in Cloudflare', {
      owner: auth.owner,
      hostname,
      error: cfResult.error,
    });
    throw new ValidationError(cfResult.error || 'Failed to create custom hostname');
  }

  if (existing) {
    await deleteCustomDomain(db, auth.owner);
  }

  const domain = await createCustomDomain(
    db,
    auth.owner,
    hostname,
    cfResult.cfId,
    cfResult.result.status,
    {
      method: cfResult.result.verificationMethod,
      cnameTarget: cfResult.result.cnameTarget,
      txtName: cfResult.result.txtName,
      txtValue: cfResult.result.txtValue,
    }
  );

  if (c.env.CUSTOM_DOMAIN_QUEUE && cfResult.result.status === 'pending') {
    try {
      await queueVerificationCheck(c.env.CUSTOM_DOMAIN_QUEUE, auth.owner, hostname);
      logger.info('Queued verification check for custom domain', { owner: auth.owner, hostname });
    } catch (error) {
      logger.warn('Failed to queue verification check', { owner: auth.owner, hostname, error });
    }
  }

  logger.info('Custom domain created', {
    owner: auth.owner,
    hostname,
    status: domain.status,
    isUpdate,
  });

  return c.json(domain, isUpdate ? 200 : 201);
});

/**
 * DELETE /custom-domain - Remove custom domain
 */
customDomainRouter.openapi(deleteCustomDomainRoute, async (c) => {
  if (c.env.ENABLE_CUSTOM_DOMAINS !== 'true') {
    throw new ServiceUnavailableError('Custom domains feature is not enabled');
  }

  const auth = c.get('auth');
  const db = c.get('db');

  const domain = await getCustomDomain(db, auth.owner);
  if (!domain) {
    throw new NotFoundError('No custom domain configured');
  }

  const { cfId } = await deleteCustomDomain(db, auth.owner);

  if (cfId && c.env.CLOUDFLARE_ZONE_ID && c.env.CLOUDFLARE_API_TOKEN) {
    try {
      await deleteCustomHostname(c.env.CLOUDFLARE_ZONE_ID, c.env.CLOUDFLARE_API_TOKEN, cfId);
    } catch (error) {
      logger.warn('Failed to delete custom hostname from Cloudflare', {
        owner: auth.owner,
        cfId,
        error,
      });
    }
  }

  await invalidateHostnameCache(c.env.KV_CACHE, domain.hostname);

  logger.info('Custom domain deleted', { owner: auth.owner, hostname: domain.hostname });

  return c.body(null, 204);
});

/**
 * POST /custom-domain/verify - Manually trigger verification check
 */
// @ts-expect-error - OpenAPI type mismatch with error responses
customDomainRouter.openapi(verifyCustomDomainRoute, async (c) => {
  if (c.env.ENABLE_CUSTOM_DOMAINS !== 'true') {
    throw new ServiceUnavailableError('Custom domains feature is not enabled');
  }

  const auth = c.get('auth');
  const db = c.get('db');

  const domain = await getCustomDomain(db, auth.owner);
  if (!domain) {
    throw new NotFoundError('No custom domain configured');
  }

  const result = await updateVerificationStatus(db, c.env, auth.owner);

  if (!result.success) {
    logger.error('Verification check failed', {
      owner: auth.owner,
      hostname: domain.hostname,
      error: result.error,
    });
    return c.json(
      {
        status: domain.status,
        message: result.error || 'Verification check failed',
      },
      200
    );
  }

  const status = result.status || domain.status;
  let message = '';

  switch (status) {
    case 'active':
      message = 'Domain is verified and active';
      break;
    case 'pending':
      message = 'Verification pending. Please ensure DNS records are correctly configured.';
      break;
    case 'error':
      message = 'Verification failed. Please check your DNS configuration.';
      break;
    case 'blocked':
      message = 'Domain is blocked';
      break;
  }

  logger.info('Verification check completed', {
    owner: auth.owner,
    hostname: domain.hostname,
    status,
  });

  return c.json({ status, message });
});
