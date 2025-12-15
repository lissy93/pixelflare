<script lang="ts">
  import { onMount } from 'svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import EncryptionStatus from '$lib/components/settings/EncryptionStatus.svelte';
  import KeyRotation from '$lib/components/settings/KeyRotation.svelte';
  import ExportKeyBundle from '$lib/components/settings/ExportKeyBundle.svelte';
  import EncryptionGuide from '$lib/components/settings/EncryptionGuide.svelte';
  import { getEncryptionStatus } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import type { EncryptionStatusResponse } from '@pixflare/shared/types';
  import { TriangleAlert } from 'lucide-svelte';
  import { t, m } from '$lib/utils/language';

  let encryptionStatus = $state<EncryptionStatusResponse | null>(null);
  let loading = $state(true);
  let error = $state<string | null>(null);
  let featureEnabled = $state(false);

  async function loadEncryptionStatus() {
    try {
      loading = true;
      error = null;

      const data = await getEncryptionStatus();

      encryptionStatus = data;
      featureEnabled = true;
    } catch (err: unknown) {
      const error_obj = err as { status?: number; code?: string };
      if (error_obj.status === 503 && error_obj.code === 'SERVICE_UNAVAILABLE') {
        featureEnabled = false;
      } else {
        handleError(err, {
          operation: 'Load encryption status',
          component: 'EncryptionSettingsPage',
        });
      }
      error = t(m.common_error);
    } finally {
      loading = false;
    }
  }

  onMount(() => {
    loadEncryptionStatus();
  });

  function handleStatusUpdated(event: CustomEvent<EncryptionStatusResponse>) {
    encryptionStatus = event.detail;
  }
</script>

<PageMeta route="settings-encryption" />

<div class="space-y-6 max-w-4xl">
  {#if loading}
    <div class="card bg-base-200">
      <div class="card-body">
        <div class="skeleton h-8 w-48 mb-4"></div>
        <div class="skeleton h-4 w-full mb-2"></div>
        <div class="skeleton h-4 w-3/4"></div>
      </div>
    </div>
  {:else if !featureEnabled}
    <div class="alert alert-warning gap-2">
      <TriangleAlert />
      <span>{t(m.settings_encryption_title)}</span>
    </div>
  {:else if error}
    <div class="alert alert-error gap-2">
      <TriangleAlert />
      <span>{error}</span>
    </div>
  {:else}
    <!-- Status Card -->
    <EncryptionStatus status={encryptionStatus} on:updated={handleStatusUpdated} />

    {#if encryptionStatus?.enabled}
      <!-- Key Rotation Card -->
      <KeyRotation status={encryptionStatus} on:updated={handleStatusUpdated} />

      <!-- Export Key Bundle Card -->
      <ExportKeyBundle status={encryptionStatus} />

      <!-- How Encryption Works Card -->
      <EncryptionGuide {encryptionStatus} />
    {/if}
  {/if}
</div>
