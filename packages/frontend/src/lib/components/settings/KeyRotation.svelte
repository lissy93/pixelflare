<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { rotateEncryptionKey } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import type { EncryptionStatusResponse } from '@pixflare/shared/types';
  import { RotateCw } from 'lucide-svelte';

  interface Props {
    status: EncryptionStatusResponse | null;
  }

  let { status = $bindable(null) }: Props = $props();

  const dispatch = createEventDispatcher();

  let rotating = $state(false);

  async function handleRotateKey() {
    if (!confirm('Rotate encryption key? This will create a new key version for future images.')) {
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

      toast.success(`Key rotated to version ${result.tmk_version}`);
    } catch (err) {
      handleError(err, {
        operation: 'Rotate encryption key',
        component: 'KeyRotation',
      });
      toast.fromError(err);
    } finally {
      rotating = false;
    }
  }
</script>

<div class="card bg-base-200">
  <div class="card-body">
    <h2 class="card-title">
      <RotateCw class="size-5" />
      Key Rotation
    </h2>
    <p class="text-sm opacity-80">
      Create a new TMK version for future encrypted images. Existing images continue using their
      original key version, ensuring backward compatibility.
    </p>

    <div class="flex items-center justify-between mt-4">
      <div class="text-sm">
        <span class="opacity-70">Current version:</span>
        <span class="font-mono font-semibold ml-2">v{status?.tmk_version}</span>
      </div>
      <button class="btn btn-primary gap-2" onclick={handleRotateKey} disabled={rotating}>
        {#if rotating}
          <span class="loading loading-spinner loading-sm"></span>
        {:else}
          <RotateCw class="size-4" />
        {/if}
        Rotate Key
      </button>
    </div>
  </div>
</div>
