<script lang="ts">
  import { Package, Server, Clock, XCircle } from 'lucide-svelte';
  import SettingsCard from '../SettingsCard.svelte';
  import type { StatusResponse } from '@pixflare/shared/types';

  interface Props {
    status: StatusResponse | null;
    loading?: boolean;
    error?: string | null;
  }

  const { status, loading = false, error = null }: Props = $props();

  // Get environment badge color
  function getEnvironmentColor(env: string | undefined) {
    if (env === 'production') return 'badge-primary';
    if (env === 'staging') return 'badge-warning';
    return 'badge-info';
  }
</script>

<SettingsCard title="Application Information" description="Version and deployment details">
  {#if loading}
    <div class="flex items-center justify-center py-8">
      <span class="loading loading-spinner loading-lg"></span>
    </div>
  {:else if error}
    <div class="alert alert-error">
      <XCircle class="w-5 h-5" />
      <span>Failed to load app information: {error}</span>
    </div>
  {:else if status?.app}
    <div class="space-y-4">
      <!-- App Name -->
      <div
        class="flex items-start justify-between rounded-lg border border-base-300 bg-base-100 p-4"
      >
        <div class="flex items-center gap-3">
          <div class="rounded-full bg-base-200 p-2">
            <Package class="w-5 h-5" />
          </div>
          <div>
            <p class="text-sm text-base-content/60">Application</p>
            <p class="font-semibold">{status.app.name}</p>
          </div>
        </div>
      </div>

      <!-- Version -->
      <div
        class="flex items-start justify-between rounded-lg border border-base-300 bg-base-100 p-4"
      >
        <div class="flex items-center gap-3">
          <div class="rounded-full bg-base-200 p-2">
            <Package class="w-5 h-5" />
          </div>
          <div>
            <p class="text-sm text-base-content/60">Version</p>
            <p class="font-semibold font-mono">{status.app.version}</p>
          </div>
        </div>
      </div>

      <!-- Environment -->
      <div
        class="flex items-start justify-between rounded-lg border border-base-300 bg-base-100 p-4"
      >
        <div class="flex items-center gap-3">
          <div class="rounded-full bg-base-200 p-2">
            <Server class="w-5 h-5" />
          </div>
          <div>
            <p class="text-sm text-base-content/60">Environment</p>
            <span class="badge {getEnvironmentColor(status.app.environment)} capitalize">
              {status.app.environment}
            </span>
          </div>
        </div>
      </div>

      <!-- Timestamp -->
      <div
        class="flex items-start justify-between rounded-lg border border-base-300 bg-base-100 p-4"
      >
        <div class="flex items-center gap-3">
          <div class="rounded-full bg-base-200 p-2">
            <Clock class="w-5 h-5" />
          </div>
          <div>
            <p class="text-sm text-base-content/60">Last Updated</p>
            <p class="font-semibold text-sm">
              {new Date(status.timestamp).toLocaleString()}
            </p>
          </div>
        </div>
      </div>
    </div>
  {:else}
    <div class="alert alert-info">
      <span>No application information available</span>
    </div>
  {/if}
</SettingsCard>
