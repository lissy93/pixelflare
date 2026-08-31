<script lang="ts">
  import { UserX, TriangleAlert } from '@lucide/svelte';
  import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';
  import { deleteAccount } from '$lib/api/client';
  import toast from '$lib/components/ui/Toast';
  import { handleError } from '$lib/utils/errors';
  import { authStore } from '$lib/stores/auth.svelte';
  import { fade, fly } from 'svelte/transition';

  let showFirstDialog = $state(false);
  let showFinalDialog = $state(false);
  let deleting = $state(false);
  let confirmText = $state('');

  const isConfirmValid = $derived(confirmText === 'DELETE MY ACCOUNT');

  function handleDeleteClick() {
    showFirstDialog = true;
  }

  function handleFirstConfirm() {
    showFirstDialog = false;
    showFinalDialog = true;
  }

  function cancelFirst() {
    showFirstDialog = false;
  }

  async function confirmFinalDelete() {
    if (!isConfirmValid) {
      toast.error('Please type "DELETE MY ACCOUNT" to confirm');
      return;
    }

    showFinalDialog = false;
    deleting = true;

    try {
      await deleteAccount();

      toast.success('Account deleted successfully. Logging out...');

      // Clear auth session and redirect
      await authStore.logout();
    } catch (err) {
      handleError(err, {
        operation: 'Delete account',
        component: 'DeleteAccountCard',
        toast: 'Failed to delete account',
      });
      deleting = false;
    }
  }

  function cancelFinal() {
    showFinalDialog = false;
    confirmText = '';
  }

  function handleKeydown(event: KeyboardEvent) {
    if (showFinalDialog && event.key === 'Escape') {
      cancelFinal();
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} />

<div id="delete-account" class="card bg-base-200 border-2 border-error/20">
  <div class="card-body">
    <h3 class="card-title text-lg text-error flex items-center gap-2">
      <TriangleAlert class="w-5 h-5" />
      Delete Account
    </h3>
    <p class="text-sm text-base-content/70">
      Permanently delete your account and all associated data. This action cannot be undone.
    </p>

    <div class="divider"></div>

    <div class="space-y-4">
      <div class="alert alert-warning">
        <TriangleAlert class="w-5 h-5" />
        <div class="text-sm">
          <p class="font-semibold mb-1">This will permanently delete:</p>
          <ul class="list-disc list-inside space-y-1 opacity-90">
            <li>All images and metadata</li>
            <li>All albums and tags</li>
            <li>All API keys and webhooks</li>
            <li>All settings and configurations</li>
            <li>Your account and authentication</li>
            <li>Active subscriptions (if any)</li>
          </ul>
        </div>
      </div>

      <button
        type="button"
        onclick={handleDeleteClick}
        disabled={deleting}
        class="btn btn-error btn-outline gap-2"
      >
        {#if deleting}
          <span class="loading loading-spinner loading-sm"></span>
          Deleting Account...
        {:else}
          <UserX class="w-4 h-4" />
          Delete My Account
        {/if}
      </button>
    </div>
  </div>
</div>

<!-- First confirmation dialog -->
<ConfirmDialog
  bind:isOpen={showFirstDialog}
  title="Are you absolutely sure?"
  message="This action cannot be undone. All your data will be permanently deleted after 30 days. Please confirm that you want to proceed with account deletion."
  confirmLabel="Yes, I want to delete my account"
  cancelLabel="Cancel"
  variant="warning"
  requireCheckbox={true}
  checkboxLabel="I understand this will permanently delete my account and all data"
  onConfirm={handleFirstConfirm}
  onCancel={cancelFirst}
/>

<!-- Final confirmation dialog with type-to-confirm -->
{#if showFinalDialog}
  <div class="modal modal-open" role="dialog" aria-modal="true" transition:fade={{ duration: 200 }}>
    <!-- Backdrop -->
    <div
      role="presentation"
      class="modal-backdrop bg-black/50"
      onclick={cancelFinal}
      transition:fade={{ duration: 200 }}
    ></div>

    <!-- Dialog Content -->
    <div
      class="modal-box w-full max-w-none m-0 rounded-none absolute top-0 md:relative md:max-w-md md:rounded-2xl"
      transition:fly={{ y: -50, duration: 200, opacity: 0 }}
    >
      <div class="flex gap-4">
        <div class="flex-shrink-0">
          <TriangleAlert class="w-6 h-6 text-error" />
        </div>
        <div class="flex-1 min-w-0">
          <h3 class="text-lg font-bold mb-2">Final Confirmation</h3>
          <p class="opacity-80 text-sm mb-4">
            This is your last chance to cancel. Type <strong>DELETE MY ACCOUNT</strong> below to confirm
            permanent account deletion.
          </p>

          <div class="form-control">
            <label for="confirm-text" class="label">
              <span class="label-text font-medium">Type DELETE MY ACCOUNT</span>
            </label>
            <input
              id="confirm-text"
              type="text"
              bind:value={confirmText}
              placeholder="DELETE MY ACCOUNT"
              class="input input-bordered w-full font-mono"
              autocomplete="off"
            />
          </div>
        </div>
      </div>

      <div class="modal-action mt-6">
        <button type="button" onclick={cancelFinal} class="btn btn-ghost min-w-24"> Cancel </button>
        <button
          type="button"
          onclick={confirmFinalDelete}
          disabled={!isConfirmValid}
          class="btn btn-error min-w-24"
        >
          Delete Forever
        </button>
      </div>
    </div>
  </div>
{/if}
