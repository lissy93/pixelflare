/**
 * PixelFlare CDN - API Key Business Logic
 *
 * Functions for API key management.
 */

import { apiKeys } from '@database';
import { eq, and } from 'drizzle-orm';
import type { ApiKeyResource, CreateApiKeyRequest, ApiKeyScope } from '@pixflare/shared/types';
import { now, parseJsonSafe } from '@pixflare/shared/utils';
import { generateApiKey, hashApiKey, generateRandomId } from '@/lib/crypto';
import type { Database } from '@/lib/db';

/**
 * List API keys for an owner (without plaintext keys)
 */
export async function listApiKeys(db: Database, owner: string): Promise<ApiKeyResource[]> {
  const results = await db.select().from(apiKeys).where(eq(apiKeys.owner, owner));

  return results.map((key) => ({
    key_id: key.key_id,
    name: key.name,
    scopes: parseJsonSafe<string[]>(key.scopes, []),
    created_at: key.created_at,
    expires_at: key.expires_at,
    last_used_at: key.last_used_at,
    revoked_at: key.revoked_at,
    allowed_ips: key.allowed_ips ? parseJsonSafe<string[]>(key.allowed_ips, []) : null,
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

  // Calculate expiration if provided
  const expiresAt = request.expires_in_days
    ? new Date(Date.now() + request.expires_in_days * 24 * 60 * 60 * 1000).toISOString()
    : null;

  await db.insert(apiKeys).values({
    key_id: keyId,
    owner,
    key_hash: keyHash,
    name: request.name || null,
    scopes: JSON.stringify(scopes),
    created_at: timestamp,
    expires_at: expiresAt,
    revoked_at: null,
    last_used_at: null,
    allowed_ips: request.allowed_ips ? JSON.stringify(request.allowed_ips) : null,
  });

  return {
    key_id: keyId,
    key: plaintextKey, // Only returned once!
    name: request.name || null,
    scopes,
    created_at: timestamp,
    expires_at: expiresAt,
    last_used_at: null,
    revoked_at: null,
    allowed_ips: request.allowed_ips || null,
  };
}

/**
 * Revoke an API key
 */
export async function revokeApiKey(db: Database, owner: string, keyId: string): Promise<boolean> {
  const timestamp = now();

  const result = await db
    .update(apiKeys)
    .set({ revoked_at: timestamp })
    .where(and(eq(apiKeys.key_id, keyId), eq(apiKeys.owner, owner)))
    .returning();

  return result.length > 0;
}
