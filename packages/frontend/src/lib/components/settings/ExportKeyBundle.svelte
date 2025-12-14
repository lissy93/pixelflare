<script lang="ts">
  import { exportKeyBundle } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import type { EncryptionStatusResponse } from '@pixflare/shared/types';
  import { Download, Key, TriangleAlert } from 'lucide-svelte';

  interface Props {
    status: EncryptionStatusResponse | null;
  }

  const { status: _status }: Props = $props();

  let exporting = $state(false);
  let passphrase = $state('');

  const MIN_PASSPHRASE_LENGTH = 8;

  async function handleExportBundle() {
    if (!passphrase || passphrase.length < MIN_PASSPHRASE_LENGTH) {
      toast.error(`Passphrase must be at least ${MIN_PASSPHRASE_LENGTH} characters`);
      return;
    }

    try {
      exporting = true;

      const bundle = await exportKeyBundle({ passphrase });
      const exportedBundle = JSON.stringify(bundle, null, 2);

      // Trigger download
      const blob = new Blob([exportedBundle], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `encryption-key-bundle-v${bundle.kver}.json`;
      a.click();
      URL.revokeObjectURL(url);

      passphrase = '';
      toast.success('Key bundle exported successfully');
    } catch (err) {
      handleError(err, {
        operation: 'Export key bundle',
        component: 'ExportKeyBundle',
      });
      toast.fromError(err);
    } finally {
      exporting = false;
    }
  }
</script>

<div class="card bg-base-200">
  <div class="card-body">
    <h2 class="card-title">
      <Download class="size-5" />
      Export Key Bundle
    </h2>
    <p class="text-sm opacity-80">
      Export an encrypted key bundle for offline decryption of backed-up images. The bundle is
      wrapped with your passphrase using PBKDF2 key derivation.
    </p>

    <div class="alert alert-warning gap-2 text-sm mt-4">
      <TriangleAlert class="size-4" />
      <span
        >Keep your key bundle and passphrase secure! If lost, encrypted backups cannot be recovered.</span
      >
    </div>

    <div class="form-control mt-4">
      <label class="label" for="passphrase">
        <span class="label-text font-medium"
          >Passphrase (min {MIN_PASSPHRASE_LENGTH} characters)</span
        >
      </label>
      <div class="flex gap-2">
        <input
          id="passphrase"
          type="password"
          placeholder="Enter a strong passphrase"
          class="input input-bordered flex-1"
          bind:value={passphrase}
          minlength={MIN_PASSPHRASE_LENGTH}
          onkeydown={(e) => {
            if (e.key === 'Enter' && passphrase.length >= MIN_PASSPHRASE_LENGTH) {
              handleExportBundle();
            }
          }}
        />
        <button
          class="btn btn-primary gap-2"
          onclick={handleExportBundle}
          disabled={exporting || !passphrase || passphrase.length < MIN_PASSPHRASE_LENGTH}
        >
          {#if exporting}
            <span class="loading loading-spinner loading-sm"></span>
          {:else}
            <Key class="size-4" />
          {/if}
          Export
        </button>
      </div>
    </div>
  </div>
</div>
