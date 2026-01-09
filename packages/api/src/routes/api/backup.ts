/**
 * Pixelflare CDN - S3 Backup Router
 *
 * S3 backup configuration and sync endpoints
 */

import { images, userBackupConfigs, users } from '@database';
import { eq, and, sql } from 'drizzle-orm';
import type { BackupQueueMessage } from '@pixflare/shared/types';
import { getDb } from '@/lib/db';
import { ValidationError, NotFoundError, ForbiddenError } from '@/lib/errors';
import { canAccessPremiumFeature, getPremiumFeatureErrorMessage } from '@/lib/feature-access';
import { createRouter } from '@/lib/router';
import {
  getBackupConfigRoute,
  upsertBackupConfigRoute,
  updateBackupConfigRoute,
  deleteBackupConfigRoute,
  testBackupConnectionRoute,
  triggerBackupSyncRoute,
  getBackupStatsRoute,
} from '@/schemas/backup';
import {
  getBackupConfig,
  upsertBackupConfig,
  deleteBackupConfig,
  validateS3Credentials,
  updateTestStatus,
  getBackupStats,
} from '@/services/s3-backup';

export const backupRouter = createRouter();

/**
 * GET /backup/config - Get backup configuration
 */
// @ts-expect-error - OpenAPIHono type inference issue with error responses
backupRouter.openapi(getBackupConfigRoute, async (c) => {
  const auth = c.get('auth');
  const db = getDb(c.env.DB);

  if (!c.env.BACKUP_ENCRYPTION_KEY) {
    throw new ValidationError('Backup encryption key not configured');
  }

  const config = await getBackupConfig(
    db,
    auth.owner,
    c.env.KV_CACHE as KVNamespace,
    c.env.BACKUP_ENCRYPTION_KEY
  );

  if (!config) {
    throw new NotFoundError('Backup configuration not found');
  }

  return c.json(config);
});

/**
 * POST /backup/config - Create or update backup configuration
 */
backupRouter.openapi(upsertBackupConfigRoute, async (c) => {
  const auth = c.get('auth');
  const db = getDb(c.env.DB);
  const body = c.req.valid('json');

  // Enforce plan tier - S3 backups only available on paid plans (when billing is enabled)
  const user = await db
    .select({ plan_tier: users.plan_tier })
    .from(users)
    .where(eq(users.owner, auth.owner))
    .get();

  if (!user || !canAccessPremiumFeature(user.plan_tier, c.env)) {
    throw new ForbiddenError(getPremiumFeatureErrorMessage('S3 backups'));
  }

  if (!c.env.BACKUP_ENCRYPTION_KEY) {
    throw new ValidationError('Backup encryption key not configured');
  }

  const existing = await db
    .select()
    .from(userBackupConfigs)
    .where(eq(userBackupConfigs.owner, auth.owner))
    .get();

  const config = await upsertBackupConfig(
    db,
    auth.owner,
    body,
    c.env.KV_CACHE as KVNamespace,
    c.env.BACKUP_ENCRYPTION_KEY
  );

  return c.json(config, existing ? 200 : 201);
});

/**
 * PATCH /backup/config - Update backup configuration
 */
// @ts-expect-error - OpenAPIHono type inference issue with error responses
backupRouter.openapi(updateBackupConfigRoute, async (c) => {
  const auth = c.get('auth');
  const db = getDb(c.env.DB);
  const body = c.req.valid('json');

  // Enforce plan tier - S3 backups only available on paid plans (when billing is enabled)
  const user = await db
    .select({ plan_tier: users.plan_tier })
    .from(users)
    .where(eq(users.owner, auth.owner))
    .get();

  if (!user || !canAccessPremiumFeature(user.plan_tier, c.env)) {
    throw new ForbiddenError(getPremiumFeatureErrorMessage('S3 backups'));
  }

  if (!c.env.BACKUP_ENCRYPTION_KEY) {
    throw new ValidationError('Backup encryption key not configured');
  }

  const existing = await db
    .select()
    .from(userBackupConfigs)
    .where(eq(userBackupConfigs.owner, auth.owner))
    .get();

  if (!existing) {
    throw new NotFoundError('Backup configuration not found');
  }

  const config = await upsertBackupConfig(
    db,
    auth.owner,
    body,
    c.env.KV_CACHE as KVNamespace,
    c.env.BACKUP_ENCRYPTION_KEY
  );

  return c.json(config);
});

/**
 * DELETE /backup/config - Delete backup configuration
 */
backupRouter.openapi(deleteBackupConfigRoute, async (c) => {
  const auth = c.get('auth');
  const db = getDb(c.env.DB);

  const deleted = await deleteBackupConfig(db, auth.owner, c.env.KV_CACHE as KVNamespace);

  if (!deleted) {
    throw new NotFoundError('Backup configuration not found');
  }

  return c.body(null, 204);
});

/**
 * POST /backup/test - Test S3 connection
 */
// @ts-expect-error - OpenAPIHono type inference issue with error responses
backupRouter.openapi(testBackupConnectionRoute, async (c) => {
  const auth = c.get('auth');
  const db = getDb(c.env.DB);

  if (!c.env.BACKUP_ENCRYPTION_KEY) {
    throw new ValidationError('Backup encryption key not configured');
  }

  const config = await getBackupConfig(
    db,
    auth.owner,
    c.env.KV_CACHE as KVNamespace,
    c.env.BACKUP_ENCRYPTION_KEY
  );

  if (!config) {
    throw new NotFoundError('Backup configuration not found');
  }

  const encrypted = await c.env.KV_CACHE.get(`backup_credentials:${auth.owner}`);
  if (!encrypted) {
    throw new ValidationError('Credentials not found');
  }

  const { decryptCredentials } = await import('@/lib/crypto');
  const credentials = await decryptCredentials(encrypted, c.env.BACKUP_ENCRYPTION_KEY);

  const result = await validateS3Credentials(
    config.s3_endpoint,
    config.s3_region,
    config.s3_bucket,
    credentials.accessKeyId,
    credentials.secretAccessKey
  );

  await updateTestStatus(db, auth.owner, result);

  return c.json(result);
});

/**
 * POST /backup/sync - Trigger manual sync
 */
backupRouter.openapi(triggerBackupSyncRoute, async (c) => {
  const auth = c.get('auth');
  const db = getDb(c.env.DB);

  const config = await db
    .select()
    .from(userBackupConfigs)
    .where(eq(userBackupConfigs.owner, auth.owner))
    .get();

  if (!config || !config.enabled) {
    throw new NotFoundError('Backup not configured or disabled');
  }

  if (!c.env.BACKUP_QUEUE) {
    throw new ValidationError('Backup queue not configured');
  }

  const pendingImages = await db
    .select({ id: images.id })
    .from(images)
    .where(
      and(
        eq(images.owner, auth.owner),
        eq(images.uploaded, 1),
        eq(images.backup_status, 'pending'),
        sql`${images.deleted_at} IS NULL`
      )
    )
    .limit(100)
    .all();

  const messages: BackupQueueMessage[] = pendingImages.map((img) => ({
    image_id: img.id,
    owner: auth.owner,
  }));

  if (messages.length > 0) {
    await c.env.BACKUP_QUEUE.sendBatch(messages.map((msg) => ({ body: msg })));
  }

  return c.json(
    {
      message: 'Backup sync queued successfully',
      queued: messages.length,
    },
    202
  );
});

/**
 * GET /backup/stats - Get backup statistics
 */
// @ts-expect-error - OpenAPIHono type inference issue with error responses
backupRouter.openapi(getBackupStatsRoute, async (c) => {
  const auth = c.get('auth');
  const db = getDb(c.env.DB);

  const stats = await getBackupStats(db, auth.owner);

  return c.json(stats);
});
