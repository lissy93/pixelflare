<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { enableEncryption } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import type { EncryptionStatusResponse } from '@pixflare/shared/types';
  import { Lock, Shield, CheckCircle, Info } from 'lucide-svelte';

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
      toast.success('Encryption enabled successfully');
    } catch (err) {
      handleError(err, {
        operation: 'Enable encryption',
        component: 'EncryptionStatus',
      });
      toast.fromError(err);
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
      Encryption Status
    </h2>
    <p class="text-sm opacity-80">
      AES-256-GCM encryption at rest using a two-tier key hierarchy (TMK/DEK). Encrypted images
      require time-limited HMAC-signed access tokens for viewing.
    </p>

    {#if !status || !status.enabled}
      <div class="alert alert-info gap-2 mt-2">
        <Info class="size-5" />
        <div class="flex-1">
          <h3 class="font-semibold">Encryption is not enabled</h3>
          <p class="text-sm opacity-90">Enable encryption to protect your images at rest</p>
        </div>
      </div>

      <div class="card-actions mt-2">
        <button class="btn btn-primary gap-2" onclick={handleEnableEncryption} disabled={enabling}>
          {#if enabling}
            <span class="loading loading-spinner loading-sm"></span>
          {:else}
            <Shield class="size-4" />
          {/if}
          Enable Encryption
        </button>
      </div>
    {:else}
      <div class="alert alert-success gap-2 mt-2">
        <CheckCircle class="size-5" />
        <span class="font-semibold">Encryption is enabled</span>
      </div>

      <div class="overflow-x-auto mt-4">
        <table class="table table-sm bg-base-100">
          <tbody>
            <tr>
              <td class="font-medium opacity-70">Status</td>
              <td>Enabled</td>
            </tr>
            <tr>
              <td class="font-medium opacity-70">TMK Version</td>
              <td>v{status.tmk_version}</td>
            </tr>
            <tr>
              <td class="font-medium opacity-70">Encrypted Images</td>
              <td>{formatNumber(status.encrypted_count)}</td>
            </tr>
            <tr>
              <td class="font-medium opacity-70">Encryption Algorithm</td>
              <td>AES-256-GCM</td>
            </tr>
            <tr>
              <td class="font-medium opacity-70">Key Hierarchy</td>
              <td>TMK (Tenant Master Key) + DEK (Data Encryption Key)</td>
            </tr>
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</div>
