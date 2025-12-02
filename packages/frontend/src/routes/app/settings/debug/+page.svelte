<script lang="ts">
  import { onMount } from 'svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import { RefreshCw } from 'lucide-svelte';
  import { getSystemStatus } from '$lib/api/client';
  import AppStatusCard from '$lib/components/settings/status/AppStatusCard.svelte';
  import AppInfoCard from '$lib/components/settings/status/AppInfoCard.svelte';
  import FeaturesCard from '$lib/components/settings/status/FeaturesCard.svelte';
  import type { StatusResponse } from '@pixflare/shared/types';
  import * as m from '@pixflare/i18n/messages';

  let status = $state<StatusResponse | null>(null);
  let loading = $state(true);
  let error = $state<string | null>(null);
  let refreshing = $state(false);

  async function loadStatus() {
    try {
      error = null;
      const data = await getSystemStatus();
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

<PageMeta route="settings-debug" />

<div class="space-y-6">
  <!-- Header with Refresh Button -->
  <div class="flex items-center justify-end mt-0 xl:mt-[-2rem]">
    <button class="btn btn-sm gap-2" onclick={handleRefresh} disabled={refreshing || loading}>
      <RefreshCw class={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
      Refresh
    </button>
  </div>

  <!-- Status Cards -->
  <AppStatusCard {status} {loading} {error} />

  <div class="grid gap-6 lg:grid-cols-2">
    <AppInfoCard {status} {loading} {error} />
    <div class="row-span-2">
      <FeaturesCard {status} {loading} {error} />
    </div>
  </div>
</div>
