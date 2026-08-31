<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { rotateEncryptionKey } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import type { EncryptionStatusResponse } from '@pixflare/shared/types';
  import { RotateCw } from '@lucide/svelte';
  import { t, m } from '$lib/utils/language';

  interface Props {
    status: EncryptionStatusResponse | null;
  }

  let { status = $bindable(null) }: Props = $props();

  const dispatch = createEventDispatcher();

  let rotating = $state(false);

  async function handleRotateKey() {
    if (!confirm(t(m.settings_encryption_rotate_confirm))) {
      return;
    }

    try {
      rotating = true;

      const result = await rotateEncryptionKey();

      if (status) {
        status = {
          ...status,
          tmk_version: result.tmk_version,
        };

        dispatch('updated', status);
      }

      toast.success(t(m.settings_encryption_key_rotated, { version: result.tmk_version }));
    } catch (err) {
      handleError(err, {
        operation: 'Rotate encryption key',
        component: 'KeyRotation',
        toast: 'Failed to rotate encryption key',
      });
    } finally {
      rotating = false;
    }
  }
</script>

<div class="card bg-base-200">
  <div class="card-body">
    <h2 class="card-title">
      <RotateCw class="size-5" />
      {t(m.settings_encryption_key_rotation_title)}
    </h2>
    <p class="text-sm opacity-80">
      {t(m.settings_encryption_key_rotation_description)}
    </p>

    <div class="flex items-center justify-between mt-4">
      <div class="text-sm">
        <span class="opacity-70">{t(m.settings_encryption_current_version)}</span>
        <span class="font-mono font-semibold ml-2">v{status?.tmk_version}</span>
      </div>
      <button class="btn btn-primary gap-2" onclick={handleRotateKey} disabled={rotating}>
        {#if rotating}
          <span class="loading loading-spinner loading-sm"></span>
        {:else}
          <RotateCw class="size-4" />
        {/if}
        {t(m.settings_encryption_rotate_key)}
      </button>
    </div>
  </div>
</div>
