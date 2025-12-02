<script lang="ts">
  import { onMount } from 'svelte';
  import { BookText, Key, KeyRound, Plus } from 'lucide-svelte';
  import LoadingSpinner from '$lib/components/ui/LoadingSpinner.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';
  import { listApiKeys, createApiKey, revokeApiKey } from '$lib/api/client';
  import { API_BASE_URL } from '$lib/api/config';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import type { ApiKeyResource, ApiKeyScope } from '$shared/types';
  import APIKeyCard from './api-keys/APIKeyCard.svelte';
  import APIKeysIntro from './api-keys/APIKeysIntro.svelte';
  import CreateAPIKeyModal from './api-keys/CreateAPIKeyModal.svelte';

  let loading = $state(true);
  let keys = $state<ApiKeyResource[]>([]);
  let showCreateModal = $state(false);
  let creating = $state(false);
  let generatedKey = $state<string | undefined>();

  // Confirm dialog state
  let showConfirmDialog = $state(false);
  let keyToRevoke = $state<string | null>(null);

  let fullApiBaseUrl = $state<string>(API_BASE_URL);

  onMount(async () => {
    await loadKeys();
    fullApiBaseUrl = API_BASE_URL.startsWith('http')
      ? API_BASE_URL
      : `${window.location.origin}${API_BASE_URL}`;
  });

  async function loadKeys() {
    loading = true;
    try {
      const response = await listApiKeys();
      keys = response.data.filter((k) => !k.revoked_at);
    } catch (err) {
      handleError(err, {
        operation: 'Load API keys',
        component: 'APIKeysWrapper',
      });
      toast.fromError(err);
    } finally {
      loading = false;
    }
  }

  async function handleCreate(
    scopes: ApiKeyScope[],
    name?: string,
    expiresInDays?: number,
    allowedIps?: string[]
  ) {
    if (creating) return;

    creating = true;
    try {
      const result = await createApiKey({
        scopes,
        name,
        expires_in_days: expiresInDays,
        allowed_ips: allowedIps,
      });
      generatedKey = result.key;

      toast.success('API key created successfully');
      await loadKeys();
    } catch (err) {
      handleError(err, {
        operation: 'Create API key',
        component: 'APIKeysWrapper',
      });
      toast.fromError(err);
    } finally {
      creating = false;
    }
  }

  function handleRevokeClick(keyId: string) {
    keyToRevoke = keyId;
    showConfirmDialog = true;
  }

  async function confirmRevoke() {
    if (!keyToRevoke) return;

    showConfirmDialog = false;
    try {
      await revokeApiKey(keyToRevoke);
      toast.success('API key revoked successfully');
      await loadKeys();
    } catch (err) {
      handleError(err, {
        operation: 'Revoke API key',
        component: 'APIKeysWrapper',
      });
      toast.fromError(err);
    } finally {
      keyToRevoke = null;
    }
  }

  function cancelRevoke() {
    showConfirmDialog = false;
    keyToRevoke = null;
  }

  function closeCreateModal() {
    showCreateModal = false;
    generatedKey = undefined;
  }
</script>

<div class="space-y-6">
  <!-- Header -->
  <div class="flex items-center justify-between flex-col sm:flex-row gap-4 mb-0 mt-0 xl:mt-[-2rem]">
    <div></div>
    <div class="flex gap-2">
      <a
        class="btn btn-secondary"
        href="{fullApiBaseUrl}/v1/docs"
        target="_blank"
        rel="noopener noreferrer"
      >
        <BookText class="w-4 h-4" />
        API Docs
      </a>
      <button type="button" class="btn btn-primary" onclick={() => (showCreateModal = true)}>
        <KeyRound class="w-4 h-4" />
        New Key
      </button>
    </div>
  </div>

  <!-- Intro Section -->
  <section aria-labelledby="intro-heading">
    <h2 id="intro-heading" class="text-xl font-semibold mb-2">Introduction</h2>
    <APIKeysIntro baseUrl={fullApiBaseUrl} />
  </section>

  <!-- Keys Section -->
  <section aria-labelledby="keys-heading">
    <h2 id="keys-heading" class="text-xl font-semibold mb-2">Your API Keys</h2>
    {#if loading}
      <LoadingSpinner />
    {:else if keys.length === 0}
      <EmptyState
        icon={Key}
        title="No API keys"
        fullWidth={true}
        description="Create an API key for programmatic access"
        actionText="Create a key"
        actionIcon={Plus}
        actionOnClick={() => (showCreateModal = true)}
      />
    {:else}
      <div class="space-y-4" role="list" aria-label="API keys">
        {#each keys as key (key.key_id)}
          <div role="listitem">
            <APIKeyCard apiKey={key} onRevoke={handleRevokeClick} />
          </div>
        {/each}
      </div>
    {/if}
  </section>
</div>

<!-- Create Modal -->
<CreateAPIKeyModal
  bind:open={showCreateModal}
  {creating}
  {generatedKey}
  onClose={closeCreateModal}
  onCreate={handleCreate}
/>

<!-- Confirm Delete Dialog -->
<ConfirmDialog
  bind:isOpen={showConfirmDialog}
  title="Revoke API Key?"
  message="This will permanently revoke the API key and reject all future requests made with it. This action cannot be undone."
  confirmLabel="Revoke Key"
  cancelLabel="Cancel"
  variant="danger"
  onConfirm={confirmRevoke}
  onCancel={cancelRevoke}
/>
