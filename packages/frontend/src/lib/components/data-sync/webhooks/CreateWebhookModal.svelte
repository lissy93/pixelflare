<script lang="ts">
  import { CircleCheck, ShieldEllipsis, Copy, Check } from 'lucide-svelte';
  import toast from '$lib/components/ui/Toast';
  import type { CreateWebhookRequest, WebhookEvent } from '$shared/types';

  interface Props {
    open: boolean;
    creating: boolean;
    generatedSecret?: string;
    onClose: () => void;
    onCreate: (data: CreateWebhookRequest) => Promise<void>;
  }

  /* eslint-disable prefer-const */
  let { open = $bindable(), creating, generatedSecret, onClose, onCreate }: Props = $props();
  /* eslint-enable prefer-const */

  let url = $state('');
  let description = $state('');
  let events = $state<Record<WebhookEvent, boolean>>({
    'image.uploaded': true,
    'image.updated': false,
    'image.deleted': false,
    'image.permanently_deleted': false,
    'image.restored': false,
    'album.created': false,
    'album.updated': false,
    'album.deleted': false,
  });
  let copied = $state(false);

  async function handleSubmit() {
    const selectedEvents = Object.entries(events)
      .filter(([_, enabled]) => enabled)
      .map(([event]) => event as WebhookEvent);

    if (selectedEvents.length === 0) {
      toast.error('Select at least one event');
      return;
    }

    if (!url.trim()) {
      toast.error('Webhook URL is required');
      return;
    }

    await onCreate({
      url: url.trim(),
      events: selectedEvents,
      description: description.trim() || undefined,
    });
  }

  async function copySecret() {
    if (!generatedSecret) return;
    try {
      await navigator.clipboard.writeText(generatedSecret);
      toast.success('Secret copied to clipboard');
      copied = true;
      setTimeout(() => (copied = false), 2000);
    } catch {
      toast.error('Failed to copy secret');
    }
  }

  function handleClose() {
    url = '';
    description = '';
    events = {
      'image.uploaded': true,
      'image.updated': false,
      'image.deleted': false,
      'image.permanently_deleted': false,
      'image.restored': false,
      'album.created': false,
      'album.updated': false,
      'album.deleted': false,
    };
    copied = false;
    onClose();
  }
</script>

<dialog class="modal" class:modal-open={open}>
  <div class="modal-box max-w-2xl">
    <h3 class="font-bold text-lg mb-4">Create Webhook</h3>

    {#if generatedSecret}
      <div class="alert alert-soft alert-success mb-4">
        <CircleCheck class="w-5 h-5" />
        <div class="w-full">
          <p class="font-semibold">Webhook Created Successfully</p>
          <p class="text-sm">Your webhook has been created and is ready to receive events.</p>
        </div>
      </div>

      <div class="mb-4">
        <div class="flex items-center justify-between mb-2">
          <p class="text-sm font-medium">Copy your signing secret now - it won't be shown again</p>
          <button
            type="button"
            class="btn btn-sm btn-primary gap-2"
            onclick={copySecret}
            aria-label="Copy secret"
          >
            {#if copied}
              <Check class="w-4 h-4" />
              Copied
            {:else}
              <Copy class="w-4 h-4" />
              Copy
            {/if}
          </button>
        </div>
        <code class="block p-3 bg-base-300 rounded text-xs break-all font-mono select-all">
          {generatedSecret}
        </code>
      </div>

      <hr class="my-4 border-base-content opacity-20" />

      <div class="alert alert-soft alert-warning">
        <ShieldEllipsis class="w-5 h-5" />
        <div class="w-full">
          <p class="font-semibold">Security Notice</p>
          <p class="text-sm">
            Use this secret to verify webhook signatures. All requests include an X-Webhook-Signature
            header with HMAC-SHA256 signature.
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
          <label for="webhookUrl" class="label">
            <span class="label-text font-medium">Webhook URL</span>
          </label>
          <input
            id="webhookUrl"
            type="url"
            class="input input-bordered w-full"
            placeholder="https://example.com/webhooks"
            bind:value={url}
            disabled={creating}
            required
          />
          <span class="label-text-alt opacity-70 mt-1">HTTPS only, no localhost or private IPs</span>
        </div>

        <div class="form-control">
          <label for="webhookDescription" class="label">
            <span class="label-text font-medium">Description (optional)</span>
          </label>
          <input
            id="webhookDescription"
            type="text"
            class="input input-bordered w-full"
            placeholder="Production webhook"
            bind:value={description}
            disabled={creating}
          />
        </div>

        <div class="form-control">
          <div class="label">
            <span class="label-text font-medium">Events to subscribe to</span>
          </div>
          <div class="space-y-2">
            <label class="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                class="checkbox checkbox-sm"
                bind:checked={events['image.uploaded']}
                disabled={creating}
              />
              <span class="text-sm">image.uploaded</span>
            </label>
            <label class="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                class="checkbox checkbox-sm"
                bind:checked={events['image.updated']}
                disabled={creating}
              />
              <span class="text-sm">image.updated</span>
            </label>
            <label class="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                class="checkbox checkbox-sm"
                bind:checked={events['image.deleted']}
                disabled={creating}
              />
              <span class="text-sm">image.deleted</span>
            </label>
            <label class="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                class="checkbox checkbox-sm"
                bind:checked={events['image.permanently_deleted']}
                disabled={creating}
              />
              <span class="text-sm">image.permanently_deleted</span>
            </label>
            <label class="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                class="checkbox checkbox-sm"
                bind:checked={events['image.restored']}
                disabled={creating}
              />
              <span class="text-sm">image.restored</span>
            </label>
            <label class="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                class="checkbox checkbox-sm"
                bind:checked={events['album.created']}
                disabled={creating}
              />
              <span class="text-sm">album.created</span>
            </label>
            <label class="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                class="checkbox checkbox-sm"
                bind:checked={events['album.updated']}
                disabled={creating}
              />
              <span class="text-sm">album.updated</span>
            </label>
            <label class="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                class="checkbox checkbox-sm"
                bind:checked={events['album.deleted']}
                disabled={creating}
              />
              <span class="text-sm">album.deleted</span>
            </label>
          </div>
        </div>

        <div class="modal-action">
          <button
            type="button"
            class="btn btn-ghost"
            onclick={handleClose}
            disabled={creating}
          >
            Cancel
          </button>
          <button type="submit" class="btn btn-primary" disabled={creating}>
            {creating ? 'Creating...' : 'Create Webhook'}
          </button>
        </div>
      </form>
    {/if}
  </div>
  <form method="dialog" class="modal-backdrop">
    <button type="button" onclick={handleClose}>close</button>
  </form>
</dialog>
