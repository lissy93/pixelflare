<script lang="ts">
  import { onMount } from 'svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import { RefreshCw } from 'lucide-svelte';
  import { getDetailedSystemStatus } from '$lib/api/client';
  import AppStatusCard from '$lib/components/settings/status/AppStatusCard.svelte';
  import AppInfoCard from '$lib/components/settings/status/AppInfoCard.svelte';
  import FeaturesCard from '$lib/components/settings/status/FeaturesCard.svelte';
  import ScheduledTasksCard from '$lib/components/settings/status/ScheduledTasksCard.svelte';
  import CloudflareStatusCard from '$lib/components/settings/status/CloudflareStatusCard.svelte';
  import type { DetailedStatusResponse } from '@pixflare/shared/types';
  import { t, m } from '$lib/utils/language';

  let status = $state<DetailedStatusResponse | null>(null);
  let loading = $state(true);
  let error = $state<string | null>(null);
  let refreshing = $state(false);

  async function loadStatus() {
    try {
      error = null;
      const data = await getDetailedSystemStatus();
      status = data;
    } catch (err) {
      error = err instanceof Error ? err.message : 'Failed to load system status';
      console.error('Failed to load system status:', err);
    } finally {
      loading = false;
      refreshing = false;
    }
  }

  async function handleRefresh() {
    refreshing = true;
    await loadStatus();
  }

  onMount(() => {
    loadStatus();
  });
</script>

<PageMeta route="settings-status" />

<div class="space-y-6">
  <!-- Header with Refresh Button -->
  <div class="flex items-center justify-end mt-0 xl:mt-[-2rem] mb-2">
    <button class="btn btn-sm gap-2" onclick={handleRefresh} disabled={refreshing || loading}>
      <RefreshCw class={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
      {t(m.common_refresh)}
    </button>
  </div>

  <!-- Status Cards -->
  <div id="status-app">
    <AppStatusCard {status} {loading} {error} />
  </div>

  <div class="grid gap-6 lg:grid-cols-2">
    <div class="space-y-6">
      <div id="status-info">
        <AppInfoCard {status} {loading} {error} />
      </div>
      <div id="status-tasks">
        <ScheduledTasksCard {status} {loading} {error} />
      </div>
    </div>
    <div id="status-features">
      <FeaturesCard {status} {loading} {error} />
    </div>
  </div>

  <!-- Cloudflare Infrastructure Status -->
  <div id="status-cloudflare">
    <CloudflareStatusCard />
  </div>
</div>
