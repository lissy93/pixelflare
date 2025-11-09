/**
 * PixelFlare CDN - API Key Business Logic
 *
 * Functions for API key management.
 */

import { eq, and } from 'drizzle-orm';
import type { Database } from '../lib/db';
import { apiKeys } from '../../../database/schema';
import type { ApiKeyResource, CreateApiKeyRequest, ApiKeyScope } from '@pixflare/shared/types';
import { generateApiKey, hashApiKey, generateRandomId } from '../lib/crypto';
import { now, parseJsonSafe } from '@pixflare/shared/utils';

/**
 * List API keys for an owner (without plaintext keys)
 */
export async function listApiKeys(
  db: Database,
  owner: string
): Promise<ApiKeyResource[]> {
  const results = await db
    .select()
    .from(apiKeys)
    .where(eq(apiKeys.owner, owner));

  return results.map((key) => ({
    key_id: key.key_id,
    scopes: parseJsonSafe<string[]>(key.scopes, []),
    created_at: key.created_at,
    last_used_at: key.last_used_at,
    revoked_at: key.revoked_at,
  }));
}

/**
 * Create a new API key
 */
export async function createApiKey(
  db: Database,
  owner: string,
  request: CreateApiKeyRequest,
  hashSecret: string
): Promise<ApiKeyResource> {
  const timestamp = now();

  // Generate key
  const plaintextKey = generateApiKey();
  const keyHash = await hashApiKey(plaintextKey, hashSecret);
  const keyId = generateRandomId(16);

  // Validate scopes
  const validScopes: ApiKeyScope[] = ['read', 'write', 'delete'];
  const scopes = request.scopes.filter((s) => validScopes.includes(s));

  await db.insert(apiKeys).values({
    key_id: keyId,
    owner,
    key_hash: keyHash,
    scopes: JSON.stringify(scopes),
    created_at: timestamp,
    revoked_at: null,
    last_used_at: null,
  });

  return {
    key_id: keyId,
    key: plaintextKey, // Only returned once!
    scopes,
    created_at: timestamp,
    last_used_at: null,
    revoked_at: null,
  };
}

/**
 * Revoke an API key
 */
export async function revokeApiKey(
  db: Database,
  owner: string,
  keyId: string
): Promise<boolean> {
  const timestamp = now();

  const result = await db
    .update(apiKeys)
    .set({ revoked_at: timestamp })
    .where(and(eq(apiKeys.key_id, keyId), eq(apiKeys.owner, owner)))
    .returning();

  return result.length > 0;
}
