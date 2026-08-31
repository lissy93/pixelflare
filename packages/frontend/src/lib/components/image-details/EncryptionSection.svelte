<script lang="ts">
  import { generateImageToken } from '$lib/api/client';
  import { getUserMessage, handleError } from '$lib/utils/errors';
  import type { ImageResource } from '@pixflare/shared/types';
  import { Lock, Key, Copy, Check, Clock, Share2, ExternalLink, ChevronDown } from '@lucide/svelte';
  import toast from '$lib/components/ui/Toast';
  import { t, m } from '$lib/utils/language';
  import { encodeTokenToBase64url } from '$lib/utils/access-code';
  import { slide } from 'svelte/transition';

  interface Props {
    image: ImageResource;
    onTokenGenerated?: (url: string | null) => void;
    isPublic?: boolean;
  }

  const { image, onTokenGenerated, isPublic = false }: Props = $props();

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
      handleError(err, {
        operation: 'Generate access token',
        component: 'EncryptionSection',
        toast: 'Failed to generate access token',
      });
      error = getUserMessage(err);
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
      handleError(err, {
        operation: 'Copy to clipboard',
        component: 'EncryptionSection',
        toast: 'Failed to copy to clipboard',
      });
    }
  }

  const isEncrypted = $derived(
    image.status && 'is_encrypted' in image.status && image.status.is_encrypted
  );

  const shouldShowPublicSharing = $derived(isEncrypted && isPublic && tokenUrl);

  const publicPageUrl = $derived.by(() => {
    if (!image.owner || !image.album || !image.filename) return null;
    const baseUrl =
      typeof window !== 'undefined'
        ? window.location.origin
        : import.meta.env.VITE_DOMAIN
          ? `https://${import.meta.env.VITE_DOMAIN}`
          : 'https://pixflare.cc';
    return `${baseUrl}/u/${image.owner}/${image.album}/${image.filename}`;
  });

  const accessCode = $derived.by(() => {
    if (!tokenUrl) return null;
    try {
      const url = new URL(tokenUrl);
      const token = url.searchParams.get('t');
      if (!token) return null;
      return encodeTokenToBase64url(token);
    } catch {
      return null;
    }
  });

  let copiedAccessCode = $state(false);
  let isPublicSharingExpanded = $state(false);

  async function copyAccessCode() {
    if (!accessCode) return;

    try {
      await navigator.clipboard.writeText(accessCode);
      copiedAccessCode = true;
      toast.success('Access code copied');

      setTimeout(() => {
        copiedAccessCode = false;
      }, 2000);
    } catch (err) {
      handleError(err, {
        operation: 'Copy access code',
        component: 'EncryptionSection',
        toast: 'Failed to copy access code',
      });
    }
  }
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
                <span class="label-text font-medium">{t(m.encryption_tokenUrl)}</span>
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

        {#if shouldShowPublicSharing && publicPageUrl && accessCode}
          <div class="divider my-2"></div>

          <div class="border border-base-300 rounded-lg overflow-hidden">
            <button
              class="w-full flex items-center justify-between p-4 bg-base-200 hover:bg-base-300 transition-colors"
              onclick={() => (isPublicSharingExpanded = !isPublicSharingExpanded)}
            >
              <div class="flex items-center gap-2">
                <Share2 class="size-4" />
                <span class="font-semibold">{t(m.encryption_shareImage)}</span>
              </div>
              <ChevronDown
                class="size-4 transition-transform"
                style="transform: rotate({isPublicSharingExpanded ? 180 : 0}deg)"
              />
            </button>

            {#if isPublicSharingExpanded}
              <div class="p-4 space-y-3" transition:slide={{ duration: 200 }}>
                <div class="alert alert-success gap-1 flex flex-col items-start py-2">
                  <p class="text-sm">
                    Share the access code with viewers to allow them to decrypt the image
                  </p>
                </div>

                <div class="form-control">
                  <label class="label" for="public-page-link">
                    <span class="label-text font-medium">{t(m.encryption_publicPage)}</span>
                  </label>
                  <div class="flex gap-2">
                    <input
                      id="public-page-link"
                      type="text"
                      value={publicPageUrl}
                      readonly
                      class="input input-bordered input-sm flex-1 text-sm"
                    />
                    <a
                      href={publicPageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      class="btn btn-sm btn-square"
                      aria-label={t(m.encryption_openPublicPage)}
                    >
                      <ExternalLink class="size-4" />
                    </a>
                  </div>
                </div>

                <div class="form-control">
                  <label class="label" for="access-code">
                    <span class="label-text font-medium">{t(m.encryption_accessCode)}</span>
                  </label>
                  <div class="join w-full">
                    <input
                      id="access-code"
                      type="text"
                      value={accessCode}
                      readonly
                      class="input input-bordered join-item flex-1 text-sm font-mono"
                    />
                    <button
                      class="btn btn-square join-item"
                      onclick={copyAccessCode}
                      aria-label={t(m.encryption_copyAccessCode)}
                    >
                      {#if copiedAccessCode}
                        <Check class="size-4" />
                      {:else}
                        <Copy class="size-4" />
                      {/if}
                    </button>
                  </div>
                  <label class="label" for="access-code">
                    <span class="label-text-alt text-xs opacity-70">
                      Share this code with people who should be able to view the image
                    </span>
                  </label>
                </div>
              </div>
            {/if}
          </div>
        {/if}
      </div>
    </div>
  </div>
{/if}
