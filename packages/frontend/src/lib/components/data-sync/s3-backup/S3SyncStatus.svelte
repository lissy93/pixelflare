<script lang="ts">
  import {
    CheckCircle2,
    XCircle,
    Clock,
    HardDrive,
    RefreshCw,
    TriangleAlert,
  } from '@lucide/svelte';
  import type { BackupStatsResource, BackupConfigResource } from '$shared/types';
  import { t, m } from '$lib/utils/language';

  interface Props {
    config: BackupConfigResource;
    stats: BackupStatsResource;
    syncing: boolean;
    onSync: () => Promise<void>;
  }

  const { config, stats, syncing, onSync }: Props = $props();

  const successRate = $derived(
    stats.total_images > 0 ? ((stats.synced / stats.total_images) * 100).toFixed(1) : '0.0'
  );

  function formatRelativeTime(dateString: string | null): string {
    if (!dateString) return t(m.s3_backup_never);
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);

      if (diffMins < 1) return t(m.s3_backup_just_now);
      if (diffMins < 60)
        return t(m.s3_backup_minutes_ago, {
          timeText: `${diffMins} ${diffMins === 1 ? 'minute' : 'minutes'}`,
        });
      if (diffHours < 24)
        return t(m.s3_backup_hours_ago, {
          timeText: `${diffHours} ${diffHours === 1 ? 'hour' : 'hours'}`,
        });
      if (diffDays < 30)
        return t(m.s3_backup_days_ago, {
          timeText: `${diffDays} ${diffDays === 1 ? 'day' : 'days'}`,
        });
      return date.toLocaleDateString();
    } catch {
      return t(m.s3_backup_unknown);
    }
  }

  const lastSyncedText = $derived(formatRelativeTime(stats.last_sync_at));
</script>

<div class="space-y-4">
  <div class="flex items-center justify-between">
    <h3 class="font-semibold">{t(m.s3_backup_status_title)}</h3>
    <button type="button" class="btn btn-sm btn-primary gap-2" onclick={onSync} disabled={syncing}>
      <RefreshCw class={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
      {syncing ? t(m.s3_backup_syncing) : t(m.s3_backup_sync_now)}
    </button>
  </div>

  <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
    <div class="card bg-base-200 p-4">
      <div class="flex items-center justify-between">
        <div>
          <div class="text-sm opacity-70">{t(m.s3_backup_total_images)}</div>
          <div class="text-2xl font-bold">{stats.total_images.toLocaleString()}</div>
        </div>
        <HardDrive class="w-8 h-8 opacity-50" />
      </div>
    </div>

    <div class="card bg-base-200 p-4">
      <div class="flex items-center justify-between">
        <div>
          <div class="text-sm opacity-70">{t(m.s3_backup_synced)}</div>
          <div class="text-2xl font-bold text-success">{stats.synced.toLocaleString()}</div>
        </div>
        <CheckCircle2 class="w-8 h-8 text-success" />
      </div>
    </div>

    <div class="card bg-base-200 p-4">
      <div class="flex items-center justify-between">
        <div>
          <div class="text-sm opacity-70">{t(m.s3_backup_pending)}</div>
          <div class="text-2xl font-bold text-warning">{stats.pending.toLocaleString()}</div>
        </div>
        <Clock class="w-8 h-8 text-warning" />
      </div>
    </div>

    <div class="card bg-base-200 p-4">
      <div class="flex items-center justify-between">
        <div>
          <div class="text-sm opacity-70">Failed</div>
          <div class="text-2xl font-bold text-error">{stats.failed.toLocaleString()}</div>
        </div>
        <XCircle class="w-8 h-8 text-error" />
      </div>
    </div>
  </div>

  <div class="card bg-base-200">
    <div class="card-body p-4 space-y-3">
      <div class="flex items-center justify-between">
        <span class="text-sm font-medium">{t(m.s3_successRate)}</span>
        <span class="text-sm font-bold">{successRate}%</span>
      </div>
      <div class="w-full bg-base-300 rounded-full h-2">
        <div class="bg-success h-2 rounded-full transition-all" style="width: {successRate}%"></div>
      </div>

      <div class="flex items-center justify-between text-sm">
        <span class="opacity-70">{t(m.s3_backup_last_sync)}</span>
        <span class="font-medium">{lastSyncedText}</span>
      </div>

      <div class="flex items-center justify-between text-sm">
        <span class="opacity-70">{t(m.s3_backup_config_title)}</span>
        <span class="font-medium font-mono text-xs truncate max-w-[200px]" title={config.s3_bucket}>
          {config.s3_bucket}
        </span>
      </div>

      {#if config.test_status === 'failed'}
        <div class="alert alert-soft alert-warning">
          <TriangleAlert class="w-4 h-4" />
          <div class="w-full">
            <p class="font-semibold text-sm">{t(m.s3_connectionTestFailed)}</p>
            <p class="text-xs opacity-80">
              Last test: {config.last_tested_at
                ? new Date(config.last_tested_at).toLocaleString()
                : 'Never'}
            </p>
          </div>
        </div>
      {:else if config.test_status === 'success'}
        <div class="alert alert-soft alert-success">
          <CheckCircle2 class="w-4 h-4" />
          <span class="text-sm">{t(m.s3_backup_test_connection)} passed</span>
        </div>
      {/if}
    </div>
  </div>

  {#if stats.failed > 0}
    <div class="alert alert-soft alert-error">
      <TriangleAlert class="w-5 h-5" />
      <div class="w-full">
        <p class="font-semibold">{t(m.s3_syncErrorsDetected)}</p>
        <p class="text-sm">
          {stats.failed} image{stats.failed === 1 ? '' : 's'} failed to sync. Check your S3 configuration
          and credentials.
        </p>
      </div>
    </div>
  {/if}
</div>
