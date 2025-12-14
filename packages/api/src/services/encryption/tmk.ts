/**
 * TMK (Tenant Master Key) Management
 * Handles creation, rotation, and retrieval of per-owner master keys
 */

import { users } from '@database';
import { eq } from 'drizzle-orm';
import { buildTMKKey, MAX_TMK_VERSION } from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import { getDb } from '../../lib/db.js';
import { generateTMK, wrapTMK, getTMK, storeTMK } from '../../lib/encryption.js';
import { logCryptoEvent } from './audit.js';

/**
 * Check if owner has encryption enabled (has a TMK)
 */
export async function hasEncryptionEnabled(owner: string, env: Env): Promise<boolean> {
  const db = getDb(env.DB);
  const user = await db.select().from(users).where(eq(users.owner, owner)).get();

  if (!user || !user.tmk_kv_key) {
    return false;
  }

  return true;
}

/**
 * Enable encryption for an owner (create TMK v1)
 * Idempotent: returns existing TMK if already enabled
 */
export async function enableEncryption(owner: string, env: Env): Promise<{ version: number }> {
  if (!env.ENCRYPTION_ROOT_KEY) {
    throw new Error('Encryption not configured (missing ENCRYPTION_ROOT_KEY)');
  }

  const db = getDb(env.DB);
  const user = await db.select().from(users).where(eq(users.owner, owner)).get();

  if (!user) {
    throw new Error('User not found');
  }

  if (user.tmk_kv_key) {
    return { version: user.tmk_version };
  }

  const tmk = generateTMK();
  const wrappedTMK = await wrapTMK(tmk, env.ENCRYPTION_ROOT_KEY);
  const version = 1;
  const kvKey = buildTMKKey(owner, version);

  await storeTMK(owner, version, wrappedTMK, env.KV_CACHE as any);

  await db
    .update(users)
    .set({
      tmk_version: version,
      tmk_kv_key: kvKey,
      updated_at: new Date().toISOString(),
    })
    .where(eq(users.owner, owner))
    .run();

  await logCryptoEvent(owner, 'tmk_create', null, { version }, env);

  return { version };
}

/**
 * Rotate TMK to a new version
 * Old images continue working with their original key version
 */
export async function rotateTMK(owner: string, env: Env): Promise<{ version: number }> {
  if (!env.ENCRYPTION_ROOT_KEY) {
    throw new Error('Encryption not configured (missing ENCRYPTION_ROOT_KEY)');
  }

  const db = getDb(env.DB);
  const user = await db.select().from(users).where(eq(users.owner, owner)).get();

  if (!user || !user.tmk_kv_key) {
    throw new Error('Encryption not enabled for this owner');
  }

  const currentVersion = user.tmk_version;
  const newVersion = currentVersion + 1;

  if (newVersion > MAX_TMK_VERSION) {
    throw new Error(`Maximum TMK version (${MAX_TMK_VERSION}) reached`);
  }

  const tmk = generateTMK();
  const wrappedTMK = await wrapTMK(tmk, env.ENCRYPTION_ROOT_KEY);
  const kvKey = buildTMKKey(owner, newVersion);

  await storeTMK(owner, newVersion, wrappedTMK, env.KV_CACHE as any);

  await db
    .update(users)
    .set({
      tmk_version: newVersion,
      tmk_kv_key: kvKey,
      updated_at: new Date().toISOString(),
    })
    .where(eq(users.owner, owner))
    .run();

  await logCryptoEvent(owner, 'tmk_rotate', null, { from: currentVersion, to: newVersion }, env);

  return { version: newVersion };
}

/**
 * Get TMK for a specific version
 * Throws if TMK not found
 */
export async function getTMKForVersion(
  owner: string,
  version: number,
  env: Env
): Promise<Uint8Array> {
  if (!env.ENCRYPTION_ROOT_KEY) {
    throw new Error('Encryption not configured (missing ENCRYPTION_ROOT_KEY)');
  }

  const tmk = await getTMK(owner, version, env.KV_CACHE as any, env.ENCRYPTION_ROOT_KEY);

  if (!tmk) {
    throw new Error(`TMK v${version} not found for owner ${owner}`);
  }

  return tmk;
}

/**
 * Get current TMK version for owner
 */
export async function getCurrentTMKVersion(owner: string, env: Env): Promise<number | null> {
  const db = getDb(env.DB);
  const user = await db.select().from(users).where(eq(users.owner, owner)).get();

  if (!user || !user.tmk_kv_key) {
    return null;
  }

  return user.tmk_version;
}
