<script lang="ts">
  import Modal from '$lib/components/ui/Modal.svelte';
  import { updateUserSettings } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import { Save, X } from '@lucide/svelte';
  import type { CustomTransformParams } from '$lib/utils/embedCodes';
  import { t, m } from '$lib/utils/language';

  interface Props {
    isOpen: boolean;
    params: CustomTransformParams;
    onClose: () => void;
    onSaved: () => void;
  }

  const { isOpen, params, onClose, onSaved }: Props = $props();

  let name = $state('');
  let loading = $state(false);
  let error = $state<string | null>(null);

  const paramEntries = $derived(
    Object.entries(params).filter(([_, value]) => value !== undefined && value !== '')
  );

  async function handleSave() {
    error = null;

    if (!name.trim()) {
      error = t(m.image_variant_name_required);
      return;
    }

    if (name.length > 50) {
      error = t(m.settings_saved_variants_name_too_long);
      return;
    }

    if (!/^[a-zA-Z0-9\s\-_]+$/.test(name)) {
      error = t(m.settings_saved_variants_name_invalid);
      return;
    }

    loading = true;

    try {
      await updateUserSettings({
        saved_custom_variant: {
          name: name.trim(),
          params: params as unknown as Record<string, string | number | Record<string, number>>,
        },
      });

      toast.success(t(m.settings_saved_variants_create_success));
      onSaved();
      onClose();
      name = '';
    } catch (err) {
      handleError(err, {
        operation: 'Save custom variant',
        component: 'SaveCustomVariantModal',
      });
      const errorMessage =
        err instanceof Error ? err.message : t(m.settings_saved_variants_save_failed);
      error = errorMessage;
      toast.error(errorMessage);
    } finally {
      loading = false;
    }
  }

  function handleCancel() {
    name = '';
    error = null;
    onClose();
  }

  function formatParamValue(value: string | number | Record<string, number>): string {
    if (typeof value === 'object') {
      return Object.entries(value)
        .map(([k, v]) => `${k}: ${v}`)
        .join(', ');
    }
    return String(value);
  }
</script>

<Modal {isOpen} onClose={handleCancel} title={t(m.image_variant_save)} maxWidth="md">
  {#snippet children()}
    <div class="space-y-4">
      <p class="text-sm text-base-content/70">
        {t(m.settings_saved_variants_save_description)}
        <a href="/app/settings/embed-settings" class="link link-primary">
          {t(m.settings_embed_settings_title)}
        </a>
        {t(m.common_page)}.
      </p>

      <div class="form-control">
        <label for="variant-name" class="label">
          <span class="label-text">{t(m.image_variant_name)}</span>
        </label>
        <input
          id="variant-name"
          type="text"
          class="input input-bordered w-full"
          class:input-error={error}
          bind:value={name}
          placeholder={t(m.image_variant_name_placeholder)}
          maxlength="50"
          disabled={loading}
        />
        {#if error}
          <label for="variant-name" class="label">
            <span class="label-text-alt text-error">{error}</span>
          </label>
        {/if}
      </div>

      <div class="form-control">
        <div class="label">
          <span class="label-text">{t(m.embed_transformParameters)}</span>
        </div>
        <div class="bg-base-200 rounded-lg p-3 space-y-1">
          {#if paramEntries.length === 0}
            <p class="text-sm text-base-content/60">{t(m.embed_noParameters)}</p>
          {:else}
            {#each paramEntries as [key, value]}
              <div class="flex items-center justify-between text-sm">
                <span class="font-mono text-primary">{key}</span>
                <span class="text-base-content/70">{formatParamValue(value)}</span>
              </div>
            {/each}
          {/if}
        </div>
      </div>
    </div>
  {/snippet}

  {#snippet actions()}
    <div class="flex w-full justify-between gap-2">
      <button type="button" class="btn" onclick={handleCancel} disabled={loading}>
        <X class="w-4 h-4" />
        {t(m.common_cancel)}
      </button>
      <button type="button" class="btn btn-primary" onclick={handleSave} disabled={loading}>
        {#if loading}
          <span class="loading loading-spinner loading-sm"></span>
          {t(m.image_variant_saving)}
        {:else}
          <Save class="w-4 h-4" />
          {t(m.image_variant_save_button)}
        {/if}
      </button>
    </div>
  {/snippet}
</Modal>
