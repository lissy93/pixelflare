/**
 * Encryption Status Queries
 * Retrieve encryption status and statistics for owners
 */

import { users, images } from '@database';
import { eq, and, sql } from 'drizzle-orm';
import type { Env } from '@pixflare/shared/types';
import { getDb } from '../../lib/db.js';

export interface EncryptionStatus {
  enabled: boolean;
  tmk_version: number | null;
  encrypted_count: number;
}

/**
 * Get encryption status for an owner
 */
export async function getEncryptionStatus(owner: string, env: Env): Promise<EncryptionStatus> {
  const db = getDb(env.DB);

  const user = await db.select().from(users).where(eq(users.owner, owner)).get();

  if (!user || !user.tmk_kv_key) {
    return {
      enabled: false,
      tmk_version: null,
      encrypted_count: 0,
    };
  }

  const countResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(images)
    .where(and(eq(images.owner, owner), eq(images.is_encrypted, 1)))
    .get();

  return {
    enabled: true,
    tmk_version: user.tmk_version,
    encrypted_count: countResult?.count || 0,
  };
}
