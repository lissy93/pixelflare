<script lang="ts">
  import { Trash2, Clock, AlertTriangle, Power, PowerOff } from '@lucide/svelte';
  import { formatDateTime } from '$lib/utils/format';
  import type { WebhookResource, UpdateWebhookRequest } from '$shared/types';

  interface Props {
    webhook: WebhookResource;
    onDelete: (webhookId: string) => void;
    onUpdate: (webhookId: string, data: UpdateWebhookRequest) => void;
  }

  const { webhook, onDelete, onUpdate }: Props = $props();

  const hasFailures = $derived(webhook.failure_count > 0);
  const isDisabledDueToFailures = $derived(webhook.failure_count >= 10);

  function toggleEnabled() {
    onUpdate(webhook.id, { enabled: !webhook.enabled });
  }
</script>

<div class="card bg-base-200 shadow-md">
  <div class="card-body p-4">
    <div class="flex flex-col gap-3">
      <!-- Header Row -->
      <div class="flex items-start justify-between gap-3">
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-2 mb-1">
            {#if webhook.description}
              <p class="font-semibold text-sm">{webhook.description}</p>
            {:else}
              <p class="font-semibold text-sm opacity-60">Unnamed Webhook</p>
            {/if}
            {#if !webhook.enabled}
              <span class="badge badge-ghost badge-sm">Disabled</span>
            {:else if isDisabledDueToFailures}
              <span class="badge badge-error badge-sm">Auto-disabled</span>
            {:else if hasFailures}
              <span class="badge badge-warning badge-sm">{webhook.failure_count} failures</span>
            {/if}
          </div>
          <p class="text-sm break-all opacity-90">{webhook.url}</p>
        </div>
        <div class="flex gap-2">
          <button
            type="button"
            class="btn btn-sm btn-ghost tooltip"
            data-tip={webhook.enabled ? 'Disable' : 'Enable'}
            onclick={toggleEnabled}
            aria-label={webhook.enabled ? 'Disable webhook' : 'Enable webhook'}
          >
            {#if webhook.enabled}
              <Power class="w-4 h-4" />
            {:else}
              <PowerOff class="w-4 h-4" />
            {/if}
          </button>
          <button
            type="button"
            class="btn btn-sm btn-error btn-soft tooltip"
            data-tip="Delete webhook"
            onclick={() => onDelete(webhook.id)}
            aria-label="Delete webhook"
          >
            <Trash2 class="w-4 h-4" />
          </button>
        </div>
      </div>

      <!-- Events -->
      <div class="flex flex-wrap gap-1">
        {#each webhook.events as event}
          <span class="badge badge-sm badge-primary">{event}</span>
        {/each}
      </div>

      <!-- Metadata -->
      <div class="text-xs opacity-70 space-y-1">
        <p>Created {formatDateTime(webhook.created_at)}</p>
        {#if webhook.last_triggered_at}
          <p class="flex items-center gap-1">
            <Clock class="w-3 h-3" />
            Last triggered {formatDateTime(webhook.last_triggered_at)}
          </p>
        {/if}
        {#if isDisabledDueToFailures}
          <p class="flex items-center gap-1 text-error">
            <AlertTriangle class="w-3 h-3" />
            Automatically disabled after 10 consecutive failures
          </p>
        {/if}
      </div>
    </div>
  </div>
</div>
