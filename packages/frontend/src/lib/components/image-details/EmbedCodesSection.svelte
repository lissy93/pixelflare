<script lang="ts">
  import { onMount } from 'svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import SegmentedControl from '$lib/components/ui/SegmentedControl.svelte';
  import CopyInput from '$lib/components/ui/CopyInput.svelte';
  import CustomVariantBuilder from './CustomVariantBuilder.svelte';
  import SaveCustomVariantModal from './SaveCustomVariantModal.svelte';
  import { SIZE_OPTIONS, type VariantSizeOption } from '$lib/constants/imageVariants';
  import {
    EMBED_FORMATS,
    formatEmbedCode,
    buildImageUrl,
    type CustomTransformParams,
  } from '$lib/utils/embedCodes';
  import { stripExtension } from '$shared/urls';
  import {
    setEmbedPreferences,
    getEnabledEmbedFormats,
    loadEmbedPreferencesFromApi,
  } from '$lib/stores/embedPreferences';
  import { checkPremiumFeatureAccess } from '$lib/utils/billing';
  import { getCustomDomain, getImageAI, getUserSettings } from '$lib/api/client';
  import type {
    ImageResource,
    CustomDomainResource,
    AIAnalysisResource,
    SavedCustomVariant,
  } from '$shared/types';
  import { Settings2, GlobeLock } from 'lucide-svelte';
  import { handleError } from '$lib/utils/errors';
  import { t, m } from '$lib/utils/language';

  interface Props {
    image: ImageResource;
    externalSelectedSize?: string;
    externalCustomParams?: CustomTransformParams;
    encryptedTokenUrl?: string | null;
    simpleView?: boolean;
  }

  const {
    image,
    externalSelectedSize,
    externalCustomParams,
    encryptedTokenUrl,
    simpleView = false,
  }: Props = $props();

  const CUSTOM_SIZE_VALUE = 'custom';

  let selectedSize = $state<string>('original');
  let selectedFormat = $state<string>('');
  let embedFormat = $state('url');
  let urlFormat = $state<'full' | 'short'>('full');
  let hostSelection = $state<'default' | 'custom'>('default');
  let customDomain = $state<CustomDomainResource | null>(null);
  let aiAnalysis = $state<AIAnalysisResource | null>(null);
  let baseHost = $state('');
  let enabledFormats = $state<Set<string>>(new Set());
  let customParams = $state<CustomTransformParams>({});
  let tempCustomParams = $state<CustomTransformParams>({});
  let ignoreNextEffect = $state(false);
  let savedVariants = $state<SavedCustomVariant[]>([]);
  let showSaveModal = $state(false);
  let canAccessCustomVariants = $state(true);

  const sizeOptionsWithCustom = $derived.by<VariantSizeOption[]>(() => {
    const dimensions = getOriginalDimensionsLabel();

    const options = SIZE_OPTIONS.map((opt) => {
      if (opt.value === 'original' && dimensions) {
        return { ...opt, label: `Original (${dimensions})` };
      }
      return opt;
    });

    return [
      { value: CUSTOM_SIZE_VALUE, label: t(m.embed_custom_build) },
      ...savedVariants.map((v) => ({ value: `saved-${v.id}`, label: `⭐ ${v.name}` })),
      ...options,
    ];
  });

  const formatOptions = $derived.by(() => {
    const format = getOriginalFormatLabel();
    const originalLabel = format
      ? `${t(m.image_format_original)} (${format})`
      : t(m.image_format_original);

    return [
      { value: '', label: originalLabel },
      { value: 'webp', label: 'WebP' },
      { value: 'avif', label: 'AVIF' },
      { value: 'jpg', label: 'JPG' },
    ];
  });

  const isLoading = $derived(!baseHost);
  const useCustomDomain = $derived(hostSelection === 'custom');
  const availableFormats = $derived(EMBED_FORMATS.filter((f) => enabledFormats.has(f.value)));
  const currentFormat = $derived(availableFormats.find((f) => f.value === embedFormat));

  const hasCustomParams = $derived(
    Object.keys(customParams).some(
      (key) =>
        customParams[key as keyof CustomTransformParams] !== undefined &&
        customParams[key as keyof CustomTransformParams] !== ''
    )
  );

  const showCustomBuilder = $derived(selectedSize === CUSTOM_SIZE_VALUE);

  const activeParams = $derived(
    selectedSize === CUSTOM_SIZE_VALUE ? customParams : tempCustomParams
  );

  /** Generates the image URL, according to the selected options */
  const imageUrl = $derived.by(() => {
    if (!baseHost) return '';

    const variant =
      selectedSize === CUSTOM_SIZE_VALUE ? null : selectedSize === 'original' ? null : selectedSize;

    // Determine the filename with format extension if selected
    let filenameWithFormat = image.filename;
    if (selectedFormat) {
      // Strip any existing extension and add the new format
      const baseName = stripExtension(image.filename);
      filenameWithFormat = `${baseName}.${selectedFormat}`;
    }

    // Determine the imageId with format extension if selected (for short URLs)
    let imageIdWithFormat = image.id;
    if (selectedFormat) {
      imageIdWithFormat = `${image.id}.${selectedFormat}`;
    }

    return buildImageUrl({
      owner: image.owner,
      album: image.album,
      filename: filenameWithFormat,
      imageId: imageIdWithFormat,
      variant,
      customDomain: useCustomDomain && customDomain ? customDomain.hostname : null,
      urlFormat,
      baseHost,
      customParams: selectedSize === CUSTOM_SIZE_VALUE ? activeParams : undefined,
    });
  });

  const embedCode = $derived.by(() => {
    if (image.status.is_encrypted && encryptedTokenUrl) {
      const alt = image.alt || image.filename;
      return formatEmbedCode({
        url: encryptedTokenUrl,
        format: embedFormat,
        alt,
        width: image.info.width || 1024,
        height: image.info.height || 640,
        urlBuilder: () => encryptedTokenUrl,
      });
    }

    if (!baseHost) return '';

    const alt =
      embedFormat === 'html'
        ? image.alt || aiAnalysis?.caption || image.filename
        : image.alt || image.filename;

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
      url: imageUrl,
      format: embedFormat,
      alt,
      width: image.info.width || 1024,
      height: image.info.height || 640,
      urlBuilder,
    });
  });

  onMount(async () => {
    // Check if user can access custom variants (respects billing enabled/disabled)
    const access = await checkPremiumFeatureAccess();
    canAccessCustomVariants = access.canAccess;

    // Extract API host from image URLs if available, otherwise fall back to current host
    if (image.urls?.default) {
      try {
        const url = new URL(image.urls.default);
        baseHost = url.host;
      } catch {
        baseHost = window.location.host;
      }
    } else {
      baseHost = window.location.host;
    }

    if (simpleView) {
      // Simple view for public pages - use basic formats only
      enabledFormats = new Set(['url', 'html', 'markdown']);
      return;
    }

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
    } catch (err) {
      handleError(err, {
        operation: 'Failed to get the AI analysis for image',
        component: 'EmbedCodesSection',
      });
    }

    // Fetch saved custom variants (non-blocking)
    getUserSettings()
      .then((settings) => {
        savedVariants = settings.saved_custom_variants;
      })
      .catch((err) => {
        handleError(err, {
          operation: "Failed to fetch user's custom variants",
          component: 'EmbedCodesSection',
        });
      });
  });

  $effect(() => {
    if (ignoreNextEffect) {
      ignoreNextEffect = false;
      return;
    }

    if (hasCustomParams && selectedSize !== CUSTOM_SIZE_VALUE) {
      tempCustomParams = { ...customParams };
      customParams = {};
    }
  });

  $effect(() => {
    if (externalSelectedSize !== undefined) {
      selectedSize = externalSelectedSize;
    }
  });

  $effect(() => {
    if (externalCustomParams !== undefined) {
      customParams = externalCustomParams;
      if (Object.keys(externalCustomParams).length > 0) {
        selectedSize = CUSTOM_SIZE_VALUE;
      }
    }
  });

  function handleSizeChange(newSize: string) {
    // Check if this is a saved variant
    if (newSize.startsWith('saved-')) {
      const variantId = newSize.replace('saved-', '');
      const variant = savedVariants.find((v) => v.id === variantId);
      if (variant) {
        customParams = variant.params as CustomTransformParams;
        selectedSize = CUSTOM_SIZE_VALUE;
        return;
      }
    }

    if (newSize === CUSTOM_SIZE_VALUE) {
      if (Object.keys(tempCustomParams).length > 0) {
        customParams = { ...tempCustomParams };
        tempCustomParams = {};
      }
    } else {
      if (hasCustomParams) {
        tempCustomParams = { ...customParams };
        customParams = {};
      }
    }
    selectedSize = newSize;
  }

  function handleCustomParamsUpdate(params: CustomTransformParams) {
    ignoreNextEffect = true;
    customParams = params;
  }

  function handleCustomParamsClear() {
    selectedSize = 'original';
    ignoreNextEffect = true;
    customParams = {};
    tempCustomParams = {};
  }

  function handleTest(url: string) {
    window.open(url, '_blank', 'width=800,height=600,resizable=yes,scrollbars=yes');
  }

  function handleOpenSaveModal() {
    showSaveModal = true;
  }

  async function handleVariantSaved() {
    // Refresh the list of saved variants
    try {
      const settings = await getUserSettings();
      savedVariants = settings.saved_custom_variants;
    } catch (err) {
      handleError(err, {
        operation: 'Failed to re-fetch user variants after adding new one',
        component: 'EmbedCodesSection',
      });
    }
  }

  /** Get original image dimensions label (e.g., "420x69px") */
  function getOriginalDimensionsLabel(): string {
    try {
      const width = image.info.width;
      const height = image.info.height;
      if (width && height) {
        return `${width}x${height}px`;
      }
      return '';
    } catch (err) {
      handleError(err, {
        operation: 'Failed to get image dimensions',
        component: 'EmbedCodesSection',
      });
      return '';
    }
  }

  /** Get original image format from content type (e.g., "image/png" -> "PNG") */
  function getOriginalFormatLabel(): string {
    try {
      const contentType = image.info.content_type;
      if (!contentType || !contentType.startsWith('image/')) {
        return '';
      }
      const format = contentType.replace('image/', '').toUpperCase();
      return format === 'JPEG' ? 'JPG' : format;
    } catch (err) {
      handleError(err, {
        operation: 'Failed to get image format',
        component: 'EmbedCodesSection',
      });
      return '';
    }
  }
</script>

<div class="card bg-base-200 shadow-lg">
  <div class="card-body">
    {#if !simpleView}
      <div class="flex items-center justify-between mb-4 gap-4 flex-wrap">
        <h2 class="card-title">{t(m.image_embed_codes)}</h2>
        {#if !image.status.is_encrypted}
          <div class="flex gap-2 items-center flex-wrap">
            <SegmentedControl
              bind:value={urlFormat}
              options={[
                { value: 'full', label: t(m.settings_embed_url_full_path) },
                { value: 'short', label: t(m.settings_embed_url_short_id) },
              ]}
              onchange={(format) => setEmbedPreferences({ urlFormat: format })}
            />

            {#if customDomain}
              <SegmentedControl
                bind:value={hostSelection}
                options={[
                  { value: 'default', label: baseHost },
                  { value: 'custom', label: customDomain.hostname },
                ]}
                onchange={(selection) =>
                  setEmbedPreferences({ useCustomDomain: selection === 'custom' })}
              />
            {/if}
          </div>
        {/if}
      </div>
    {:else}
      <h3 class="font-semibold mb-3">{t(m.embed_embedCode)}</h3>
    {/if}

    {#if image.status.is_encrypted}
      {#if encryptedTokenUrl}
        <Select
          bind:value={embedFormat}
          options={availableFormats}
          label={t(m.embed_embedFormat)}
          id="embed-format-select"
        />

        <div>
          <CopyInput
            value={embedCode}
            label={currentFormat?.label || 'Embed Code'}
            multiline={currentFormat?.multiline || false}
          />
        </div>
      {:else}
        <div class="alert alert-warning gap-1 flex flex-col items-start">
          <h3 class="font-semibold flex gap-1 items-center">
            <GlobeLock class="size-4" />
            {t(m.encryption_image_encrypted)}
          </h3>
          <p class="text-sm">
            {t(m.encryption_url_requires_token)}
          </p>
        </div>
      {/if}
    {:else if isLoading}
      {#if !simpleView}
        <div class="space-y-4">
          <div>
            <div class="text-sm font-medium mb-2 opacity-70">{t(m.embed_imageSize)}</div>
            <div class="skeleton h-10 w-full rounded-lg"></div>
          </div>
          <div>
            <div class="text-sm font-medium mb-2 opacity-70">{t(m.embed_embedFormat)}</div>
            <div class="skeleton h-10 w-full rounded-lg"></div>
          </div>
          <div>
            <div class="text-sm font-medium mb-2 opacity-70">{t(m.embed_embedCode)}</div>
            <div class="skeleton h-20 w-full rounded-lg"></div>
          </div>
        </div>
      {:else}
        <div class="space-y-4">
          <div>
            <div class="text-sm font-medium mb-2 opacity-70">{t(m.embed_embedFormat)}</div>
            <div class="skeleton h-10 w-full rounded-lg"></div>
          </div>
          <div>
            <div class="text-sm font-medium mb-2 opacity-70">{t(m.embed_embedCode)}</div>
            <div class="skeleton h-20 w-full rounded-lg"></div>
          </div>
        </div>
      {/if}
    {:else}
      {#if !simpleView}
        {#if showCustomBuilder}
          <Select
            value={selectedSize}
            onchange={handleSizeChange}
            options={sizeOptionsWithCustom}
            label={t(m.embed_imageSize)}
            id="size-select"
          />
        {:else}
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              value={selectedSize}
              onchange={handleSizeChange}
              options={sizeOptionsWithCustom}
              label={t(m.embed_imageSize)}
              id="size-select"
            />

            <Select
              bind:value={selectedFormat}
              options={formatOptions}
              label={t(m.image_format)}
              id="format-select"
            />
          </div>
        {/if}

        {#if showCustomBuilder}
          <div class="mt-4">
            <CustomVariantBuilder
              params={customParams}
              onUpdate={handleCustomParamsUpdate}
              onClear={handleCustomParamsClear}
              onTest={handleTest}
              testUrl={imageUrl}
              onSave={handleOpenSaveModal}
              canAccessFeature={canAccessCustomVariants}
            />
          </div>
        {/if}
      {/if}

      <Select
        bind:value={embedFormat}
        options={availableFormats}
        label={t(m.embed_embedFormat)}
        id="embed-format-select"
      />

      {#if !showCustomBuilder && !simpleView}
        <div class="flex w-full justify-end">
          <button class="btn btn-soft btn-xs" onclick={() => handleSizeChange(CUSTOM_SIZE_VALUE)}>
            <Settings2 class="w-3 h-3" />
            {t(m.embed_advanced_options)}
          </button>
        </div>
      {/if}

      <div>
        <CopyInput
          value={embedCode}
          label={currentFormat?.label || 'Embed Code'}
          multiline={currentFormat?.multiline || false}
        />
      </div>
    {/if}
  </div>
</div>

<SaveCustomVariantModal
  isOpen={showSaveModal}
  params={customParams}
  onClose={() => (showSaveModal = false)}
  onSaved={handleVariantSaved}
/>
