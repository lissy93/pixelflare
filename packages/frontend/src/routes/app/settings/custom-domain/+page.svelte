<script lang="ts">
  import { onMount } from 'svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
  import CustomDomainManager from '$lib/components/settings/CustomDomainManager.svelte';
  import CustomDomainGuide from '$lib/components/settings/CustomDomainGuide.svelte';
  import { getCustomDomain } from '$lib/api/client';
  import { logger } from '$lib/utils/logger';
  import { getUserMessage } from '$lib/utils/errors';
  import type { CustomDomainResource } from '@pixflare/shared/types';
  import { TriangleAlert } from 'lucide-svelte';

  let customDomain = $state<CustomDomainResource | null>(null);
  let loading = $state(true);
  let error = $state<string | null>(null);
  let featureEnabled = $state(false);

  async function loadCustomDomain() {
    try {
      loading = true;
      error = null;

      const data = await getCustomDomain();

      customDomain = data;
      featureEnabled = true;
    } catch (err: unknown) {
      const error_obj = err as { status?: number; code?: string };
      if (error_obj.status === 404) {
        customDomain = null;
        featureEnabled = true;
      } else if (error_obj.status === 503 && error_obj.code === 'SERVICE_UNAVAILABLE') {
        featureEnabled = false;
        error = getUserMessage(err);
      } else {
        logger.error('Failed to load custom domain', err);
        error = getUserMessage(err);
      }
    } finally {
      loading = false;
    }
  }

  onMount(() => {
    loadCustomDomain();
  });

  function handleDomainUpdated(event: CustomEvent<CustomDomainResource>) {
    customDomain = event.detail;
  }

  function handleDomainDeleted() {
    customDomain = null;
  }
</script>

<PageMeta route="settings-custom-domain" />

<div class="space-y-6">
  <SettingsCard
    title="Custom Domain"
    description="Serve your images from your own subdomain (e.g., cdn.yourdomain.com)"
  >
    <div class="mt-4">
      {#if loading}
        <div class="flex items-center justify-center py-8">
          <span class="loading loading-spinner loading-lg"></span>
        </div>
      {:else if !featureEnabled}
        <div class="alert alert-warning gap-2">
          <TriangleAlert />
          <span>{error || 'Custom domains feature is not enabled'}</span>
        </div>
      {:else}
        <CustomDomainManager
          domain={customDomain}
          on:updated={handleDomainUpdated}
          on:deleted={handleDomainDeleted}
        />
      {/if}
    </div>
  </SettingsCard>

  {#if featureEnabled && !loading}
    <SettingsCard
      title="How Custom Domains Work"
      description="How and when to use custom domains to access/embed images"
    >
      <div class="mt-4">
        <CustomDomainGuide {customDomain} />
      </div>
    </SettingsCard>
  {/if}
</div>
