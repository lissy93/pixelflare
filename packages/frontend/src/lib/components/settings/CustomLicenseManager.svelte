<script lang="ts">
  import { onMount } from 'svelte';
  import { Plus, Pencil, Trash2, X, Check, User, BadgeInfo } from 'lucide-svelte';
  import Input from '$lib/components/form/Input.svelte';
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
  import { licenseStore } from '$lib/stores/library-state/licenses.svelte';
  import { tooltip } from '$lib/actions/tooltip';
  import {
    MAX_LICENSE_NAME_LENGTH,
    MAX_COPYRIGHT_NOTICE_LENGTH,
    MAX_SPDX_IDENTIFIER_LENGTH,
    MAX_AUTHOR_LENGTH,
  } from '@pixflare/config';
  import toast from '$lib/components/ui/Toast';
  import { t, m } from '$lib/utils/language';

  interface Props {
    ondelete?: (deletedKey: string) => void;
  }

  /* eslint-disable prefer-const */
  let { ondelete }: Props = $props();
  /* eslint-enable prefer-const */

  let showForm = $state(false);
  let editingId = $state<string | null>(null);
  let saving = $state(false);
  let deleteConfirmId = $state<string | null>(null);
  let deleting = $state<string | null>(null);

  let formName = $state('');
  let formSpdx = $state('');
  let formCopyright = $state('');
  let formAuthor = $state('');
  let formAttribution = $state(false);
  let formCommercial = $state(true);
  let formDerivatives = $state(true);
  let formShareAlike = $state(false);

  onMount(() => {
    licenseStore.load();
  });

  function resetForm() {
    formName = '';
    formSpdx = '';
    formCopyright = '';
    formAuthor = '';
    formAttribution = false;
    formCommercial = true;
    formDerivatives = true;
    formShareAlike = false;
    editingId = null;
    showForm = false;
  }

  function startEdit(license: (typeof licenseStore.customLicenses)[0]) {
    editingId = license.id;
    formName = license.name;
    formSpdx = license.spdx_identifier || '';
    formCopyright = license.copyright_notice || '';
    formAuthor = license.author || '';
    formAttribution = license.attribution_required;
    formCommercial = license.commercial_use;
    formDerivatives = license.derivatives_allowed;
    formShareAlike = license.share_alike;
    showForm = true;
  }

  async function handleSubmit() {
    if (!formName.trim()) {
      toast.error(t(m.settings_customLicenses_nameRequired));
      return;
    }

    saving = true;
    try {
      const data = {
        name: formName.trim(),
        spdx_identifier: formSpdx.trim() || undefined,
        copyright_notice: formCopyright.trim() || undefined,
        author: formAuthor.trim() || undefined,
        attribution_required: formAttribution,
        commercial_use: formCommercial,
        derivatives_allowed: formDerivatives,
        share_alike: formShareAlike,
      };

      if (editingId) {
        await licenseStore.update(editingId, data);
        toast.success(t(m.settings_customLicenses_updated));
      } else {
        await licenseStore.create(data);
        toast.success(t(m.settings_customLicenses_created));
      }
      resetForm();
    } catch (err) {
      const message = err instanceof Error ? err.message : t(m.settings_customLicenses_saveFailed);
      toast.error(message);
    } finally {
      saving = false;
    }
  }

  async function handleDelete(id: string) {
    deleting = id;
    try {
      await licenseStore.remove(id, ondelete);
      deleteConfirmId = null;
      toast.success(t(m.settings_customLicenses_deleted));
    } catch (err) {
      const message =
        err instanceof Error ? err.message : t(m.settings_customLicenses_deleteFailed);
      toast.error(message);
    } finally {
      deleting = null;
    }
  }
</script>

<SettingsCard
  id="custom-licenses"
  title={t(m.settings_customLicenses_title)}
  description={t(m.settings_customLicenses_description)}
>
  <div class="mt-4 space-y-3">
    {#each licenseStore.customLicenses as license (license.id)}
      <div class="bg-base-300 rounded-lg p-3">
        <div class="flex items-center justify-between">
          <div>
            <span class="font-medium">{license.name}</span>
            {#if license.spdx_identifier}
              <span class="badge badge-ghost badge-sm ml-2">{license.spdx_identifier}</span>
            {/if}
          </div>
          <div class="flex gap-1">
            <button
              type="button"
              class="btn btn-ghost btn-xs"
              onclick={() => startEdit(license)}
              aria-label="Edit {license.name}"
            >
              <Pencil class="w-3.5 h-3.5" />
            </button>
            {#if deleteConfirmId === license.id}
              <button
                type="button"
                class="btn btn-error btn-xs"
                onclick={() => handleDelete(license.id)}
                disabled={deleting === license.id}
                aria-label="Confirm delete {license.name}"
              >
                {#if deleting === license.id}
                  <span class="loading loading-spinner loading-xs"></span>
                {:else}
                  <Check class="w-3.5 h-3.5" />
                {/if}
                {t(m.common_confirm)}
              </button>
              <button
                type="button"
                class="btn btn-ghost btn-xs"
                onclick={() => (deleteConfirmId = null)}
                disabled={deleting === license.id}
                aria-label={t(m.common_cancel)}
              >
                <X class="w-3.5 h-3.5" />
              </button>
            {:else}
              <button
                type="button"
                class="btn btn-ghost btn-xs text-error"
                onclick={() => (deleteConfirmId = license.id)}
                aria-label="Delete {license.name}"
              >
                <Trash2 class="w-3.5 h-3.5" />
              </button>
            {/if}
          </div>
        </div>

        {#if license.author}
          <p class="text-xs opacity-60 mt-1 flex gap-2">
            <User size="16" />
            {license.author}
          </p>
        {/if}
        {#if license.copyright_notice}
          <p class="text-xs opacity-60 mt-1 flex gap-2">
            <BadgeInfo size="16" />
            {license.copyright_notice}
          </p>
        {/if}

        <div class="flex gap-2 mt-2 flex-wrap">
          <span
            class="badge badge-xs cursor-help"
            class:badge-success={license.commercial_use}
            class:badge-error={!license.commercial_use}
            use:tooltip={t(m.settings_customLicenses_commercialTooltip)}
          >
            {license.commercial_use
              ? t(m.settings_customLicenses_commercial)
              : t(m.settings_customLicenses_nonCommercial)}
          </span>
          <span
            class="badge badge-xs cursor-help"
            class:badge-success={license.derivatives_allowed}
            class:badge-error={!license.derivatives_allowed}
            use:tooltip={t(m.settings_customLicenses_derivativesTooltip)}
          >
            {license.derivatives_allowed
              ? t(m.settings_customLicenses_derivatives)
              : t(m.settings_customLicenses_noDerivatives)}
          </span>
          {#if license.attribution_required}
            <span
              class="badge badge-xs badge-warning cursor-help"
              use:tooltip={t(m.settings_customLicenses_attributionTooltip)}
            >
              {t(m.settings_customLicenses_attribution)}
            </span>
          {/if}
          {#if license.share_alike}
            <span
              class="badge badge-xs badge-info cursor-help"
              use:tooltip={t(m.settings_customLicenses_shareAlikeTooltip)}
            >
              {t(m.settings_customLicenses_shareAlike)}
            </span>
          {/if}
        </div>
      </div>
    {/each}

    {#if licenseStore.customLicenses.length === 0 && !showForm}
      <p class="text-sm opacity-60">{t(m.settings_customLicenses_empty)}</p>
    {/if}

    {#if showForm}
      <div class="bg-base-300 rounded-lg p-4 space-y-3">
        <h4 class="font-medium text-sm">
          {editingId
            ? t(m.settings_customLicenses_editTitle)
            : t(m.settings_customLicenses_newTitle)}
        </h4>

        <Input
          id="license-name"
          label={t(m.settings_customLicenses_name)}
          bind:value={formName}
          required
          maxlength={MAX_LICENSE_NAME_LENGTH}
          placeholder={t(m.settings_customLicenses_namePlaceholder)}
          hint="Max {MAX_LICENSE_NAME_LENGTH} characters"
        />

        <Input
          id="license-spdx"
          label={t(m.settings_customLicenses_spdx)}
          bind:value={formSpdx}
          maxlength={MAX_SPDX_IDENTIFIER_LENGTH}
          placeholder={t(m.settings_customLicenses_spdxPlaceholder)}
          hint="Optional. Max {MAX_SPDX_IDENTIFIER_LENGTH} characters"
        />

        <div class="form-control w-full">
          <label for="license-copyright" class="label">
            <span class="label-text font-medium">{t(m.settings_customLicenses_copyright)}</span>
          </label>
          <textarea
            id="license-copyright"
            bind:value={formCopyright}
            placeholder={t(m.settings_customLicenses_copyrightPlaceholder)}
            rows="2"
            class="textarea textarea-bordered w-full focus:textarea-primary focus:outline-none transition-colors duration-200"
            maxlength={MAX_COPYRIGHT_NOTICE_LENGTH}
          ></textarea>
          <label for="license-copyright" class="label">
            <span class="label-text-alt opacity-70"
              >Optional. Max {MAX_COPYRIGHT_NOTICE_LENGTH} characters</span
            >
          </label>
        </div>

        <Input
          id="license-author"
          label={t(m.settings_customLicenses_author)}
          bind:value={formAuthor}
          maxlength={MAX_AUTHOR_LENGTH}
          placeholder={t(m.settings_customLicenses_authorPlaceholder)}
          hint="{t(m.settings_customLicenses_authorHint)} Max {MAX_AUTHOR_LENGTH} characters"
        />

        <h4 class="font-medium mb-1">{t(m.settings_customLicenses_restrictions)}</h4>
        <p class="label-text-alt opacity-50 text-wrap">
          {t(m.settings_customLicenses_restrictionsHint)}
        </p>
        <div class="grid grid-cols-2 gap-3">
          <label class="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" bind:checked={formAttribution} class="checkbox checkbox-sm" />
            <span class="text-sm" use:tooltip={t(m.settings_customLicenses_attributionTooltip)}>
              {t(m.settings_customLicenses_attribution)}
            </span>
          </label>
          <label class="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" bind:checked={formCommercial} class="checkbox checkbox-sm" />
            <span class="text-sm" use:tooltip={t(m.settings_customLicenses_commercialTooltip)}>
              {t(m.settings_customLicenses_commercial)}
            </span>
          </label>
          <label class="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" bind:checked={formDerivatives} class="checkbox checkbox-sm" />
            <span class="text-sm" use:tooltip={t(m.settings_customLicenses_derivativesTooltip)}>
              {t(m.settings_customLicenses_derivatives)}
            </span>
          </label>
          <label class="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" bind:checked={formShareAlike} class="checkbox checkbox-sm" />
            <span class="text-sm" use:tooltip={t(m.settings_customLicenses_shareAlikeTooltip)}>
              {t(m.settings_customLicenses_shareAlike)}
            </span>
          </label>
        </div>

        <div class="flex gap-2 justify-end">
          <button type="button" class="btn btn-ghost btn-sm" onclick={resetForm} disabled={saving}>
            {t(m.common_cancel)}
          </button>
          <button
            type="button"
            class="btn btn-primary btn-sm"
            onclick={handleSubmit}
            disabled={saving}
          >
            {#if saving}
              <span class="loading loading-spinner loading-xs"></span>
            {/if}
            {editingId ? t(m.common_update) : t(m.common_create)}
          </button>
        </div>
      </div>
    {:else}
      <button type="button" class="btn btn-primary btn-sm gap-2" onclick={() => (showForm = true)}>
        <Plus class="w-4 h-4" />
        {t(m.settings_customLicenses_add)}
      </button>
    {/if}
  </div>
</SettingsCard>
