<script lang="ts">
  import { CircleCheck, ShieldEllipsis, Copy, Check } from 'lucide-svelte';
  import toast from '$lib/components/ui/Toast';
  import type { ApiKeyScope } from '$shared/types';

  interface Props {
    open: boolean;
    creating: boolean;
    generatedKey?: string;
    onClose: () => void;
    onCreate: (scopes: ApiKeyScope[], name?: string) => Promise<void>;
  }

  /* eslint-disable prefer-const */
  let { open = $bindable(), creating, generatedKey, onClose, onCreate }: Props = $props();
  /* eslint-enable prefer-const */

  let keyName = $state('');
  let scopes = $state({ read: true, write: false, delete: false });
  let copied = $state(false);

  async function handleSubmit() {
    const selectedScopes: ApiKeyScope[] = [];
    if (scopes.read) selectedScopes.push('read');
    if (scopes.write) selectedScopes.push('write');
    if (scopes.delete) selectedScopes.push('delete');

    await onCreate(selectedScopes, keyName.trim() || undefined);
  }

  async function copyKey() {
    if (!generatedKey) return;
    try {
      await navigator.clipboard.writeText(generatedKey);
      toast.success('API key copied to clipboard');
      copied = true;
      setTimeout(() => (copied = false), 2000);
    } catch {
      toast.error('Failed to copy key');
    }
  }

  function handleClose() {
    keyName = '';
    scopes = { read: true, write: false, delete: false };
    copied = false;
    onClose();
  }
</script>

<dialog class="modal" class:modal-open={open}>
  <div class="modal-box max-w-2xl">
    <h3 class="font-bold text-lg mb-4">Create API Key</h3>

    {#if generatedKey}
      <div class="alert alert-soft alert-success mb-4">
        <CircleCheck class="w-5 h-5" />
        <div class="w-full">
          <p class="font-semibold">API Key Created</p>
          <p class="text-sm">
            Your new key is activated and ready to use with
            {#if scopes.read}read{/if}
            {#if scopes.write}, write{/if}
            {#if scopes.delete}, delete{/if}
            scopes
          </p>
        </div>
      </div>

      <div class="mb-4">
        <div class="flex items-center justify-between mb-2">
          <p class="text-sm font-medium">Copy this key now - you won't see it again</p>
          <button
            type="button"
            class="btn btn-sm btn-primary gap-2"
            onclick={copyKey}
            aria-label="Copy API key"
          >
            {#if copied}
              <Check class="w-4 h-4" />
              Copied!
            {:else}
              <Copy class="w-4 h-4" />
              Copy
            {/if}
          </button>
        </div>
        <code class="block p-3 bg-base-300 rounded text-xs break-all font-mono select-all">
          {generatedKey}
        </code>
      </div>

      <hr class="my-4 border-base-content opacity-20" />

      <div class="alert alert-soft alert-warning">
        <ShieldEllipsis class="w-5 h-5" />
        <div class="w-full">
          <p class="font-semibold">Security Notice</p>
          <p class="text-sm">
            Treat this API key like a password. Do not share it or expose it publicly. If
            compromised, revoke it immediately.
          </p>
        </div>
      </div>
      <div class="modal-action">
        <button type="button" class="btn btn-primary w-full" onclick={handleClose}>Done</button>
      </div>
    {:else}
      <form
        onsubmit={(e) => {
          e.preventDefault();
          handleSubmit();
        }}
        class="space-y-4"
      >
        <div class="form-control">
          <label for="keyName" class="label">
            <span class="label-text font-medium">Key Name (Optional)</span>
          </label>
          <input
            id="keyName"
            type="text"
            class="input input-bordered w-full"
            placeholder="My Application Key"
            bind:value={keyName}
            disabled={creating}
          />
          <span class="label-text-alt opacity-70 mt-1"
            >Choose a descriptive name for your reference</span
          >
        </div>

        <div class="form-control">
          <div class="label">
            <span class="label-text font-medium">Scopes</span>
          </div>
          <div class="space-y-2 flex flex-col">
            <label class="label cursor-pointer justify-start gap-3">
              <input
                type="checkbox"
                bind:checked={scopes.read}
                class="checkbox"
                disabled={creating}
              />
              <span class="label-text">Read (view images and albums)</span>
            </label>
            <label class="label cursor-pointer justify-start gap-3">
              <input
                type="checkbox"
                bind:checked={scopes.write}
                class="checkbox"
                disabled={creating}
              />
              <span class="label-text">Write (upload and edit)</span>
            </label>
            <label class="label cursor-pointer justify-start gap-3">
              <input
                type="checkbox"
                bind:checked={scopes.delete}
                class="checkbox"
                disabled={creating}
              />
              <span class="label-text">Delete (remove images)</span>
            </label>
          </div>
        </div>

        <div class="modal-action">
          <button type="button" class="btn" onclick={handleClose} disabled={creating}>
            Cancel
          </button>
          <button type="submit" class="btn btn-primary" disabled={creating}>
            {creating ? 'Creating...' : 'Create Key'}
          </button>
        </div>
      </form>
    {/if}
  </div>
  <form method="dialog" class="modal-backdrop">
    <button type="button" onclick={handleClose} aria-label="Close modal">close</button>
  </form>
</dialog>
