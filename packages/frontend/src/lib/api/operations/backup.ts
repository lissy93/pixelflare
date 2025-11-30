/**
 * S3 Backup API
 *
 * Management of S3 backup configuration and sync
 */

import type {
  BackupConfigResource,
  CreateBackupConfigRequest,
  UpdateBackupConfigRequest,
  BackupTestResult,
  BackupStatsResource,
} from '$shared/types';
import { apiRequest } from '../request';

export async function getBackupConfig(
  fetch?: typeof globalThis.fetch
): Promise<BackupConfigResource> {
  return apiRequest('/v1/backup/config', { errorContext: 'Get backup config', fetch });
}

export async function createBackupConfig(
  data: CreateBackupConfigRequest,
  fetch?: typeof globalThis.fetch
): Promise<BackupConfigResource> {
  return apiRequest('/v1/backup/config', {
    method: 'POST',
    body: JSON.stringify(data),
    errorContext: 'Create backup config',
    fetch,
  });
}

export async function updateBackupConfig(
  data: UpdateBackupConfigRequest,
  fetch?: typeof globalThis.fetch
): Promise<BackupConfigResource> {
  return apiRequest('/v1/backup/config', {
    method: 'PATCH',
    body: JSON.stringify(data),
    errorContext: 'Update backup config',
    fetch,
  });
}

export async function deleteBackupConfig(fetch?: typeof globalThis.fetch): Promise<void> {
  return apiRequest('/v1/backup/config', {
    method: 'DELETE',
    errorContext: 'Delete backup config',
    fetch,
  });
}

export async function testBackupConnection(
  fetch?: typeof globalThis.fetch
): Promise<BackupTestResult> {
  return apiRequest('/v1/backup/test', {
    method: 'POST',
    errorContext: 'Test backup connection',
    fetch,
  });
}

export async function triggerBackupSync(
  fetch?: typeof globalThis.fetch
): Promise<{ message: string; queued: number }> {
  return apiRequest('/v1/backup/sync', {
    method: 'POST',
    errorContext: 'Trigger backup sync',
    fetch,
  });
}

export async function getBackupStats(
  fetch?: typeof globalThis.fetch
): Promise<BackupStatsResource> {
  return apiRequest('/v1/backup/stats', { errorContext: 'Get backup stats', fetch });
}
