<script lang="ts">
  import { exportKeyBundle } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import type { EncryptionStatusResponse } from '@pixflare/shared/types';
  import { Download, Key, TriangleAlert } from '@lucide/svelte';
  import { t, m } from '$lib/utils/language';

  interface Props {
    status: EncryptionStatusResponse | null;
  }

  const { status: _status }: Props = $props();

  let exporting = $state(false);
  let passphrase = $state('');

  const MIN_PASSPHRASE_LENGTH = 8;

  async function handleExportBundle() {
    if (!passphrase || passphrase.length < MIN_PASSPHRASE_LENGTH) {
      toast.error(
        t(m.settings_encryption_export_password_length_error, { length: MIN_PASSPHRASE_LENGTH })
      );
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
      toast.success(t(m.settings_encryption_export_success));
    } catch (err) {
      handleError(err, {
        operation: 'Export key bundle',
        component: 'ExportKeyBundle',
        toast: 'Failed to export key bundle',
      });
    } finally {
      exporting = false;
    }
  }
</script>

<div class="card bg-base-200">
  <div class="card-body">
    <h2 class="card-title">
      <Download class="size-5" />
      {t(m.settings_encryption_export_keys)}
    </h2>
    <p class="text-sm opacity-80">
      {t(m.settings_encryption_export_description)}
    </p>

    <div class="alert alert-warning gap-2 text-sm mt-4">
      <TriangleAlert class="size-4" />
      <span>{t(m.settings_encryption_export_warning)}</span>
    </div>

    <div class="form-control mt-4">
      <label class="label" for="passphrase">
        <span class="label-text font-medium">
          {t(m.settings_encryption_export_password_label)} ({t(m.form_validation_minLength, {
            min: MIN_PASSPHRASE_LENGTH,
          })})
        </span>
      </label>
      <div class="flex gap-2">
        <input
          id="passphrase"
          type="password"
          placeholder={t(m.settings_encryption_export_password_placeholder)}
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
          {t(m.common_download)}
        </button>
      </div>
    </div>
  </div>
</div>
