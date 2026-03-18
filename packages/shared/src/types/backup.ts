export interface BackupConfigResource {
  enabled: boolean;
  s3_endpoint: string;
  s3_region: string;
  s3_bucket: string;
  s3_path_prefix: string;
  s3_access_key_id: string;
  last_tested_at: string | null;
  test_status: 'success' | 'failed' | null;
  last_sync_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateBackupConfigRequest {
  enabled: boolean;
  s3_endpoint: string;
  s3_region: string;
  s3_bucket: string;
  s3_path_prefix?: string;
  s3_access_key_id: string;
  s3_secret_access_key: string; // Never returned, only accepted
}

export interface UpdateBackupConfigRequest {
  enabled?: boolean;
  s3_endpoint?: string;
  s3_region?: string;
  s3_bucket?: string;
  s3_path_prefix?: string;
  s3_access_key_id?: string;
  s3_secret_access_key?: string;
}

export interface BackupTestResult {
  success: boolean;
  message: string;
  tested_at: string;
}

export interface BackupStatsResource {
  total_images: number;
  pending: number;
  syncing: number;
  synced: number;
  failed: number;
  last_sync_at: string | null;
}

export type BackupStatus = 'pending' | 'syncing' | 'synced' | 'failed';

export interface BackupQueueMessage {
  image_id: string;
  owner: string;
  retry_count?: number;
}
