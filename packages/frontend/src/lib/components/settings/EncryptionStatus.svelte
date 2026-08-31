<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { enableEncryption } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import type { EncryptionStatusResponse } from '@pixflare/shared/types';
  import { Lock, Shield, CheckCircle, Info } from '@lucide/svelte';
  import { t, m } from '$lib/utils/language';

  interface Props {
    status: EncryptionStatusResponse | null;
  }

  let { status = $bindable(null) }: Props = $props();

  const dispatch = createEventDispatcher();

  let enabling = $state(false);

  async function handleEnableEncryption() {
    try {
      enabling = true;

      const result = await enableEncryption();

      status = {
        enabled: result.enabled,
        tmk_version: result.tmk_version,
        encrypted_count: 0,
      };

      dispatch('updated', status);
      toast.success(t(m.settings_encryption_enable));
    } catch (err) {
      handleError(err, {
        operation: 'Enable encryption',
        component: 'EncryptionStatus',
        toast: 'Failed to enable encryption',
      });
    } finally {
      enabling = false;
    }
  }

  function formatNumber(num: number): string {
    return num.toLocaleString();
  }
</script>

<div class="card bg-base-200">
  <div class="card-body">
    <h2 class="card-title">
      <Lock class="size-5" />
      {t(m.settings_encryption_status_title)}
    </h2>
    <p class="text-sm opacity-80">
      {t(m.settings_encryption_guide_description)}
    </p>

    {#if !status || !status.enabled}
      <div class="alert alert-info gap-2 mt-2">
        <Info class="size-5" />
        <div class="flex-1">
          <h3 class="font-semibold">{t(m.settings_encryption_status_disabled)}</h3>
          <p class="text-sm opacity-90">{t(m.settings_encryption_enable)}</p>
        </div>
      </div>

      <div class="card-actions mt-2">
        <button class="btn btn-primary gap-2" onclick={handleEnableEncryption} disabled={enabling}>
          {#if enabling}
            <span class="loading loading-spinner loading-sm"></span>
          {:else}
            <Shield class="size-4" />
          {/if}
          {t(m.settings_encryption_enable)}
        </button>
      </div>
    {:else}
      <div class="alert alert-success gap-2 mt-2">
        <CheckCircle class="size-5" />
        <span class="font-semibold">{t(m.settings_encryption_status_enabled)}</span>
      </div>

      <div class="overflow-x-auto mt-4">
        <table class="table table-sm bg-base-100">
          <tbody>
            <tr>
              <td class="font-medium opacity-70">{t(m.settings_custom_domain_status)}</td>
              <td>{t(m.settings_status_features_enabled)}</td>
            </tr>
            <tr>
              <td class="font-medium opacity-70">{t(m.encryption_tmkVersion)}</td>
              <td>v{status.tmk_version}</td>
            </tr>
            <tr>
              <td class="font-medium opacity-70"
                >{t(m.settings_encryption_status_images_encrypted)}</td
              >
              <td>{formatNumber(status.encrypted_count)}</td>
            </tr>
            <tr>
              <td class="font-medium opacity-70">{t(m.encryption_algorithmLabel)}</td>
              <td>{t(m.encryption_algorithm)}</td>
            </tr>
            <tr>
              <td class="font-medium opacity-70">{t(m.encryption_keyHierarchy)}</td>
              <td>{t(m.encryption_keyHierarchyDesc)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</div>
