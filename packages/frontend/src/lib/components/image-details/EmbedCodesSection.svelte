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
  } from '$lib/stores/ui-state/embedPreferences';
  import { checkPremiumFeatureAccess } from '$lib/utils/billing';
  import { getCustomDomain, getImageAI, getUserSettings } from '$lib/api/client';
  import type {
    ImageResource,
    CustomDomainResource,
    AIAnalysisResource,
    SavedCustomVariant,
  } from '$shared/types';
  import { Settings2, GlobeLock } from '@lucide/svelte';
  import { handleError } from '$lib/utils/errors';
  import { t, m } from '$lib/utils/language';
  import InlineAlert from '$lib/components/ui/InlineAlert.svelte';
  import {
    hasRequiredImageProperties,
    hasImageDimensions,
    hasImageFormat,
    hasValidImageUrls,
    isImageTooLargeForProcessing,
    isImageTooLargeForAVIF,
    canConvertToFormat,
    isSVGImage,
    isAnimatedImage,
  } from '$lib/utils/imageTypeGuards';

  interface Props {
    image: ImageResource;
    externalSelectedSize?: string;
    externalCustomParams?: CustomTransformParams;
    encryptedTokenUrl?: string | null;
    simpleView?: boolean;
    idOnlyMode?: boolean;
  }

  const {
    image,
    externalSelectedSize,
    externalCustomParams,
    encryptedTokenUrl,
    simpleView = false,
    idOnlyMode = false,
  }: Props = $props();

  // Constants
  const CUSTOM_SIZE_VALUE = 'custom';

  // State variables
  let selectedSize = $state<string>('original');
  let selectedFormat = $state<string>('');
  let embedFormat = $state('url');
  let urlFormat = $state<'full' | 'short'>('full');
  let hostSelection = $state<'default' | 'custom'>('default');
  let customDomain = $state<CustomDomainResource | null>(null);

  // Initialize urlFormat based on idOnlyMode immediately
  $effect(() => {
    if (idOnlyMode) {
      urlFormat = 'short';
      hostSelection = 'default';
    }
  });
  let aiAnalysis = $state<AIAnalysisResource | null>(null);
  let enabledFormats = $state<Set<string>>(new Set(['url', 'html', 'markdown']));
  let customParams = $state<CustomTransformParams>({});
  let tempCustomParams = $state<CustomTransformParams>({});
  let lastCustomParamsUpdate = $state(0);
  let savedVariants = $state<SavedCustomVariant[]>([]);
  let showSaveModal = $state(false);
  let canAccessCustomVariants = $state<boolean | null>(null);

  // Extract baseHost from image URLs
  const baseHost = $derived.by(() => {
    if (hasValidImageUrls(image)) {
      try {
        return new URL(image.urls.default).host;
      } catch {
        return '';
      }
    }
    return '';
  });

  /** Check if size value represents custom mode */
  function isCustomSize(size: string): boolean {
    return size === CUSTOM_SIZE_VALUE;
  }

  /** Check if size value represents original size */
  function isOriginalSize(size: string): boolean {
    return size === 'original';
  }

  /** Check if size value represents a saved variant */
  function isSavedVariant(size: string): boolean {
    return size.startsWith('saved-');
  }

  /** Get variant name for URL generation, or null for custom/original */
  function getVariantForUrl(size: string): string | null {
    if (isCustomSize(size) || isOriginalSize(size)) {
      return null;
    }
    if (isSavedVariant(size)) {
      return null;
    }
    return size;
  }

  /** Get original image dimensions label (e.g., "1920x1080px") */
  function getOriginalDimensionsLabel(): string {
    if (!hasImageDimensions(image)) {
      return '';
    }
    return `${image.info.width}x${image.info.height}px`;
  }

  /** Get original image format from content type (e.g., "image/png" -> "PNG") */
  function getOriginalFormatLabel(): string {
    if (!hasImageFormat(image)) {
      return '';
    }
    const format = image.info.content_type.replace('image/', '').toUpperCase();
    return format === 'JPEG' ? 'JPG' : format;
  }

  /** Sanitize alt text to prevent XSS and formatting issues */
  function sanitizeAltText(text: string | null | undefined): string {
    if (!text) return 'Image';
    return text
      .replace(/[<>]/g, '')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
      .trim()
      .slice(0, 200);
  }

  /** Create image URL with optional variant and format */
  function createImageUrl(options: { variant?: string | null; format?: string } = {}): string {
    if (!baseHost || !hasRequiredImageProperties(image)) {
      return '';
    }

    const { variant, format = selectedFormat } = options;

    try {
      let filenameWithFormat = image.filename;
      let imageIdWithFormat = image.id;

      if (format) {
        const baseName = stripExtension(image.filename);
        filenameWithFormat = `${baseName}.${format}`;
        imageIdWithFormat = `${image.id}.${format}`;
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
        customParams:
          variant === null && isCustomSize(selectedSize) ? customParamsForUrl : undefined,
      });
    } catch (err) {
      handleError(err, {
        operation: 'Failed to create image URL',
        component: 'EmbedCodesSection',
      });
      return '';
    }
  }

  /** Get format and size compatibility warnings */
  function getFormatSizeWarnings(): string[] {
    const warnings: string[] = [];

    if (!selectedFormat && isOriginalSize(selectedSize)) {
      return warnings;
    }

    if (selectedFormat === 'png' && !canConvertToFormat(image, 'png')) {
      warnings.push(t(m.embed_warning_png_conversion));
    }

    if (selectedFormat === 'avif' && isImageTooLargeForAVIF(image)) {
      warnings.push(t(m.embed_warning_avif_large));
    }

    if (isImageTooLargeForProcessing(image)) {
      warnings.push(t(m.embed_warning_image_too_large));
    }

    if (image.status.is_encrypted && (!isOriginalSize(selectedSize) || selectedFormat !== '')) {
      warnings.push(t(m.embed_warning_encrypted_transforms));
    }

    return warnings;
  }

  /** Get informational messages about special cases */
  function getInfoMessages(): string[] {
    const info: string[] = [];

    if (isSVGImage(image) && !isOriginalSize(selectedSize)) {
      info.push(t(m.embed_info_svg_optimization));
    }

    if (isAnimatedImage(image)) {
      info.push(t(m.embed_info_animated_limit));
    }

    if (isCustomSize(selectedSize) && hasCustomParams && selectedFormat !== '') {
      info.push(t(m.embed_info_custom_precedence));
    }

    return info;
  }

  // Derived values

  const sizeOptionsWithCustom = $derived.by<VariantSizeOption[]>(() => {
    const dimensions = getOriginalDimensionsLabel();

    const options = SIZE_OPTIONS.map((opt) => {
      if (opt.value === 'original' && dimensions) {
        return { ...opt, label: `Original (${dimensions})` };
      }
      return opt;
    });

    return [
      ...options,
      ...savedVariants.map((v) => ({ value: `saved-${v.id}`, label: `⭐ ${v.name}` })),
      { value: CUSTOM_SIZE_VALUE, label: t(m.embed_custom_build) },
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

  const isLoading = $derived(!baseHost && !idOnlyMode);
  const useCustomDomain = $derived(hostSelection === 'custom');
  const availableFormats = $derived(EMBED_FORMATS.filter((f) => enabledFormats.has(f.value)));

  const currentFormat = $derived(
    availableFormats.find((f) => f.value === embedFormat) || availableFormats[0]
  );

  const hasCustomParams = $derived(
    Object.values(customParams).some((value) => value !== undefined && value !== '')
  );

  const showCustomBuilder = $derived(isCustomSize(selectedSize));

  const customParamsForUrl = $derived(isCustomSize(selectedSize) ? customParams : {});

  const isEncryptedWithToken = $derived(image.status.is_encrypted && !!encryptedTokenUrl);
  const isEncryptedWithoutToken = $derived(image.status.is_encrypted && !encryptedTokenUrl);

  const formatWarnings = $derived(getFormatSizeWarnings());
  const infoMessages = $derived(getInfoMessages());
  const hasWarnings = $derived(formatWarnings.length > 0);
  const hasInfo = $derived(infoMessages.length > 0);
  const allMessages = $derived([...formatWarnings, ...infoMessages]);

  /** Main image URL for embed codes */
  const imageUrl = $derived.by(() => {
    if (!baseHost) return '';
    if (!hasRequiredImageProperties(image)) {
      handleError(new Error('Image missing required properties'), {
        operation: 'Generate image URL',
        component: 'EmbedCodesSection',
      });
      return '';
    }

    try {
      const variant = getVariantForUrl(selectedSize);
      return createImageUrl({ variant });
    } catch (err) {
      handleError(err, {
        operation: 'Failed to generate image URL',
        component: 'EmbedCodesSection',
      });
      return '';
    }
  });

  /** Generated embed code based on format and settings */
  const embedCode = $derived.by(() => {
    try {
      if (isEncryptedWithToken) {
        const alt = sanitizeAltText(image.alt || image.filename);
        return formatEmbedCode({
          url: encryptedTokenUrl!,
          format: embedFormat,
          alt,
          width: image?.info?.width || 1024,
          height: image?.info?.height || 640,
          urlBuilder: () => encryptedTokenUrl!,
        });
      }

      if (!baseHost || !imageUrl) {
        return '';
      }

      if (!hasRequiredImageProperties(image)) {
        handleError(new Error('Image missing required properties'), {
          operation: 'Generate embed code',
          component: 'EmbedCodesSection',
        });
        return '';
      }

      const rawAlt =
        embedFormat === 'html'
          ? image.alt || aiAnalysis?.caption || image.filename
          : image.alt || image.filename;
      const alt = sanitizeAltText(rawAlt);

      const urlBuilder = (variant: string) => createImageUrl({ variant, format: '' });

      return formatEmbedCode({
        url: imageUrl,
        format: embedFormat,
        alt,
        width: image?.info?.width || 1024,
        height: image?.info?.height || 640,
        urlBuilder,
      });
    } catch (err) {
      handleError(err, {
        operation: 'Failed to generate embed code',
        component: 'EmbedCodesSection',
      });
      return '';
    }
  });

  // Effects

  $effect(() => {
    if (Date.now() - lastCustomParamsUpdate < 100) {
      return;
    }

    if (hasCustomParams && !isCustomSize(selectedSize)) {
      tempCustomParams = { ...customParams };
      customParams = {};
    }
  });

  $effect(() => {
    if (externalSelectedSize !== undefined) {
      const validSizes = new Set([
        'original',
        CUSTOM_SIZE_VALUE,
        ...SIZE_OPTIONS.map((o) => o.value),
        ...savedVariants.map((v) => `saved-${v.id}`),
      ]);

      if (validSizes.has(externalSelectedSize)) {
        selectedSize = externalSelectedSize;
      } else {
        handleError(new Error('Invalid externalSelectedSize'), {
          operation: 'Set external size',
          component: 'EmbedCodesSection',
          meta: { context: { value: externalSelectedSize } },
        });
      }
    }
  });

  $effect(() => {
    if (externalCustomParams !== undefined) {
      if (typeof externalCustomParams === 'object' && externalCustomParams !== null) {
        customParams = externalCustomParams;
        if (Object.keys(externalCustomParams).length > 0) {
          selectedSize = CUSTOM_SIZE_VALUE;
        }
      } else {
        handleError(new Error('Invalid externalCustomParams'), {
          operation: 'Set external params',
          component: 'EmbedCodesSection',
          meta: { context: { value: externalCustomParams } },
        });
      }
    }
  });

  $effect(() => {
    const formatExists = availableFormats.some((f) => f.value === embedFormat);
    if (!formatExists && availableFormats.length > 0) {
      embedFormat = availableFormats[0].value;
    }
  });

  // Event handlers

  function handleSizeChange(newSize: string) {
    if (isSavedVariant(newSize)) {
      const variantId = newSize.replace('saved-', '');
      const variant = savedVariants.find((v) => v.id === variantId);

      if (!variant) {
        handleError(new Error('Saved variant not found'), {
          operation: 'Load saved variant',
          component: 'EmbedCodesSection',
          meta: { context: { variantId } },
        });
        selectedSize = 'original';
        return;
      }

      if (!variant.params || typeof variant.params !== 'object') {
        handleError(new Error('Invalid params for saved variant'), {
          operation: 'Load saved variant',
          component: 'EmbedCodesSection',
          meta: { context: { variantId, params: variant.params } },
        });
        selectedSize = 'original';
        return;
      }

      try {
        customParams = variant.params as CustomTransformParams;
        selectedSize = CUSTOM_SIZE_VALUE;
      } catch (err) {
        handleError(err, {
          operation: 'Apply saved variant params',
          component: 'EmbedCodesSection',
        });
        selectedSize = 'original';
      }
      return;
    }

    if (isCustomSize(newSize)) {
      // If we're switching to custom mode from a saved variant, clear params
      if (isCustomSize(selectedSize)) {
        // Already in custom mode, restore temp params if available
        if (Object.keys(tempCustomParams).length > 0) {
          customParams = { ...tempCustomParams };
          tempCustomParams = {};
        }
      } else {
        // Switching from non-custom to custom, clear everything
        tempCustomParams = {};
        customParams = {};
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
    lastCustomParamsUpdate = Date.now();
    customParams = params;
  }

  function handleCustomParamsClear() {
    selectedSize = 'original';
    lastCustomParamsUpdate = Date.now();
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
    try {
      const settings = await getUserSettings();
      savedVariants = settings.saved_custom_variants || [];
    } catch (err) {
      if (!isAuthError(err)) {
        handleError(err, {
          operation: 'Refresh saved variants after save',
          component: 'EmbedCodesSection',
        });
      }
    }
  }

  // Lifecycle - initialization functions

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

  async function initializeBillingAccess() {
    try {
      const access = await checkPremiumFeatureAccess();
      canAccessCustomVariants = access.canAccess;
    } catch (err) {
      if (!isAuthError(err)) {
        handleError(err, {
          operation: 'Check premium feature access',
          component: 'EmbedCodesSection',
        });
      }
      canAccessCustomVariants = false;
    }
  }

  async function loadEmbedPreferences() {
    try {
      const prefs = await loadEmbedPreferencesFromApi();
      urlFormat = prefs.urlFormat;
      hostSelection = prefs.useCustomDomain ? 'custom' : 'default';
      enabledFormats = new Set(getEnabledEmbedFormats());
    } catch (err) {
      if (!isAuthError(err)) {
        handleError(err, {
          operation: 'Load embed preferences',
          component: 'EmbedCodesSection',
        });
      }
      enabledFormats = new Set(['url', 'html', 'markdown']);
    }
  }

  async function loadCustomDomain() {
    try {
      customDomain = await getCustomDomain();
      if (customDomain?.status !== 'active') {
        customDomain = null;
        hostSelection = 'default';
      }
    } catch (err) {
      if (!isAuthError(err)) {
        handleError(err, {
          operation: 'Load custom domain',
          component: 'EmbedCodesSection',
        });
      }
      customDomain = null;
      hostSelection = 'default';
    }
  }

  async function loadAIAnalysis() {
    try {
      aiAnalysis = await getImageAI(image.id);
    } catch (err) {
      // Silently skip - AI analysis is optional
      if (!isAuthError(err)) {
        handleError(err, {
          operation: 'Load AI analysis',
          component: 'EmbedCodesSection',
        });
      }
    }
  }

  async function loadSavedVariants() {
    try {
      const settings = await getUserSettings();
      savedVariants = settings.saved_custom_variants || [];
    } catch (err) {
      if (!isAuthError(err)) {
        handleError(err, {
          operation: 'Load saved custom variants',
          component: 'EmbedCodesSection',
        });
      }
      savedVariants = [];
    }
  }

  onMount(async () => {
    await initializeBillingAccess();

    if (simpleView) {
      enabledFormats = new Set(['url', 'html', 'markdown']);
      return;
    }

    await Promise.all([
      loadEmbedPreferences(),
      loadCustomDomain(),
      loadAIAnalysis(),
      loadSavedVariants(),
    ]);
  });
</script>

<div class="card bg-base-200 shadow-lg" class:h-full={simpleView}>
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
    {:else if idOnlyMode}
      <h2 class="card-title text-lg mb-3">{t(m.image_embed_codes)}</h2>
    {:else}
      <h3 class="font-semibold mb-3">{t(m.embed_embedCode)}</h3>
    {/if}

    {#if isEncryptedWithToken}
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
    {:else if isEncryptedWithoutToken}
      <div class="alert alert-warning gap-1 flex flex-col items-start">
        <h3 class="font-semibold flex gap-1 items-center">
          <GlobeLock class="size-4" />
          {t(m.encryption_image_encrypted)}
        </h3>
        <p class="text-sm">
          {t(m.encryption_url_requires_token)}
        </p>
      </div>
    {:else if isLoading}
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
      {#if showCustomBuilder}
        <Select
          value={selectedSize}
          onchange={handleSizeChange}
          options={sizeOptionsWithCustom}
          label={t(m.embed_imageSize)}
          id="size-select"
        />
      {:else}
        <div
          class="grid gap-3"
          style="grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));"
        >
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

        {#if hasWarnings || hasInfo}
          <div class="text-xs text-base-content/60 -mt-1">
            {allMessages[0]}
            {#if allMessages.length > 1}
              <span class="text-base-content/40">
                (+{allMessages.length - 1} more)
              </span>
            {/if}
          </div>
        {/if}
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
            canAccessFeature={canAccessCustomVariants ?? false}
          />
        </div>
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

      {#if hasWarnings}
        <div class="space-y-2">
          {#each formatWarnings as warning}
            <InlineAlert type="warning" message={warning} />
          {/each}
        </div>
      {/if}

      {#if hasInfo}
        <div class="space-y-2">
          {#each infoMessages as info}
            <InlineAlert type="info" message={info} />
          {/each}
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
