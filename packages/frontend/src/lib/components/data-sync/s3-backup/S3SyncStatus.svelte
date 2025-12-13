<script lang="ts">
  import { CheckCircle2, XCircle, Clock, HardDrive, RefreshCw, TriangleAlert } from 'lucide-svelte';
  import type { BackupStatsResource, BackupConfigResource } from '$shared/types';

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
    if (!dateString) return 'Never';
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);

      if (diffMins < 1) return 'just now';
      if (diffMins < 60) return `${diffMins} minute${diffMins === 1 ? '' : 's'} ago`;
      if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`;
      if (diffDays < 30) return `${diffDays} day${diffDays === 1 ? '' : 's'} ago`;
      return date.toLocaleDateString();
    } catch {
      return 'Unknown';
    }
  }

  const lastSyncedText = $derived(formatRelativeTime(stats.last_sync_at));
</script>

<div class="space-y-4">
  <div class="flex items-center justify-between">
    <h3 class="font-semibold">Backup Status</h3>
    <button type="button" class="btn btn-sm btn-primary gap-2" onclick={onSync} disabled={syncing}>
      <RefreshCw class={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
      {syncing ? 'Syncing...' : 'Sync Now'}
    </button>
  </div>

  <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
    <div class="card bg-base-200 p-4">
      <div class="flex items-center justify-between">
        <div>
          <div class="text-sm opacity-70">Total Images</div>
          <div class="text-2xl font-bold">{stats.total_images.toLocaleString()}</div>
        </div>
        <HardDrive class="w-8 h-8 opacity-50" />
      </div>
    </div>

    <div class="card bg-base-200 p-4">
      <div class="flex items-center justify-between">
        <div>
          <div class="text-sm opacity-70">Synced</div>
          <div class="text-2xl font-bold text-success">{stats.synced.toLocaleString()}</div>
        </div>
        <CheckCircle2 class="w-8 h-8 text-success" />
      </div>
    </div>

    <div class="card bg-base-200 p-4">
      <div class="flex items-center justify-between">
        <div>
          <div class="text-sm opacity-70">Pending</div>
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
        <span class="text-sm font-medium">Success Rate</span>
        <span class="text-sm font-bold">{successRate}%</span>
      </div>
      <div class="w-full bg-base-300 rounded-full h-2">
        <div class="bg-success h-2 rounded-full transition-all" style="width: {successRate}%"></div>
      </div>

      <div class="flex items-center justify-between text-sm">
        <span class="opacity-70">Last Sync</span>
        <span class="font-medium">{lastSyncedText}</span>
      </div>

      <div class="flex items-center justify-between text-sm">
        <span class="opacity-70">Configuration</span>
        <span class="font-medium font-mono text-xs truncate max-w-[200px]" title={config.s3_bucket}>
          {config.s3_bucket}
        </span>
      </div>

      {#if config.test_status === 'failed'}
        <div class="alert alert-soft alert-warning">
          <TriangleAlert class="w-4 h-4" />
          <div class="w-full">
            <p class="font-semibold text-sm">Connection Test Failed</p>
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
          <span class="text-sm">Connection test passed</span>
        </div>
      {/if}
    </div>
  </div>

  {#if stats.failed > 0}
    <div class="alert alert-soft alert-error">
      <TriangleAlert class="w-5 h-5" />
      <div class="w-full">
        <p class="font-semibold">Sync Errors Detected</p>
        <p class="text-sm">
          {stats.failed} image{stats.failed === 1 ? '' : 's'} failed to sync. Check your S3 configuration
          and credentials.
        </p>
      </div>
    </div>
  {/if}
</div>
