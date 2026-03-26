/**
 * Custom Domain Verification
 * Handles verification status checks and updates
 */

import type { KVNamespace, Queue } from '@cloudflare/workers-types';
import { customDomains } from '@database';
import { eq } from 'drizzle-orm';
import { HOSTNAME_CACHE_KEY_PREFIX, HOSTNAME_CACHE_TTL_SECONDS } from '@pixflare/config';
import type { Env, CustomDomainQueueMessage } from '@pixflare/shared/types';
import type { Database } from '../../lib/db';
import { createLogger } from '../../lib/logger';
import { getCustomHostnameStatus } from './cloudflare-api';
import { updateCustomDomain, getCustomDomain } from './queries';

/**
 * Check and update verification status for a custom domain
 */
export async function updateVerificationStatus(
  db: Database,
  env: Env,
  owner: string
): Promise<{ success: boolean; status?: string; error?: string }> {
  const logger = createLogger({ operation: 'updateVerificationStatus' });

  const domain = await getCustomDomain(db, owner);
  if (!domain) {
    return { success: false, error: 'Custom domain not found' };
  }

  if (domain.status === 'active') {
    return { success: true, status: 'active' };
  }

  if (!env.CLOUDFLARE_ZONE_ID || !env.CLOUDFLARE_API_TOKEN) {
    logger.error('Cloudflare credentials not configured');
    return { success: false, error: 'Cloudflare API not configured' };
  }

  const cfIdRow = await db
    .select({ cf_id: customDomains.cf_id })
    .from(customDomains)
    .where(eq(customDomains.owner, owner))
    .get();

  const cfId = cfIdRow?.cf_id;
  if (!cfId) {
    return { success: false, error: 'Cloudflare hostname ID not found' };
  }

  const statusResult = await getCustomHostnameStatus(
    env.CLOUDFLARE_ZONE_ID,
    env.CLOUDFLARE_API_TOKEN,
    cfId
  );

  if (!statusResult.success || !statusResult.result) {
    logger.error('Failed to get status from Cloudflare', { owner, error: statusResult.error });
    await updateCustomDomain(db, owner, {
      lastError: statusResult.error || 'Failed to check verification status',
    });
    return { success: false, error: statusResult.error };
  }

  const { status, verificationMethod, cnameTarget, txtName, txtValue, errors } =
    statusResult.result;

  await updateCustomDomain(db, owner, {
    status,
    verificationMethod,
    cnameTarget,
    txtName,
    txtValue,
    lastError: errors?.join('; ') || null,
  });

  if (status === 'active') {
    await cacheHostnameOwner(env.KV_CACHE, domain.hostname, owner);
    logger.info('Custom domain verified and activated', { owner, hostname: domain.hostname });
  }

  return { success: true, status };
}

/**
 * Queue verification check (for async polling)
 */
export async function queueVerificationCheck(
  queue: Queue,
  owner: string,
  hostname: string
): Promise<void> {
  const message: CustomDomainQueueMessage = {
    owner,
    hostname,
    retry_count: 0,
  };

  await queue.send(message);
}

/**
 * Cache hostname -> owner mapping in KV
 */
export async function cacheHostnameOwner(
  kv: KVNamespace,
  hostname: string,
  owner: string
): Promise<void> {
  const key = `${HOSTNAME_CACHE_KEY_PREFIX}${hostname}`;
  await kv.put(key, owner, { expirationTtl: HOSTNAME_CACHE_TTL_SECONDS });
}

/**
 * Get owner from hostname cache
 */
export async function getCachedOwner(kv: KVNamespace, hostname: string): Promise<string | null> {
  const key = `${HOSTNAME_CACHE_KEY_PREFIX}${hostname}`;
  return await kv.get(key);
}

/**
 * Invalidate hostname cache
 */
export async function invalidateHostnameCache(kv: KVNamespace, hostname: string): Promise<void> {
  const key = `${HOSTNAME_CACHE_KEY_PREFIX}${hostname}`;
  await kv.delete(key);
}
