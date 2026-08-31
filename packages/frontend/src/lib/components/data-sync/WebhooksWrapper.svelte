<script lang="ts">
  import { onMount } from 'svelte';
  import { Webhook, Plus, BookText, AlertCircle, RefreshCw } from '@lucide/svelte';
  import LoadingSpinner from '$lib/components/ui/LoadingSpinner.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';
  import { listWebhooks, createWebhook, updateWebhook, deleteWebhook } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import type { WebhookResource, CreateWebhookRequest, UpdateWebhookRequest } from '$shared/types';
  import WebhookCard from './webhooks/WebhookCard.svelte';
  import CreateWebhookModal from './webhooks/CreateWebhookModal.svelte';

  let loading = $state(true);
  let error = $state<string | null>(null);
  let webhooks = $state<WebhookResource[]>([]);
  let showCreateModal = $state(false);
  let creating = $state(false);
  let generatedSecret = $state<string | undefined>();

  // Confirm dialog state
  let showConfirmDialog = $state(false);
  let webhookToDelete = $state<string | null>(null);

  onMount(async () => {
    await loadWebhooks();
  });

  async function loadWebhooks() {
    loading = true;
    error = null;
    try {
      const response = await listWebhooks();
      webhooks = response.data;
    } catch (err) {
      error = err instanceof Error ? err.message : 'Failed to load webhooks';
      handleError(err, {
        operation: 'Load webhooks',
        component: 'WebhooksWrapper',
        toast: 'Failed to load webhooks',
      });
    } finally {
      loading = false;
    }
  }

  async function handleCreate(data: CreateWebhookRequest) {
    if (creating) return;

    creating = true;
    try {
      const result = await createWebhook(data);
      generatedSecret = result.secret;

      toast.success('Webhook created successfully');
      await loadWebhooks();
    } catch (err) {
      handleError(err, {
        operation: 'Create webhook',
        component: 'WebhooksWrapper',
        toast: 'Failed to create webhook',
      });
    } finally {
      creating = false;
    }
  }

  async function handleUpdate(id: string, data: UpdateWebhookRequest) {
    try {
      await updateWebhook(id, data);
      toast.success('Webhook updated successfully');
      await loadWebhooks();
    } catch (err) {
      handleError(err, {
        operation: 'Update webhook',
        component: 'WebhooksWrapper',
        toast: 'Failed to update webhook',
      });
    }
  }

  function handleDeleteClick(webhookId: string) {
    webhookToDelete = webhookId;
    showConfirmDialog = true;
  }

  async function confirmDelete() {
    if (!webhookToDelete) return;

    showConfirmDialog = false;
    try {
      await deleteWebhook(webhookToDelete);
      toast.success('Webhook deleted successfully');
      await loadWebhooks();
    } catch (err) {
      handleError(err, {
        operation: 'Delete webhook',
        component: 'WebhooksWrapper',
        toast: 'Failed to delete webhook',
      });
    } finally {
      webhookToDelete = null;
    }
  }

  function cancelDelete() {
    showConfirmDialog = false;
    webhookToDelete = null;
  }

  function closeCreateModal() {
    showCreateModal = false;
    generatedSecret = undefined;
  }
</script>

<div class="space-y-6">
  <!-- Header -->
  <div class="flex items-center justify-between flex-col sm:flex-row gap-4 mb-0 mt-0 xl:mt-[-2rem]">
    <div></div>
    <div class="flex gap-2">
      <a
        class="btn btn-secondary"
        href="https://docs.pixflare.net"
        target="_blank"
        rel="noopener noreferrer"
      >
        <BookText class="w-4 h-4" />
        Documentation
      </a>
      <button type="button" class="btn btn-primary" onclick={() => (showCreateModal = true)}>
        <Webhook class="w-4 h-4" />
        New Webhook
      </button>
    </div>
  </div>

  <!-- Intro Section -->
  <section id="webhooks-intro" aria-labelledby="intro-heading">
    <h2 id="intro-heading" class="text-xl font-semibold mb-2">About Webhooks</h2>
    <div class="bg-base-200 p-4 rounded-lg">
      <p class="text-sm opacity-80">
        Webhooks allow you to receive real-time notifications when events occur in your account.
        Configure endpoints to be notified of image uploads, updates, deletions, and album changes.
        All webhook requests are signed with HMAC-SHA256 for security.
      </p>
    </div>
  </section>

  <!-- Webhooks Section -->
  <section id="webhooks-list" aria-labelledby="webhooks-heading">
    <h2 id="webhooks-heading" class="text-xl font-semibold mb-2">Your Webhooks</h2>
    {#if loading}
      <LoadingSpinner />
    {:else if error}
      <EmptyState
        icon={AlertCircle}
        title="Failed to load webhooks"
        fullWidth={true}
        description={error}
        actionText="Retry"
        actionIcon={RefreshCw}
        actionOnClick={loadWebhooks}
      />
    {:else if webhooks.length === 0}
      <EmptyState
        icon={Webhook}
        title="No webhooks configured"
        fullWidth={true}
        description="Create your first webhook to receive real-time notifications"
        actionText="Create Webhook"
        actionIcon={Plus}
        actionOnClick={() => (showCreateModal = true)}
      />
    {:else}
      <div class="space-y-4" role="list" aria-label="Webhooks">
        {#each webhooks as webhook (webhook.id)}
          <div role="listitem">
            <WebhookCard {webhook} onDelete={handleDeleteClick} onUpdate={handleUpdate} />
          </div>
        {/each}
      </div>
    {/if}
  </section>
</div>

<!-- Create Modal -->
<CreateWebhookModal
  bind:open={showCreateModal}
  {creating}
  {generatedSecret}
  onClose={closeCreateModal}
  onCreate={handleCreate}
/>

<!-- Confirm Delete Dialog -->
<ConfirmDialog
  bind:isOpen={showConfirmDialog}
  title="Delete Webhook"
  message="Are you sure you want to delete this webhook? This action cannot be undone."
  confirmLabel="Delete"
  cancelLabel="Cancel"
  variant="danger"
  onConfirm={confirmDelete}
  onCancel={cancelDelete}
/>
