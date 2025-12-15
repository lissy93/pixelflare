<script lang="ts">
  import { generateImageToken } from '$lib/api/client';
  import { logger } from '$lib/utils/logger';
  import { getUserMessage } from '$lib/utils/errors';
  import type { ImageResource } from '@pixflare/shared/types';
  import { Lock, Key, Copy, Check, Clock } from 'lucide-svelte';
  import toast from '$lib/components/ui/Toast';
  import { t, m } from '$lib/utils/language';

  interface Props {
    image: ImageResource;
    onTokenGenerated?: (url: string | null) => void;
  }

  const { image, onTokenGenerated }: Props = $props();

  let generating = $state(false);
  let error = $state<string | null>(null);
  let tokenUrl = $state<string | null>(null);
  let expiresAt = $state<string | null>(null);
  let copied = $state(false);
  let expiresIn = $state(3600); // Default: 1 hour

  const EXPIRATION_OPTIONS = [
    { value: 300, label: '5 minutes' },
    { value: 900, label: '15 minutes' },
    { value: 1800, label: '30 minutes' },
    { value: 3600, label: '1 hour' },
    { value: 10800, label: '3 hours' },
    { value: 21600, label: '6 hours' },
    { value: 43200, label: '12 hours' },
    { value: 86400, label: '1 day' },
    { value: 259200, label: '3 days' },
    { value: 604800, label: '1 week' },
    { value: 2592000, label: '30 days' },
    { value: 7776000, label: '90 days' },
  ];

  const SKELETON_LOADER_DURATION_MS = 1000;

  async function handleGenerateToken() {
    try {
      generating = true;
      error = null;
      tokenUrl = null;
      expiresAt = null;
      onTokenGenerated?.(null);

      const result = await generateImageToken(image.id, {
        variant: 'original',
        expires_in: expiresIn,
      });

      await new Promise((resolve) => setTimeout(resolve, SKELETON_LOADER_DURATION_MS));

      tokenUrl = result.url;
      expiresAt = result.expires_at;
      onTokenGenerated?.(result.url);

      toast.success('Access token generated');
    } catch (err) {
      logger.error('Failed to generate access token', err);
      error = getUserMessage(err);
      toast.error('Failed to generate token');
    } finally {
      generating = false;
    }
  }

  async function copyTokenUrl() {
    if (!tokenUrl) return;

    try {
      await navigator.clipboard.writeText(tokenUrl);
      copied = true;
      toast.success('Token URL copied to clipboard');

      setTimeout(() => {
        copied = false;
      }, 2000);
    } catch (err) {
      logger.error('Failed to copy to clipboard', err);
      toast.error('Failed to copy');
    }
  }

  const isEncrypted = $derived(
    image.status && 'is_encrypted' in image.status && image.status.is_encrypted
  );
</script>

{#if isEncrypted}
  <div class="card bg-base-200 shadow-lg">
    <div class="card-body">
      <h2 class="card-title">{t(m.image_encryption)}</h2>

      <div class="space-y-4">
        <div class="alert alert-info gap-1 flex flex-col items-start">
          <h3 class="font-semibold flex gap-1 items-center">
            <Lock class="size-4" />
            {t(m.image_encryption_enabled)}
          </h3>
          <p class="text-sm">
            {t(m.image_encryption_access_required)}
          </p>
        </div>

        {#if error}
          <div class="alert alert-error text-sm">
            <span>{error}</span>
          </div>
        {/if}

        <div class="flex flex-col sm:flex-row gap-3 sm:items-end">
          <div class="form-control flex-1">
            <label class="label" for="expires-in">
              <span class="label-text font-medium">{t(m.image_encryption_token_lifetime)}</span>
            </label>
            <select
              id="expires-in"
              bind:value={expiresIn}
              class="select select-bordered select-sm"
              disabled={generating}
            >
              {#each EXPIRATION_OPTIONS as option}
                <option value={option.value}>{option.label}</option>
              {/each}
            </select>
          </div>

          <button
            class="btn btn-primary btn-sm gap-2"
            onclick={handleGenerateToken}
            disabled={generating}
          >
            {#if generating}
              <span class="loading loading-spinner loading-xs"></span>
            {:else}
              <Key class="size-4" />
            {/if}
            {tokenUrl ? t(m.image_encryption_generate) : t(m.image_encryption_generate_token)}
          </button>
        </div>

        {#if generating && !tokenUrl}
          <div class="space-y-3">
            <div class="form-control">
              <label class="label" for="token-url">
                <span class="label-text font-medium">Token URL</span>
              </label>
              <div class="skeleton h-10 w-full rounded-lg"></div>
            </div>
            <div class="skeleton h-4 w-48 rounded"></div>
          </div>
        {:else if tokenUrl}
          <div class="space-y-3">
            <div class="form-control">
              <label class="label" for="token-url">
                <span class="label-text font-medium">{t(m.image_encryption_active_token)}</span>
              </label>
              <div class="join w-full">
                <input
                  id="token-url"
                  type="text"
                  value={tokenUrl}
                  readonly
                  class="input input-bordered join-item flex-1 text-sm font-mono"
                />
                <button
                  class="btn btn-square join-item"
                  onclick={copyTokenUrl}
                  aria-label={t(m.image_encryption_copy_url)}
                >
                  {#if copied}
                    <Check class="size-4" />
                  {:else}
                    <Copy class="size-4" />
                  {/if}
                </button>
              </div>
            </div>

            {#if expiresAt}
              <div class="flex items-center gap-2 text-sm opacity-70">
                <Clock class="size-4" />
                <span>Expires: {new Date(expiresAt).toLocaleString()}</span>
              </div>
            {/if}
          </div>
        {/if}
      </div>
    </div>
  </div>
{/if}
