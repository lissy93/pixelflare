<script lang="ts">
  import { onMount } from 'svelte';
  import { BookText, Key, KeyRound, Plus } from '@lucide/svelte';
  import LoadingSpinner from '$lib/components/ui/LoadingSpinner.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';
  import { listApiKeys, createApiKey, revokeApiKey } from '$lib/api/client';
  import { API_BASE_URL } from '$lib/api/config';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import { t, m } from '$lib/utils/language';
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
        toast: 'Failed to load API keys',
      });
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
        toast: 'Failed to create API key',
      });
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
        toast: 'Failed to revoke API key',
      });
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
        {t(m.api_keys_docs)}
      </a>
      <button type="button" class="btn btn-primary" onclick={() => (showCreateModal = true)}>
        <KeyRound class="w-4 h-4" />
        {t(m.api_keys_new_key)}
      </button>
    </div>
  </div>

  <!-- Intro Section -->
  <section id="api-intro" aria-labelledby="intro-heading">
    <h2 id="intro-heading" class="text-xl font-semibold mb-2">{t(m.api_keys_intro_title)}</h2>
    <APIKeysIntro baseUrl={fullApiBaseUrl} />
  </section>

  <!-- Keys Section -->
  <section id="api-keys" aria-labelledby="keys-heading">
    <h2 id="keys-heading" class="text-xl font-semibold mb-2">{t(m.api_keys_your_keys)}</h2>
    {#if loading}
      <LoadingSpinner />
    {:else if keys.length === 0}
      <EmptyState
        icon={Key}
        title={t(m.api_keys_no_keys)}
        fullWidth={true}
        description={t(m.api_keys_description)}
        actionText={t(m.api_keys_create_key)}
        actionIcon={Plus}
        actionOnClick={() => (showCreateModal = true)}
      />
    {:else}
      <div class="space-y-4" role="list" aria-label={t(m.apiKeys_apiKeys)}>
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
  title={t(m.api_keys_revoke_title)}
  message={t(m.api_keys_revoke_message)}
  confirmLabel={t(m.api_keys_revoke_button)}
  cancelLabel={t(m.common_cancel)}
  variant="danger"
  onConfirm={confirmRevoke}
  onCancel={cancelRevoke}
/>
