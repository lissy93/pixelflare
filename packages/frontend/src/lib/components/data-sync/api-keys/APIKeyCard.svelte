<script lang="ts">
  import { Trash2 } from 'lucide-svelte';
  import { formatDateTime } from '$lib/utils/format';
  import type { ApiKeyResource } from '$shared/types';

  interface Props {
    apiKey: ApiKeyResource;
    keyName?: string;
    onRevoke: (keyId: string) => void;
  }

  const { apiKey, keyName, onRevoke }: Props = $props();
</script>

<div class="card bg-base-200 shadow-md">
  <div class="card-body p-4">
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div class="flex-1 min-w-0">
        {#if keyName}
          <p class="font-semibold text-sm mb-1 truncate">{keyName}</p>
        {/if}
        <p class="font-mono text-sm">•••••{apiKey.key_id.slice(-8)}</p>
        <p class="text-xs opacity-70 mt-1">
          Scopes: {apiKey.scopes.join(', ')} • Created {formatDateTime(apiKey.created_at)}
          {#if apiKey.last_used_at}
            • Last used {formatDateTime(apiKey.last_used_at)}
          {/if}
        </p>
      </div>
      <button
        type="button"
        class="btn btn-sm btn-error btn-soft tooltip tooltip-left"
        data-tip="Delete key and reject all future requests it makes"
        onclick={() => onRevoke(apiKey.key_id)}
        aria-label="Revoke API key"
      >
        <Trash2 class="w-4 h-4" />
        Revoke
      </button>
    </div>
  </div>
</div>
