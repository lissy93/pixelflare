<script lang="ts">
  import { Calendar, FileType, HardDrive, Ruler, Scale } from '@lucide/svelte';
  import { formatDateTime, formatBytes } from '$lib/utils/format';
  import type { ImageResource } from '@pixflare/shared/types';
  import { t, m } from '$lib/utils/language';

  interface Props {
    image: ImageResource;
  }

  const { image }: Props = $props();

  const details = $derived(
    [
      {
        icon: Calendar,
        label: 'Uploaded',
        value: formatDateTime(image.created_at),
        show: true,
      },
      {
        icon: Ruler,
        label: 'Dimensions',
        value:
          image.info.width && image.info.height
            ? `${image.info.width} × ${image.info.height}`
            : null,
        show: image.info.width && image.info.height,
      },
      {
        icon: HardDrive,
        label: 'Size',
        value: image.info.size_bytes ? formatBytes(image.info.size_bytes) : null,
        show: image.info.size_bytes,
      },
      {
        icon: FileType,
        label: 'Format',
        value: (image.info.content_type?.split('/')[1] || '').toUpperCase() || null,
        show: image.info.content_type,
      },
      {
        icon: Scale,
        label: 'License',
        value: image.license && image.license !== 'none' ? image.license : null,
        show: image.license && image.license !== 'none',
      },
    ].filter((d) => d.show)
  );
</script>

<div class="card bg-base-200 shadow-lg">
  <div class="card-body">
    <h3 class="font-semibold mb-3">{t(m.public_imageDetails)}</h3>

    {#if image.alt}
      <div class="mb-4 pb-4 border-b border-base-300">
        <h4 class="text-sm font-semibold opacity-70 mb-2">Description</h4>
        <p class="text-sm leading-relaxed">{image.alt}</p>
      </div>
    {/if}

    <div class="space-y-3">
      {#each details as detail}
        {@const Icon = detail.icon}
        <div class="flex items-start gap-3">
          <div class="mt-0.5 opacity-60">
            <Icon class="w-4 h-4" />
          </div>
          <div class="flex-1 min-w-0">
            <div class="text-xs opacity-60 mb-0.5">{detail.label}</div>
            <div class="text-sm font-medium truncate">{detail.value}</div>
          </div>
        </div>
      {/each}
    </div>

    {#if image.tags && image.tags.length > 0}
      <div class="mt-4 pt-4 border-t border-base-300">
        <h4 class="text-sm font-semibold opacity-70 mb-2">Tags</h4>
        <div class="flex flex-wrap gap-2">
          {#each image.tags as tag}
            <span class="badge badge-sm">{tag}</span>
          {/each}
        </div>
      </div>
    {/if}
  </div>
</div>
