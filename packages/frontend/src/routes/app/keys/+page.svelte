<script lang="ts">
  import { onMount } from 'svelte';
  import { Key, Plus, Trash2 } from 'lucide-svelte';
  import LoadingSpinner from '$lib/components/ui/LoadingSpinner.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import { listApiKeys, createApiKey, revokeApiKey } from '$lib/api/client';
  import { formatDateTime } from '$lib/utils/format';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import type { ApiKeyResource, ApiKeyScope } from '$shared/types';

  let loading = $state(true);
  let keys = $state<ApiKeyResource[]>([]);
  let showModal = $state(false);
  let creating = $state(false);
  let newKey = $state<{ key?: string; scopes: { read: boolean; write: boolean; delete: boolean } }>(
    {
      scopes: { read: true, write: false, delete: false },
    }
  );

  onMount(async () => {
    await loadKeys();
  });

  async function loadKeys() {
    loading = true;
    try {
      const response = await listApiKeys();
      keys = response.data.filter((k) => !k.revoked_at);
    } catch (err) {
      handleError(err, {
        operation: 'Load API keys',
        component: 'KeysPage',
      });
      toast.fromError(err);
    } finally {
      loading = false;
    }
  }

  async function handleCreate() {
    if (creating) return;

    creating = true;
    try {
      const scopes: ApiKeyScope[] = [];
      if (newKey.scopes.read) scopes.push('read');
      if (newKey.scopes.write) scopes.push('write');
      if (newKey.scopes.delete) scopes.push('delete');

      const result = await createApiKey({ scopes });
      newKey.key = result.key;
      toast.success('API key created successfully');
      await loadKeys();
    } catch (err) {
      handleError(err, {
        operation: 'Create API key',
        component: 'KeysPage',
      });
      toast.fromError(err);
    } finally {
      creating = false;
    }
  }

  async function handleRevoke(keyId: string) {
    if (!confirm('Revoke this API key? This action cannot be undone.')) return;

    try {
      await revokeApiKey(keyId);
      toast.success('API key revoked successfully');
      await loadKeys();
    } catch (err) {
      handleError(err, {
        operation: 'Revoke API key',
        component: 'KeysPage',
      });
      toast.fromError(err);
    }
  }

  function closeModal() {
    showModal = false;
    newKey = { scopes: { read: true, write: false, delete: false } };
  }
</script>

<svelte:head>
  <title>API Keys - PixelFlare CDN</title>
</svelte:head>

<div class="space-y-6">
  <div class="flex items-center justify-between">
    <h1 class="text-3xl font-bold">API Keys</h1>
    <button class="btn btn-primary" onclick={() => (showModal = true)}>
      <Plus class="w-4 h-4" />
      New API Key
    </button>
  </div>

  {#if loading}
    <LoadingSpinner />
  {:else if keys.length === 0}
    <EmptyState
      icon={Key}
      title="No API keys"
      description="Create an API key for programmatic access"
    />
  {:else}
    <div class="space-y-4">
      {#each keys as key}
        <div class="card bg-base-200 shadow-md">
          <div class="card-body flex-row items-center justify-between">
            <div>
              <p class="font-mono text-sm">•••••{key.key_id.slice(-8)}</p>
              <p class="text-xs opacity-70 mt-1">
                Scopes: {key.scopes.join(', ')} • Created {formatDateTime(key.created_at)}
              </p>
            </div>
            <button class="btn btn-sm btn-error" onclick={() => handleRevoke(key.key_id)}>
              <Trash2 class="w-4 h-4" />
            </button>
          </div>
        </div>
      {/each}
    </div>
  {/if}
</div>

<!-- Modal -->
<dialog class="modal" class:modal-open={showModal}>
  <div class="modal-box">
    <h3 class="font-bold text-lg mb-4">Create API Key</h3>

    {#if newKey.key}
      <div class="alert alert-success mb-4">
        <div class="w-full">
          <p class="font-semibold mb-2">API Key Created</p>
          <p class="text-sm mb-2">Copy this key now - it won't be shown again:</p>
          <code class="block p-2 bg-base-300 rounded text-xs break-all">
            {newKey.key}
          </code>
        </div>
      </div>
      <div class="modal-action">
        <button class="btn btn-primary w-full" onclick={closeModal}>Done</button>
      </div>
    {:else}
      <form
        onsubmit={(e) => {
          e.preventDefault();
          handleCreate();
        }}
        class="space-y-4"
      >
        <div class="form-control">
          <div class="label">
            <span class="label-text font-medium">Scopes</span>
          </div>
          <div class="space-y-2">
            <label class="label cursor-pointer justify-start gap-3">
              <input type="checkbox" bind:checked={newKey.scopes.read} class="checkbox" />
              <span class="label-text">Read (view images and albums)</span>
            </label>
            <label class="label cursor-pointer justify-start gap-3">
              <input type="checkbox" bind:checked={newKey.scopes.write} class="checkbox" />
              <span class="label-text">Write (upload and edit)</span>
            </label>
            <label class="label cursor-pointer justify-start gap-3">
              <input type="checkbox" bind:checked={newKey.scopes.delete} class="checkbox" />
              <span class="label-text">Delete (remove images)</span>
            </label>
          </div>
        </div>

        <div class="modal-action">
          <button type="button" class="btn" onclick={closeModal} disabled={creating}>Cancel</button>
          <button type="submit" class="btn btn-primary" disabled={creating}>
            {creating ? 'Creating...' : 'Create Key'}
          </button>
        </div>
      </form>
    {/if}
  </div>
  <form method="dialog" class="modal-backdrop">
    <button onclick={closeModal}>close</button>
  </form>
</dialog>
