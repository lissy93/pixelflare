<script lang="ts">
  import { onMount } from 'svelte';
  import { getUserSettings, updateUserSettings } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import type { SavedCustomVariant } from '$shared/types';
  import { Trash2, Edit2, X, Check, Sparkles } from '@lucide/svelte';
  import { t, m } from '$lib/utils/language';

  let variants = $state<SavedCustomVariant[]>([]);
  let loading = $state(true);
  let editingId = $state<string | null>(null);
  let editName = $state('');

  onMount(async () => {
    await loadVariants();
  });

  async function loadVariants() {
    try {
      loading = true;
      const settings = await getUserSettings();
      variants = settings.saved_custom_variants;
    } catch (err) {
      handleError(err, {
        operation: 'Load saved variants',
        component: 'SavedVariantsSettings',
        toast: 'Failed to load saved variants',
      });
    } finally {
      loading = false;
    }
  }

  async function handleDelete(variantId: string) {
    try {
      await updateUserSettings({ delete_variant_id: variantId });
      variants = variants.filter((v) => v.id !== variantId);
      toast.success(t(m.settings_saved_variants_delete_success));
    } catch (err) {
      handleError(err, {
        operation: 'Delete variant',
        component: 'SavedVariantsSettings',
        toast: 'Failed to delete variant',
      });
    }
  }

  function startEdit(variant: SavedCustomVariant) {
    editingId = variant.id;
    editName = variant.name;
  }

  function cancelEdit() {
    editingId = null;
    editName = '';
  }

  async function saveEdit(variantId: string) {
    if (!editName.trim()) {
      toast.error(t(m.settings_saved_variants_name_required));
      return;
    }

    try {
      await updateUserSettings({
        update_variant: {
          id: variantId,
          name: editName.trim(),
        },
      });

      variants = variants.map((v) => (v.id === variantId ? { ...v, name: editName.trim() } : v));

      toast.success(t(m.settings_saved_variants_update_success));
      cancelEdit();
    } catch (err) {
      handleError(err, {
        operation: 'Update variant',
        component: 'SavedVariantsSettings',
        toast: 'Failed to update variant',
      });
    }
  }

  function formatParams(params: Record<string, string | number | Record<string, number>>): string {
    const entries = Object.entries(params).filter(
      ([_, value]) => value !== undefined && value !== ''
    );
    if (entries.length === 0) return t(m.settings_saved_variants_no_params);

    return entries
      .map(([key, value]) => {
        if (typeof value === 'object') {
          return `${key}: ${Object.entries(value)
            .map(([k, v]) => `${k}=${v}`)
            .join(', ')}`;
        }
        return `${key}=${value}`;
      })
      .join(', ');
  }
</script>

<div class="space-y-4">
  {#if loading}
    <div class="flex justify-center py-8">
      <span class="loading loading-spinner loading-md"></span>
    </div>
  {:else if variants.length === 0}
    <div class="text-center py-8 text-base-content/60">
      <Sparkles class="w-12 h-12 mx-auto mb-2 opacity-40" />
      <p>{t(m.settings_saved_variants_no_variants)}</p>
      <p class="text-sm mt-2">
        {t(m.settings_saved_variants_create_first)}
      </p>
    </div>
  {:else}
    <div class="space-y-3">
      {#each variants as variant (variant.id)}
        <div class="card bg-base-300 shadow-sm">
          <div class="card-body p-4">
            <div class="flex items-start justify-between gap-4">
              <div class="flex-1 min-w-0">
                {#if editingId === variant.id}
                  <div class="flex gap-2 items-center mb-2">
                    <input
                      type="text"
                      class="input input-sm input-bordered flex-1"
                      bind:value={editName}
                      maxlength="50"
                    />
                    <button
                      type="button"
                      class="btn btn-sm btn-success btn-soft"
                      onclick={() => saveEdit(variant.id)}
                    >
                      <Check class="w-4 h-4" />
                    </button>
                    <button type="button" class="btn btn-sm btn-ghost" onclick={cancelEdit}>
                      <X class="w-4 h-4" />
                    </button>
                  </div>
                {:else}
                  <h3 class="font-semibold text-base mb-2">
                    {variant.name}
                  </h3>
                {/if}
                <p class="text-sm text-base-content/70 font-mono break-all">
                  {formatParams(variant.params)}
                </p>
                <p class="text-xs text-base-content/50 mt-2">
                  {t(m.settings_saved_variants_created)}
                  {new Date(variant.created_at).toLocaleDateString()}
                </p>
              </div>
              {#if editingId !== variant.id}
                <div class="flex gap-2">
                  <button
                    type="button"
                    class="btn btn-sm btn-ghost btn-square"
                    onclick={() => startEdit(variant)}
                    title={t(m.settings_saved_variants_edit)}
                  >
                    <Edit2 class="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    class="btn btn-sm btn-error btn-soft btn-square"
                    onclick={() => handleDelete(variant.id)}
                    title={t(m.settings_saved_variants_delete)}
                  >
                    <Trash2 class="w-4 h-4" />
                  </button>
                </div>
              {/if}
            </div>
          </div>
        </div>
      {/each}
    </div>
    <p class="text-sm text-base-content/60">
      {t(m.settings_saved_variants_count, { count: variants.length, max: 20 })}
    </p>
  {/if}
</div>
