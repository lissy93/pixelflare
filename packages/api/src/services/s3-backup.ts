/**
 * Pixelflare CDN - S3 Backup Service
 *
 * Service for backing up images to external S3-compatible storage
 */

import { S3Client, PutObjectCommand, HeadBucketCommand } from '@aws-sdk/client-s3';
import { images, userBackupConfigs, type UserBackupConfig } from '@database';
import { eq, and, sql } from 'drizzle-orm';
import type {
  CreateBackupConfigRequest,
  UpdateBackupConfigRequest,
  BackupConfigResource,
  BackupTestResult,
  BackupStatsResource,
  Env,
} from '@pixflare/shared/types';
import { encryptCredentials, decryptCredentials } from '@/lib/crypto';
import type { Database } from '@/lib/db';
import { logger } from '@/lib/logger';

const KV_KEY_PREFIX = 'backup_credentials:';

/**
 * Store S3 credentials encrypted in KV
 */
async function storeCredentials(
  owner: string,
  accessKeyId: string,
  secretAccessKey: string,
  kv: KVNamespace,
  encryptionKey: string
): Promise<void> {
  const encrypted = await encryptCredentials(accessKeyId, secretAccessKey, encryptionKey);
  await kv.put(`${KV_KEY_PREFIX}${owner}`, encrypted);
}

/**
 * Retrieve and decrypt S3 credentials from KV
 */
async function retrieveCredentials(
  owner: string,
  kv: KVNamespace,
  encryptionKey: string
): Promise<{ accessKeyId: string; secretAccessKey: string } | null> {
  const encrypted = await kv.get(`${KV_KEY_PREFIX}${owner}`);
  if (!encrypted) return null;

  try {
    return await decryptCredentials(encrypted, encryptionKey);
  } catch (err) {
    logger.error('Failed to decrypt credentials', { owner, error: err });
    return null;
  }
}

/**
 * Delete S3 credentials from KV
 */
async function deleteCredentials(owner: string, kv: KVNamespace): Promise<void> {
  await kv.delete(`${KV_KEY_PREFIX}${owner}`);
}

/**
 * Create S3 client from config
 */
function createS3Client(
  config: UserBackupConfig,
  credentials: { accessKeyId: string; secretAccessKey: string }
): S3Client {
  return new S3Client({
    endpoint: config.s3_endpoint,
    region: config.s3_region,
    credentials: {
      accessKeyId: credentials.accessKeyId,
      secretAccessKey: credentials.secretAccessKey,
    },
  });
}

/**
 * Validate S3 credentials by attempting to access bucket
 */
export async function validateS3Credentials(
  endpoint: string,
  region: string,
  bucket: string,
  accessKeyId: string,
  secretAccessKey: string
): Promise<BackupTestResult> {
  const client = new S3Client({
    endpoint,
    region,
    credentials: { accessKeyId, secretAccessKey },
  });

  try {
    await client.send(new HeadBucketCommand({ Bucket: bucket }));

    return {
      success: true,
      message: 'Successfully connected to S3 bucket',
      tested_at: new Date().toISOString(),
    };
  } catch (err) {
    const error = err as Error;
    logger.warn('S3 validation failed', { endpoint, region, bucket, error: error.message });

    return {
      success: false,
      message: error.message || 'Failed to connect to S3 bucket',
      tested_at: new Date().toISOString(),
    };
  }
}

/**
 * Get backup configuration for user
 */
export async function getBackupConfig(
  db: Database,
  owner: string,
  kv: KVNamespace,
  encryptionKey: string
): Promise<BackupConfigResource | null> {
  const config = await db
    .select()
    .from(userBackupConfigs)
    .where(eq(userBackupConfigs.owner, owner))
    .get();

  if (!config) return null;

  const credentials = await retrieveCredentials(owner, kv, encryptionKey);

  return {
    enabled: Boolean(config.enabled),
    s3_endpoint: config.s3_endpoint,
    s3_region: config.s3_region,
    s3_bucket: config.s3_bucket,
    s3_path_prefix: config.s3_path_prefix,
    s3_access_key_id: credentials?.accessKeyId || '',
    last_tested_at: config.last_tested_at,
    test_status: config.test_status as 'success' | 'failed' | null,
    last_sync_at: config.last_sync_at,
    created_at: config.created_at,
    updated_at: config.updated_at,
  };
}

/**
 * Create or update backup configuration
 */
export async function upsertBackupConfig(
  db: Database,
  owner: string,
  request: CreateBackupConfigRequest | UpdateBackupConfigRequest,
  kv: KVNamespace,
  encryptionKey: string
): Promise<BackupConfigResource> {
  const now = new Date().toISOString();

  // Store credentials in KV if provided
  if ('s3_secret_access_key' in request && request.s3_secret_access_key && request.s3_access_key_id) {
    await storeCredentials(
      owner,
      request.s3_access_key_id,
      request.s3_secret_access_key,
      kv,
      encryptionKey
    );
  }

  const existing = await db
    .select()
    .from(userBackupConfigs)
    .where(eq(userBackupConfigs.owner, owner))
    .get();

  if (existing) {
    await db
      .update(userBackupConfigs)
      .set({
        enabled: 'enabled' in request ? (request.enabled ? 1 : 0) : existing.enabled,
        s3_endpoint: request.s3_endpoint || existing.s3_endpoint,
        s3_region: request.s3_region || existing.s3_region,
        s3_bucket: request.s3_bucket || existing.s3_bucket,
        s3_path_prefix: request.s3_path_prefix !== undefined ? request.s3_path_prefix : existing.s3_path_prefix,
        s3_access_key_id_hash: request.s3_access_key_id || existing.s3_access_key_id_hash,
        updated_at: now,
      })
      .where(eq(userBackupConfigs.owner, owner));
  } else {
    const fullRequest = request as CreateBackupConfigRequest;
    await db.insert(userBackupConfigs).values({
      owner,
      enabled: fullRequest.enabled ? 1 : 0,
      s3_endpoint: fullRequest.s3_endpoint,
      s3_region: fullRequest.s3_region,
      s3_bucket: fullRequest.s3_bucket,
      s3_path_prefix: fullRequest.s3_path_prefix || '',
      s3_access_key_id_hash: fullRequest.s3_access_key_id,
      created_at: now,
      updated_at: now,
    });
  }

  const config = await getBackupConfig(db, owner, kv, encryptionKey);
  if (!config) throw new Error('Failed to create backup config');

  return config;
}

/**
 * Update backup config test status
 */
export async function updateTestStatus(
  db: Database,
  owner: string,
  result: BackupTestResult
): Promise<void> {
  await db
    .update(userBackupConfigs)
    .set({
      test_status: result.success ? 'success' : 'failed',
      last_tested_at: result.tested_at,
      updated_at: new Date().toISOString(),
    })
    .where(eq(userBackupConfigs.owner, owner));
}

/**
 * Delete backup configuration
 */
export async function deleteBackupConfig(
  db: Database,
  owner: string,
  kv: KVNamespace
): Promise<boolean> {
  await deleteCredentials(owner, kv);

  const result = await db
    .delete(userBackupConfigs)
    .where(eq(userBackupConfigs.owner, owner));

  return result.meta.changes > 0;
}

/**
 * Get backup statistics for user
 */
export async function getBackupStats(
  db: Database,
  owner: string
): Promise<BackupStatsResource> {
  const stats = await db
    .select({
      total: sql<number>`count(*)`,
      pending: sql<number>`sum(case when backup_status = 'pending' then 1 else 0 end)`,
      syncing: sql<number>`sum(case when backup_status = 'syncing' then 1 else 0 end)`,
      synced: sql<number>`sum(case when backup_status = 'synced' then 1 else 0 end)`,
      failed: sql<number>`sum(case when backup_status = 'failed' then 1 else 0 end)`,
    })
    .from(images)
    .where(
      and(
        eq(images.owner, owner),
        eq(images.uploaded, 1),
        sql`${images.deleted_at} IS NULL`
      )
    )
    .get();

  const config = await db
    .select()
    .from(userBackupConfigs)
    .where(eq(userBackupConfigs.owner, owner))
    .get();

  return {
    total_images: stats?.total || 0,
    pending: stats?.pending || 0,
    syncing: stats?.syncing || 0,
    synced: stats?.synced || 0,
    failed: stats?.failed || 0,
    last_sync_at: config?.last_sync_at || null,
  };
}

/**
 * Sync a single image to S3
 */
export async function syncImageToS3(
  db: Database,
  env: Env,
  imageId: string,
  owner: string
): Promise<void> {
  const config = await db
    .select()
    .from(userBackupConfigs)
    .where(eq(userBackupConfigs.owner, owner))
    .get();

  if (!config || !config.enabled) {
    throw new Error('Backup not configured or disabled');
  }

  const image = await db
    .select()
    .from(images)
    .where(eq(images.id, imageId))
    .get();

  if (!image) {
    throw new Error('Image not found');
  }

  if (!env.BACKUP_ENCRYPTION_KEY) {
    throw new Error('BACKUP_ENCRYPTION_KEY not configured');
  }

  const credentials = await retrieveCredentials(owner, env.KV_CACHE as KVNamespace, env.BACKUP_ENCRYPTION_KEY);
  if (!credentials) {
    throw new Error('Credentials not found');
  }

  try {
    await db
      .update(images)
      .set({ backup_status: 'syncing' })
      .where(eq(images.id, imageId));

    const r2Key = `${owner}/${image.album_slug}/${image.filename}`;
    const imageData = await env.R2_BUCKET.get(r2Key);

    if (!imageData) {
      throw new Error('Image not found in R2');
    }

    const s3Client = createS3Client(config, credentials);
    const s3Key = config.s3_path_prefix
      ? `${config.s3_path_prefix}/${r2Key}`
      : r2Key;

    await s3Client.send(
      new PutObjectCommand({
        Bucket: config.s3_bucket,
        Key: s3Key,
        Body: imageData.body as ReadableStream,
        ContentType: image.content_type ?? undefined,
      })
    );

    await db
      .update(images)
      .set({
        backup_status: 'synced',
        backup_synced_at: new Date().toISOString(),
        backup_s3_key: s3Key,
        backup_error: null,
      })
      .where(eq(images.id, imageId));

    logger.info('Image synced to S3', { imageId, owner, s3Key });
  } catch (err) {
    const error = err as Error;
    logger.error('Failed to sync image to S3', { imageId, owner, error: error.message });

    await db
      .update(images)
      .set({
        backup_status: 'failed',
        backup_error: error.message,
      })
      .where(eq(images.id, imageId));

    throw err;
  }
}
