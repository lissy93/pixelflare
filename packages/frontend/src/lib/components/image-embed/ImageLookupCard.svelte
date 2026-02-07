<script lang="ts">
  import { getImage } from '$lib/api/client';
  import { handleError, getUserMessage } from '$lib/utils/errors';
  import { t, m } from '$lib/utils/language';
  import InlineAlert from '$lib/components/ui/InlineAlert.svelte';
  import type { ImageResource } from '@pixflare/shared/types';
  import { Image } from 'lucide-svelte';

  interface Props {
    onImageStarted?: (imageId: string) => void;
    onImageFetched?: (image: ImageResource) => void;
    onImageError?: () => void;
    initialId?: string | null;
  }

  const { onImageStarted, onImageFetched, onImageError, initialId = null }: Props = $props();

  let manualImageId = $state('');
  let isLoading = $state(false);
  let error = $state<string | null>(null);
  let hasAutoLoaded = $state(false);

  // Input value is either manual input or initial from URL - instant!
  const imageId = $derived(manualImageId || initialId || '');

  const IMAGE_ID_LENGTH = 6;
  const IMAGE_ID_REGEX = /^[a-z0-9]{6}$/;

  function validateImageId(id: string): boolean {
    return IMAGE_ID_REGEX.test(id);
  }

  /** Check if error is authentication-related (401/403) */
  function isAuthError(err: unknown): boolean {
    return (
      (typeof err === 'object' &&
        err !== null &&
        'status' in err &&
        (err.status === 401 || err.status === 403)) ||
      (typeof err === 'object' &&
        err !== null &&
        'code' in err &&
        (err.code === 'UNAUTHORIZED' || err.code === 'FORBIDDEN'))
    );
  }

  async function fetchImage(id: string) {
    const trimmedId = id.trim().toLowerCase();
    if (!trimmedId) {
      error = t(m.image_embed_error_empty_id);
      return;
    }

    if (!validateImageId(trimmedId)) {
      error = t(m.image_embed_error_invalid_format);
      return;
    }

    isLoading = true;
    error = null;
    onImageStarted?.(trimmedId);

    try {
      const image = await getImage(trimmedId);
      onImageFetched?.(image);
    } catch (err) {
      const authError = isAuthError(err);

      // Only log non-auth errors
      if (!authError) {
        handleError(err, {
          operation: 'Fetch image for embed codes',
          component: 'ImageLookupCard',
        });
        error = getUserMessage(err) || t(m.image_embed_error_not_found);
      }

      // Only call onImageError for non-auth errors
      if (!authError) {
        onImageError?.();
      }
    } finally {
      isLoading = false;
    }
  }

  async function handleSubmit(e: Event) {
    e.preventDefault();
    await fetchImage(imageId);
  }

  // Auto-load image if initialId is provided
  $effect(() => {
    if (initialId && !hasAutoLoaded) {
      hasAutoLoaded = true;
      fetchImage(initialId);
    }
  });
</script>

<div class="card bg-base-200 shadow-lg w-full h-full flex flex-col">
  <div class="card-body">
    {#if !imageId}
      <div class="text-center space-y-3">
        <div class="flex justify-center">
          <div class="p-4 bg-primary/10 rounded-full">
            <Image class="w-12 h-12 text-primary" />
          </div>
        </div>
        <h1 class="text-3xl font-bold">{t(m.image_embed_lookup_title)}</h1>
        <p class="text-base-content/70">{t(m.image_embed_lookup_subtitle)}</p>
      </div>
    {:else}
      <h2 class="card-title text-2xl mb-4">{t(m.image_embed_lookup_title)}</h2>
    {/if}
    <form onsubmit={handleSubmit} class="space-y-4">
      <div class="form-control">
        <label for="image-id" class="label">
          <span class="label-text font-medium">{t(m.image_embed_input_label)}</span>
        </label>
        <input
          id="image-id"
          type="text"
          value={imageId}
          oninput={(e) => (manualImageId = e.currentTarget.value)}
          placeholder={t(m.image_embed_input_placeholder)}
          class="input input-bordered w-full font-mono"
          autocomplete="off"
          autocapitalize="none"
          spellcheck="false"
          disabled={isLoading}
          maxlength={IMAGE_ID_LENGTH}
          pattern="[a-z0-9]{'{6}'}"
          required
        />
        <label for="image-id" class="label">
          <span class="label-text-alt text-base-content/60">
            {t(m.image_embed_input_hint)}
          </span>
        </label>
      </div>

      {#if error}
        <InlineAlert type="error" message={error} />
      {/if}

      <div class="card-actions justify-end">
        <button type="submit" class="btn btn-primary" disabled={isLoading || !imageId.trim()}>
          {#if isLoading}
            <span class="loading loading-spinner loading-sm"></span>
            {t(m.image_embed_loading)}
          {:else}
            {t(m.image_embed_submit)}
          {/if}
        </button>
      </div>
    </form>
  </div>
</div>
