<script lang="ts">
  import { onMount } from 'svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
  import CustomDomainManager from '$lib/components/settings/CustomDomainManager.svelte';
  import CustomDomainGuide from '$lib/components/settings/CustomDomainGuide.svelte';
  import { getCustomDomain } from '$lib/api/client';
  import { handleWarn, getUserMessage } from '$lib/utils/errors';
  import { checkPremiumFeatureAccess } from '$lib/utils/billing';
  import type { CustomDomainResource } from '@pixflare/shared/types';
  import { TriangleAlert } from '@lucide/svelte';
  import { t, m } from '$lib/utils/language';

  let customDomain = $state<CustomDomainResource | null>(null);
  let loading = $state(true);
  let error = $state<string | null>(null);
  let featureEnabled = $state(false);
  let canAccessFeature = $state(true);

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
        handleWarn(err, { operation: 'Load custom domain', component: 'CustomDomainPage' });
        error = getUserMessage(err);
      }
    } finally {
      loading = false;
    }
  }

  onMount(async () => {
    const access = await checkPremiumFeatureAccess();
    canAccessFeature = access.canAccess;
    await loadCustomDomain();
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
    id="domain-config"
    title={t(m.settings_custom_domain_title)}
    description={t(m.settings_custom_domain_description)}
  >
    <div class="mt-4">
      {#if loading}
        <div class="flex items-center justify-center py-8">
          <span class="loading loading-spinner loading-lg"></span>
        </div>
      {:else if !featureEnabled}
        <div class="alert alert-warning gap-2">
          <TriangleAlert />
          <span>{error || t(m.settings_custom_domain_title)}</span>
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

  {#if featureEnabled && !loading && canAccessFeature}
    <SettingsCard
      id="domain-guide"
      title={t(m.settings_custom_domain_guide_title)}
      description={t(m.settings_custom_domain_description)}
    >
      <div class="mt-4">
        <CustomDomainGuide {customDomain} />
      </div>
    </SettingsCard>
  {/if}
</div>
