import { apiKeys } from '@database';
import { eq, and, isNull } from 'drizzle-orm';
import type { Env } from '@pixflare/shared/types';
import { hashApiKey } from '@/lib/crypto';
import { getDb } from '@/lib/db';
import { createLogger } from '@/lib/logger';
import { isIpAllowed } from '../common';

export async function verifyApiKey(
  key: string,
  env: Env,
  clientIp?: string
): Promise<{ owner: string; scopes: string[] } | null> {
  const logger = createLogger({ operation: 'verifyApiKey' });

  // Can't check keys without a hash secret, but other auth like Access JWTs still can
  let hashedKey: string;
  try {
    hashedKey = await hashApiKey(key, env.API_HASH_SECRET);
  } catch (error) {
    logger.error('API key verification failed', error);
    return null;
  }

  // Database errors are thrown, so an outage doesn't look like a bad key
  const db = getDb(env.DB);
  const result = await db
    .select()
    .from(apiKeys)
    .where(and(eq(apiKeys.key_hash, hashedKey), isNull(apiKeys.revoked_at)))
    .limit(1);

  if (!result.length) return null;

  const apiKey = result[0];

  if (apiKey.expires_at && new Date(apiKey.expires_at) < new Date()) {
    logger.warn('API key expired', { keyId: apiKey.key_id, expiresAt: apiKey.expires_at });
    return null;
  }

  let allowedIps: string[] | null;
  let scopes: string[];
  try {
    allowedIps = apiKey.allowed_ips ? (JSON.parse(apiKey.allowed_ips) as string[]) : null;
    scopes = JSON.parse(apiKey.scopes) as string[];
  } catch (error) {
    logger.error('API key has unreadable scopes or allowed IPs', error, { keyId: apiKey.key_id });
    return null;
  }

  if (!isIpAllowed(clientIp, allowedIps)) {
    logger.warn('IP not allowed for API key', { keyId: apiKey.key_id, clientIp, allowedIps });
    return null;
  }

  db.update(apiKeys)
    .set({ last_used_at: new Date().toISOString() })
    .where(eq(apiKeys.key_id, apiKey.key_id))
    .run()
    .catch((error) =>
      logger.warn('Failed to update last_used_at', { keyId: apiKey.key_id, error })
    );

  return { owner: apiKey.owner, scopes };
}
