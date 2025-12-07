<script lang="ts">
  import { onMount } from 'svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import SegmentedControl from '$lib/components/ui/SegmentedControl.svelte';
  import CopyInput from '$lib/components/ui/CopyInput.svelte';
  import { SIZE_OPTIONS } from '$lib/constants/imageVariants';
  import { EMBED_FORMATS, formatEmbedCode, buildImageUrl } from '$lib/utils/embedCodes';
  import {
    getEmbedPreferences,
    setEmbedPreferences,
    getEnabledEmbedFormats,
    loadEmbedPreferencesFromApi,
  } from '$lib/stores/embedPreferences';
  import { getCustomDomain, getImageAI } from '$lib/api/client';
  import type { ImageResource, CustomDomainResource, AIAnalysisResource } from '$shared/types';

  interface Props {
    image: ImageResource;
  }

  const { image }: Props = $props();

  let selectedSize = $state<string | null>(null);
  let embedFormat = $state('url');
  let urlFormat = $state<'full' | 'short'>('full');
  let hostSelection = $state<'default' | 'custom'>('default');
  let customDomain = $state<CustomDomainResource | null>(null);
  let aiAnalysis = $state<AIAnalysisResource | null>(null);
  let baseHost = $state('');
  let enabledFormats = $state<Set<string>>(new Set());

  const useCustomDomain = $derived(hostSelection === 'custom');
  const availableFormats = $derived(EMBED_FORMATS.filter((f) => enabledFormats.has(f.value)));
  const currentFormat = $derived(availableFormats.find((f) => f.value === embedFormat));

  onMount(async () => {
    // Load preferences from API (with localStorage fallback)
    const prefs = await loadEmbedPreferencesFromApi();
    urlFormat = prefs.urlFormat;
    hostSelection = prefs.useCustomDomain ? 'custom' : 'default';
    enabledFormats = new Set(getEnabledEmbedFormats());

    try {
      customDomain = await getCustomDomain();
      if (customDomain?.status !== 'active') {
        customDomain = null;
        hostSelection = 'default';
      }
    } catch {
      customDomain = null;
      hostSelection = 'default';
    }

    try {
      aiAnalysis = await getImageAI(image.id);
    } catch {
      // No AI analysis available
    }

    baseHost = window.location.host;
  });

  function handleUrlFormatChange(format: 'full' | 'short') {
    urlFormat = format;
    setEmbedPreferences({ urlFormat: format });
  }

  function handleHostChange(selection: 'default' | 'custom') {
    hostSelection = selection;
    setEmbedPreferences({ useCustomDomain: selection === 'custom' });
  }

  const embedCode = $derived.by(() => {
    if (!baseHost) return '';

    const url = buildImageUrl({
      owner: image.owner,
      album: image.album,
      filename: image.filename,
      imageId: image.id,
      variant: selectedSize,
      customDomain: useCustomDomain && customDomain ? customDomain.hostname : null,
      urlFormat,
      baseHost,
    });

    const alt =
      embedFormat === 'html'
        ? image.alt || aiAnalysis?.caption || image.filename
        : image.alt || image.filename;

    // URL builder for multi-variant formats
    const urlBuilder = (variant: string) =>
      buildImageUrl({
        owner: image.owner,
        album: image.album,
        filename: image.filename,
        imageId: image.id,
        variant,
        customDomain: useCustomDomain && customDomain ? customDomain.hostname : null,
        urlFormat,
        baseHost,
      });

    return formatEmbedCode({
      url,
      format: embedFormat,
      alt,
      width: image.info.width || 1024,
      height: image.info.height || 640,
      urlBuilder,
    });
  });
</script>

<div class="card bg-base-200 shadow-lg">
  <div class="card-body">
    <div class="flex items-center justify-between mb-4 gap-4 flex-wrap">
      <h2 class="card-title">Embed Codes</h2>
      <div class="flex gap-2 items-center flex-wrap">
        <!-- URL Format Toggle -->
        <SegmentedControl
          bind:value={urlFormat}
          options={[
            { value: 'full', label: 'Full Path' },
            { value: 'short', label: 'Short ID' },
          ]}
          onchange={handleUrlFormatChange}
        />

        <!-- Host Selection (only show if custom domain is active) -->
        {#if customDomain}
          <SegmentedControl
            bind:value={hostSelection}
            options={[
              { value: 'default', label: baseHost },
              { value: 'custom', label: customDomain.hostname },
            ]}
            onchange={handleHostChange}
          />
        {/if}
      </div>
    </div>

    <!-- Size Selector -->
    <Select bind:value={selectedSize} options={SIZE_OPTIONS} label="Image Size" id="size-select" />

    <!-- Embed Format Selector -->
    <Select
      bind:value={embedFormat}
      options={availableFormats}
      label="Embed Format"
      id="embed-format-select"
    />

    <!-- Embed Code -->
    <div class="mt-6">
      <CopyInput
        value={embedCode}
        label={currentFormat?.label || 'Embed Code'}
        multiline={currentFormat?.multiline || false}
      />
    </div>
  </div>
</div>
