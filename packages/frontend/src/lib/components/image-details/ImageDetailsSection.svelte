<script lang="ts">
  import { onMount } from 'svelte';
  import { formatDateTime, formatBytes } from '$lib/utils/format';
  import { EXPIRATION_OPTIONS } from '@pixflare/config';
  import { VISIBILITY_OPTIONS } from '$lib/constants/visibility';
  import { licenseStore } from '$lib/stores/library-state/licenses.svelte';
  import type { ImageResource } from '$shared/types';
  import { t, m } from '$lib/utils/language';

  interface Props {
    image: ImageResource;
  }

  const { image }: Props = $props();

  onMount(() => {
    licenseStore.load();
  });

  function getLicenseName(key: string): string {
    return licenseStore.getLicenseDisplayName(key);
  }

  function getVisibilityName(key: string): string {
    return VISIBILITY_OPTIONS.find((v) => v.key === key)?.name || key;
  }

  function getExpirationName(key: string | null): string {
    if (!key) return 'Never';
    return EXPIRATION_OPTIONS.find((e) => e.key === key)?.name || key;
  }
</script>

<div class="card bg-base-200 shadow-lg">
  <div class="card-body">
    <h2 class="card-title">{t(m.image_details)}</h2>
    <dl class="space-y-2 text-sm">
      <div class="flex justify-between">
        <dt class="opacity-70">{t(m.image_details_id)}</dt>
        <dd class="font-mono">{image.id}</dd>
      </div>
      <div class="flex justify-between">
        <dt class="opacity-70">Created</dt>
        <dd>{formatDateTime(image.created_at)}</dd>
      </div>
      {#if image.info.size_bytes}
        <div class="flex justify-between">
          <dt class="opacity-70">{t(m.image_details_size)}</dt>
          <dd>{formatBytes(image.info.size_bytes)}</dd>
        </div>
      {/if}
      {#if image.info.width && image.info.height}
        <div class="flex justify-between">
          <dt class="opacity-70">Dimensions</dt>
          <dd>{image.info.width} × {image.info.height}</dd>
        </div>
      {/if}
      {#if image.info.content_type}
        <div class="flex justify-between">
          <dt class="opacity-70">{t(m.image_details_format)}</dt>
          <dd>{image.info.content_type}</dd>
        </div>
      {/if}
      <div class="flex justify-between">
        <dt class="opacity-70">License</dt>
        <dd>{getLicenseName(image.license)}</dd>
      </div>
      <div class="flex justify-between">
        <dt class="opacity-70">Visibility</dt>
        <dd>{getVisibilityName(image.visibility)}</dd>
      </div>
      <div class="flex justify-between">
        <dt class="opacity-70">Expiration</dt>
        <dd>{getExpirationName(image.expiration_date)}</dd>
      </div>
      <div class="flex justify-between">
        <dt class="opacity-70">NSFW</dt>
        <dd>
          {#if image.nsfw}
            <span class="badge badge-warning badge-sm">Yes</span>
          {:else}
            <span class="badge badge-ghost badge-sm">No</span>
          {/if}
        </dd>
      </div>
      <div class="flex justify-between">
        <dt class="opacity-70">Encryption</dt>
        <dd>{image.status.is_encrypted ? 'Yes' : 'No'}</dd>
      </div>
      {#if image.status.is_encrypted}
        <div class="flex justify-between">
          <dt class="opacity-70">{t(m.encryption_algorithmLabel)}</dt>
          <dd>{t(m.encryption_algorithm)}</dd>
        </div>
      {/if}
      {#if image.alt}
        <div class="flex justify-between gap-2">
          <dt class="opacity-70">{t(m.image_altText)}</dt>
          <dd class="text-right">{image.alt}</dd>
        </div>
      {/if}
    </dl>
  </div>
</div>
