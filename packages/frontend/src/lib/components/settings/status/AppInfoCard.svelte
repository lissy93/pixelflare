<script lang="ts">
  import { Package, Server, Clock, XCircle, Database, MapPin, FileKey } from '@lucide/svelte';
  import SettingsCard from '../SettingsCard.svelte';
  import type { DetailedStatusResponse } from '@pixflare/shared/types';
  import { t, m } from '$lib/utils/language';

  interface Props {
    status: DetailedStatusResponse | null;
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

<SettingsCard
  title={t(m.settings_status_app_info_title)}
  description={t(m.settings_status_app_info_description)}
>
  {#if loading}
    <div class="flex items-center justify-center py-8">
      <span class="loading loading-spinner loading-lg"></span>
    </div>
  {:else if error}
    <div class="alert alert-error">
      <XCircle class="w-5 h-5" />
      <span>{t(m.common_error)}: {error}</span>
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
            <p class="text-sm text-base-content/60">{t(m.settings_status_app_info_application)}</p>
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
            <p class="text-sm text-base-content/60">{t(m.settings_status_app_info_version)}</p>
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
            <p class="text-sm text-base-content/60">{t(m.settings_status_app_info_environment)}</p>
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
            <p class="text-sm text-base-content/60">{t(m.settings_status_app_info_last_updated)}</p>
            <p class="font-semibold text-sm">
              {new Date(status.timestamp).toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      <!-- Migration Version -->
      {#if status.system?.migration_version}
        <div
          class="flex items-start justify-between rounded-lg border border-base-300 bg-base-100 p-4"
        >
          <div class="flex items-center gap-3">
            <div class="rounded-full bg-base-200 p-2">
              <Database class="w-5 h-5" />
            </div>
            <div>
              <p class="text-sm text-base-content/60">
                {t(m.settings_status_app_info_database_schema)}
              </p>
              <p class="font-semibold font-mono text-sm">{status.system.migration_version}</p>
            </div>
          </div>
        </div>
      {/if}

      <!-- Datacenter/Colo -->
      {#if status.request?.colo}
        <div
          class="flex items-start justify-between rounded-lg border border-base-300 bg-base-100 p-4"
        >
          <div class="flex items-center gap-3">
            <div class="rounded-full bg-base-200 p-2">
              <MapPin class="w-5 h-5" />
            </div>
            <div>
              <p class="text-sm text-base-content/60">{t(m.settings_status_app_info_datacenter)}</p>
              <p class="font-semibold">
                {status.request.colo}
                {#if status.request.country && status.request.country !== 'unknown'}
                  <span class="text-xs text-base-content/60 ml-2">({status.request.country})</span>
                {/if}
              </p>
            </div>
          </div>
        </div>
      {/if}

      <!-- Request ID -->
      {#if status.request?.request_id && status.request.request_id !== 'unknown'}
        <div
          class="flex items-start justify-between rounded-lg border border-base-300 bg-base-100 p-4"
        >
          <div class="flex items-center gap-3">
            <div class="rounded-full bg-base-200 p-2">
              <FileKey class="w-5 h-5" />
            </div>
            <div>
              <p class="text-sm text-base-content/60">{t(m.settings_status_app_info_request_id)}</p>
              <p class="font-semibold font-mono text-xs">{status.request.request_id}</p>
            </div>
          </div>
        </div>
      {/if}
    </div>
  {:else}
    <div class="alert alert-info">
      <span>{t(m.settings_status_app_info_no_data)}</span>
    </div>
  {/if}
</SettingsCard>
