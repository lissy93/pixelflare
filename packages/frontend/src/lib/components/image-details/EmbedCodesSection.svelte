<script lang="ts">
  import Select from '$lib/components/ui/Select.svelte';
  import CopyInput from '$lib/components/ui/CopyInput.svelte';
  import { SIZE_OPTIONS } from '$lib/constants/imageVariants';
  import { EMBED_FORMATS, formatEmbedCode } from '$lib/utils/embedCodes';
  import type { ImageResource } from '$shared/types';

  interface Props {
    image: ImageResource;
  }

  let { image }: Props = $props();

  let selectedSize = $state<string | null>(null);
  let embedFormat = $state('url');

  // Get the URL for the selected size
  function getImageUrl(baseUrl: string): string {
    if (!selectedSize) return baseUrl;
    // Append variant to URL path
    return `${baseUrl}/${selectedSize}`;
  }

  const embedCode = $derived.by(() => {
    const url = getImageUrl(image.urls.default);
    const alt = image.alt || image.filename;
    return formatEmbedCode(url, embedFormat, alt);
  });
</script>

<div class="card bg-base-200 shadow-lg">
  <div class="card-body">
    <h2 class="card-title mb-4">Embed Codes</h2>

    <!-- Size Selector -->
    <Select
      bind:value={selectedSize}
      options={SIZE_OPTIONS}
      label="Image Size"
      id="size-select"
    />

    <!-- Embed Format Selector -->
    <Select
      bind:value={embedFormat}
      options={EMBED_FORMATS}
      label="Embed Format"
      id="embed-format-select"
    />

    <!-- Embed Code -->
    <div class="mt-6">
      <CopyInput
        value={embedCode}
        label={EMBED_FORMATS.find(f => f.value === embedFormat)?.label || 'Embed Code'}
      />
    </div>
  </div>
</div>
