<script lang="ts">
  import { Trash2, Clock, Globe } from '@lucide/svelte';
  import { formatDateTime } from '$lib/utils/format';
  import { t, m } from '$lib/utils/language';
  import type { ApiKeyResource } from '$shared/types';

  interface Props {
    apiKey: ApiKeyResource;
    onRevoke: (keyId: string) => void;
  }

  const { apiKey, onRevoke }: Props = $props();

  const isExpiringSoon = $derived(() => {
    if (!apiKey.expires_at) return false;
    const expiryDate = new Date(apiKey.expires_at);
    const daysUntilExpiry = (expiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
    return daysUntilExpiry > 0 && daysUntilExpiry <= 7;
  });

  const isExpired = $derived(() => {
    if (!apiKey.expires_at) return false;
    return new Date(apiKey.expires_at) < new Date();
  });
</script>

<div class="card bg-base-200 shadow-md">
  <div class="card-body p-4">
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-2 mb-1">
          {#if apiKey.name}
            <p class="font-semibold text-sm truncate">{apiKey.name}</p>
          {:else}
            <p class="font-semibold text-sm opacity-60">{t(m.api_keys_unnamed)}</p>
          {/if}
          {#if isExpired()}
            <span class="badge badge-error badge-sm">Expired</span>
          {:else if isExpiringSoon()}
            <span class="badge badge-warning badge-sm">{t(m.apiKeys_expiringSoon)}</span>
          {/if}
        </div>
        <p class="font-mono text-sm">•••••{apiKey.key_id.slice(-8)}</p>
        <p class="text-xs opacity-70 mt-1">
          Scopes: {apiKey.scopes.join(', ')} • Created {formatDateTime(apiKey.created_at)}
          {#if apiKey.last_used_at}
            • Last used {formatDateTime(apiKey.last_used_at)}
          {/if}
        </p>
        <div class="flex flex-wrap gap-2 mt-2">
          {#if apiKey.expires_at}
            <div class="flex items-center gap-1 text-xs opacity-70">
              <Clock class="w-3 h-3" />
              Expires {formatDateTime(apiKey.expires_at)}
            </div>
          {/if}
          {#if apiKey.allowed_ips && apiKey.allowed_ips.length > 0}
            <div class="flex items-center gap-1 text-xs opacity-70">
              <Globe class="w-3 h-3" />
              {apiKey.allowed_ips.length} allowed IP{apiKey.allowed_ips.length > 1 ? 's' : ''}
            </div>
          {:else}
            <div class="flex items-center gap-1 text-xs opacity-70">
              <Globe class="w-3 h-3" />
              {t(m.api_keys_all_ips)}
            </div>
          {/if}
        </div>
      </div>
      <button
        type="button"
        class="btn btn-sm btn-error btn-soft tooltip tooltip-left"
        data-tip={t(m.api_keys_delete_tooltip)}
        onclick={() => onRevoke(apiKey.key_id)}
        aria-label={t(m.api_keys_revoke)}
      >
        <Trash2 class="w-4 h-4" />
        {t(m.api_keys_revoke)}
      </button>
    </div>
  </div>
</div>
