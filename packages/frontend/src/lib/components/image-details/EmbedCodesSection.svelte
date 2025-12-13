<script lang="ts">
  import { onMount } from 'svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import SegmentedControl from '$lib/components/ui/SegmentedControl.svelte';
  import CopyInput from '$lib/components/ui/CopyInput.svelte';
  import { SIZE_OPTIONS, type VariantSizeOption } from '$lib/constants/imageVariants';
  import {
    EMBED_FORMATS,
    formatEmbedCode,
    buildImageUrl,
    type CustomTransformParams,
  } from '$lib/utils/embedCodes';
  import {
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
  let customParams = $state<CustomTransformParams>({});

  const CUSTOM_SIZE_VALUE = 'custom';

  const sizeOptionsWithCustom = $derived<VariantSizeOption[]>([
    ...SIZE_OPTIONS,
    { value: CUSTOM_SIZE_VALUE, label: 'Custom - Build your own' },
  ]);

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

  const hasCustomParams = $derived(
    Object.keys(customParams).some(
      (key) =>
        customParams[key as keyof CustomTransformParams] !== undefined &&
        customParams[key as keyof CustomTransformParams] !== ''
    )
  );

  const showCustomBuilder = $derived(selectedSize === CUSTOM_SIZE_VALUE);

  let previousSelectedSize = $state<string | null>(null);

  $effect(() => {
    if (hasCustomParams && selectedSize !== CUSTOM_SIZE_VALUE) {
      selectedSize = CUSTOM_SIZE_VALUE;
    }

    if (
      selectedSize !== CUSTOM_SIZE_VALUE &&
      selectedSize !== previousSelectedSize &&
      hasCustomParams
    ) {
      customParams = {};
    }

    previousSelectedSize = selectedSize;
  });

  const embedCode = $derived.by(() => {
    if (!baseHost) return '';

    const url = buildImageUrl({
      owner: image.owner,
      album: image.album,
      filename: image.filename,
      imageId: image.id,
      variant: hasCustomParams ? null : selectedSize,
      customDomain: useCustomDomain && customDomain ? customDomain.hostname : null,
      urlFormat,
      baseHost,
      customParams: hasCustomParams ? customParams : undefined,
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
    <Select
      bind:value={selectedSize}
      options={sizeOptionsWithCustom}
      label="Image Size"
      id="size-select"
    />

    <!-- Custom Variant Builder -->
    {#if showCustomBuilder}
      <div class="mt-4">
        <div class="mt-4 p-4 bg-base-300 rounded-lg space-y-4">
          <!-- Dimensions -->
          <div class="grid grid-cols-2 gap-4">
            <label class="form-control w-full">
              <div class="label">
                <span class="label-text">Width (px)</span>
              </div>
              <input
                type="number"
                class="input input-bordered input-sm w-full"
                bind:value={customParams.w}
                placeholder="Auto"
                min="1"
                max="9999"
              />
            </label>

            <label class="form-control w-full">
              <div class="label">
                <span class="label-text">Height (px)</span>
              </div>
              <input
                type="number"
                class="input input-bordered input-sm w-full"
                bind:value={customParams.h}
                placeholder="Auto"
                min="1"
                max="9999"
              />
            </label>
          </div>

          <!-- Fit & Quality -->
          <div class="grid grid-cols-2 gap-4">
            <label class="form-control w-full">
              <div class="label">
                <span class="label-text">Fit Mode</span>
              </div>
              <select class="select select-bordered select-sm w-full" bind:value={customParams.fit}>
                <option value="">Default</option>
                <option value="scale-down">Scale Down</option>
                <option value="contain">Contain</option>
                <option value="cover">Cover</option>
                <option value="crop">Crop</option>
                <option value="pad">Pad</option>
              </select>
            </label>

            <label class="form-control w-full">
              <div class="label">
                <span class="label-text">Quality</span>
              </div>
              <input
                type="number"
                class="input input-bordered input-sm w-full"
                bind:value={customParams.q}
                placeholder="85"
                min="1"
                max="100"
              />
            </label>
          </div>

          <!-- Format & Gravity -->
          <div class="grid grid-cols-2 gap-4">
            <label class="form-control w-full">
              <div class="label">
                <span class="label-text">Format</span>
              </div>
              <select class="select select-bordered select-sm w-full" bind:value={customParams.f}>
                <option value="">Auto</option>
                <option value="avif">AVIF</option>
                <option value="webp">WebP</option>
                <option value="jpeg">JPEG</option>
                <option value="png">PNG</option>
              </select>
            </label>

            <label class="form-control w-full">
              <div class="label">
                <span class="label-text">Gravity</span>
              </div>
              <select class="select select-bordered select-sm w-full" bind:value={customParams.g}>
                <option value="">Auto</option>
                <option value="center">Center</option>
                <option value="face">Face</option>
                <option value="top">Top</option>
                <option value="bottom">Bottom</option>
                <option value="left">Left</option>
                <option value="right">Right</option>
              </select>
            </label>
          </div>

          <!-- Effects -->
          <div class="grid grid-cols-2 gap-4">
            <label class="form-control w-full">
              <div class="label">
                <span class="label-text">Blur (1-250)</span>
              </div>
              <input
                type="number"
                class="input input-bordered input-sm w-full"
                bind:value={customParams.blur}
                placeholder="0"
                min="1"
                max="250"
              />
            </label>

            <label class="form-control w-full">
              <div class="label">
                <span class="label-text">Sharpen (1-10)</span>
              </div>
              <input
                type="number"
                class="input input-bordered input-sm w-full"
                bind:value={customParams.sharpen}
                placeholder="0"
                min="1"
                max="10"
              />
            </label>
          </div>

          <!-- Color Adjustments -->
          <div class="grid grid-cols-2 gap-4">
            <label class="form-control w-full">
              <div class="label">
                <span class="label-text">Brightness (0.5-2.0)</span>
              </div>
              <input
                type="number"
                class="input input-bordered input-sm w-full"
                bind:value={customParams.br}
                placeholder="1.0"
                min="0.5"
                max="2.0"
                step="0.1"
              />
            </label>

            <label class="form-control w-full">
              <div class="label">
                <span class="label-text">Contrast (0.5-2.0)</span>
              </div>
              <input
                type="number"
                class="input input-bordered input-sm w-full"
                bind:value={customParams.co}
                placeholder="1.0"
                min="0.5"
                max="2.0"
                step="0.1"
              />
            </label>
          </div>

          <!-- Rotation & Flip -->
          <div class="grid grid-cols-2 gap-4">
            <label class="form-control w-full">
              <div class="label">
                <span class="label-text">Rotation</span>
              </div>
              <select class="select select-bordered select-sm w-full" bind:value={customParams.r}>
                <option value="">0°</option>
                <option value="90">90°</option>
                <option value="180">180°</option>
                <option value="270">270°</option>
              </select>
            </label>

            <label class="form-control w-full">
              <div class="label">
                <span class="label-text">Flip</span>
              </div>
              <select
                class="select select-bordered select-sm w-full"
                bind:value={customParams.flip}
              >
                <option value="">None</option>
                <option value="h">Horizontal</option>
                <option value="v">Vertical</option>
                <option value="hv">Both</option>
              </select>
            </label>
          </div>

          <!-- Background Color -->
          <label class="form-control w-full">
            <div class="label">
              <span class="label-text">Background Color (hex, e.g. ffffff)</span>
            </div>
            <input
              type="text"
              class="input input-bordered input-sm w-full"
              bind:value={customParams.bg}
              placeholder="ffffff"
              pattern="[0-9a-fA-F]{6}"
              maxlength="6"
            />
          </label>

          <!-- Clear Button -->
          <button class="btn btn-sm btn-ghost w-full" onclick={() => (customParams = {})}>
            Clear All Parameters
          </button>
        </div>
      </div>
    {/if}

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
