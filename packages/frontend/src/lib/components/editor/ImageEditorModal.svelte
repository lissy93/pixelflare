<script lang="ts">
  import { onMount } from 'svelte';
  import { slide } from 'svelte/transition';
  import { decode, Image } from 'image-js';
  import toast from '$lib/components/ui/Toast';
  import { handleError } from '$lib/utils/errors';
  import { t, m } from '$lib/utils/language';

  // Import types and utilities
  import type { Tool, FilterType, PixelAlgorithm, OutputFormat } from './imageEditorTypes';
  import {
    createDataUrl,
    detectImageFormat,
    validateCropBounds,
    formatAspectRatio,
  } from './imageEditorUtils';

  // Import operations modules
  import {
    rotateImage,
    flipImage,
    resizeImage,
    resizeByPercentage as resizeByPercentageOp,
    resizeToSquare as resizeToSquareOp,
    applyQuickFilter as applyQuickFilterOp,
    cropImage,
  } from './imageProcessing';
  import { applyParametricFilter, applyAdjustments } from './filterOperations';
  import {
    initializeCropDimensions,
    adjustCropForAspectRatio,
    handleCropResize,
  } from './cropOperations';
  import { exportImageAsBlob } from './exportOperations';
  import { useImageHistory } from './useImageHistory.svelte';

  // Import components
  import EditorToolbar from './EditorToolbar.svelte';
  import EditorSidebar from './EditorSidebar.svelte';
  import QuickActionsPanel from './QuickActionsPanel.svelte';
  import CropOverlay from './CropOverlay.svelte';
  import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';

  interface Props {
    open: boolean;
    imageFile: File;
    imageName: string;
    onSave: (blob: Blob) => void;
    onClose: () => void;
  }

  /* eslint-disable prefer-const */
  let { open = $bindable(), imageFile, imageName, onSave, onClose }: Props = $props();
  /* eslint-enable prefer-const */

  // Initialize history management
  const imageHistory = useImageHistory();

  // State
  let activeTool = $state<Tool>(null);
  let loading = $state(true);
  let showUnsavedChangesDialog = $state(false);

  // Tool-specific state
  let resizeWidth = $state(0);
  let resizeHeight = $state(0);
  let maintainAspect = $state(true);
  let originalAspectRatio = $state(1);
  let quality = $state(0.9);
  let filterType = $state<FilterType>('blur');
  let blurSigma = $state(3);
  let pixelSize = $state(10);
  let pixelAlgorithm = $state<PixelAlgorithm>('mean');
  let denoiseRadius = $state(3);
  let outputFormat = $state<OutputFormat>('image/jpeg');
  let originalFormat = $state<string>('image/jpeg');

  // Filter preview state
  let filterBaseImage = $state<Image | null>(null);
  const _filterDebounceTimer = $state<number | null>(null);

  // Adjustments state
  let adjustmentsBaseImage = $state<Image | null>(null);
  let brightness = $state(0); // -100 to 100
  let contrastAmount = $state(0); // -50 to 50
  let gamma = $state(1); // 0.1 to 3.0
  let sharpenAmount = $state(0); // 0 to 5
  let blurAmount = $state(0); // 0 to 10

  // Crop state
  let cropX = $state(0);
  let cropY = $state(0);
  let cropWidth = $state(0);
  let cropHeight = $state(0);
  let cropAspectRatio = $state<number | null>(null); // null = free, or numeric ratio
  let isDragging = $state(false);
  let dragStartX = $state(0);
  let dragStartY = $state(0);
  let imagePreviewRef = $state<HTMLImageElement | null>(null);

  // Load image on mount
  onMount(async () => {
    try {
      // Push a state for back button handling
      window.history.pushState({ modal: 'image-editor' }, '');

      // Handle back button
      const handlePopState = (e: PopStateEvent) => {
        if (open) {
          e.preventDefault();
          handleClose();
        }
      };

      window.addEventListener('popstate', handlePopState);

      const buffer = await imageFile.arrayBuffer();
      const img = decode(new Uint8Array(buffer));
      const dataUrl = await createDataUrl(img);

      // Detect original format
      const fileType = imageFile.type || 'image/jpeg';
      originalFormat = fileType;
      outputFormat = detectImageFormat(fileType);

      imageHistory.setCurrentState({ image: img, dataUrl });
      resizeWidth = img.width;
      resizeHeight = img.height;
      originalAspectRatio = img.width / img.height;

      imageHistory.addToHistory(img, dataUrl);
      loading = false;
    } catch (error) {
      handleError(error, {
        operation: 'load image',
        component: 'ImageEditorModal',
        toast: 'Failed to load image',
      });
      onClose();
    }
  });

  // Wrapper functions for quick actions
  async function rotateQuick(degrees: number) {
    if (!imageHistory.currentState.image) return;
    const rotated = rotateImage(imageHistory.currentState.image, degrees);
    await imageHistory.updateImage(rotated);
    resizeWidth = rotated.width;
    resizeHeight = rotated.height;
    toast.success(`Rotated ${degrees > 0 ? '+' : ''}${degrees}°`);
  }

  async function flipQuick(axis: 'horizontal' | 'vertical') {
    if (!imageHistory.currentState.image) return;
    const flipped = flipImage(imageHistory.currentState.image, axis);
    await imageHistory.updateImage(flipped);
    toast.success(`Flipped ${axis}`);
  }

  async function applyQuickFilter(
    type: 'grayscale' | 'invert' | 'contrast' | 'edges' | 'threshold'
  ) {
    if (!imageHistory.currentState.image) return;

    const filtered = applyQuickFilterOp(imageHistory.currentState.image, type);

    let message: string;
    switch (type) {
      case 'grayscale':
        message = 'Applied grayscale';
        break;
      case 'invert':
        message = 'Inverted colors';
        break;
      case 'contrast':
        message = 'Enhanced contrast';
        break;
      case 'edges':
        message = 'Detected edges';
        break;
      case 'threshold':
        message = 'Applied threshold';
        break;
    }

    await imageHistory.updateImage(filtered);
    toast.success(message);
  }

  async function applyResize() {
    if (!imageHistory.currentState.image || resizeWidth <= 0 || resizeHeight <= 0) {
      toast.error('Invalid dimensions');
      return;
    }

    const resized = resizeImage(imageHistory.currentState.image, resizeWidth, resizeHeight);
    await imageHistory.updateImage(resized);
    toast.success('Resized image');
  }

  async function resizeByPercentage(percentage: number) {
    if (!imageHistory.currentState.image) return;
    const resized = resizeByPercentageOp(imageHistory.currentState.image, percentage);
    await imageHistory.updateImage(resized);
    resizeWidth = resized.width;
    resizeHeight = resized.height;
    toast.success(`Resized to ${percentage}%`);
  }

  async function resizeToSquare(size: number) {
    if (!imageHistory.currentState.image) return;
    const resized = resizeToSquareOp(imageHistory.currentState.image, size);
    await imageHistory.updateImage(resized);
    resizeWidth = size;
    resizeHeight = size;
    toast.success(`Resized to ${size}×${size}px`);
  }

  async function updateFilterPreview() {
    // Save base image on first preview
    if (!filterBaseImage && imageHistory.currentState.image) {
      filterBaseImage = imageHistory.currentState.image.clone();
    }

    if (!filterBaseImage) return;

    const filtered = applyParametricFilter(filterBaseImage, filterType, {
      blurSigma,
      pixelSize,
      pixelAlgorithm,
      denoiseRadius,
    });

    // Update preview only (don't touch history)
    const dataUrl = await createDataUrl(filtered);
    imageHistory.setCurrentState({ image: filtered, dataUrl });
  }

  async function applyFilter() {
    if (!filterBaseImage || !imageHistory.currentState.image) return;

    let message: string;
    switch (filterType) {
      case 'blur':
        message = `Applied blur (σ=${blurSigma})`;
        break;
      case 'pixelate':
        message = `Pixelated (${pixelSize}px)`;
        break;
      case 'denoise':
        message = `Denoised (radius=${denoiseRadius})`;
        break;
    }

    // Commit current preview to history
    const dataUrl = await createDataUrl(imageHistory.currentState.image);
    imageHistory.addToHistory(imageHistory.currentState.image, dataUrl);
    toast.success(message);

    // Clear base image so next adjustment starts fresh
    filterBaseImage = null;
  }

  function cancelFilterPreview() {
    if (filterBaseImage) {
      // Revert to base image
      createDataUrl(filterBaseImage).then((dataUrl) => {
        imageHistory.setCurrentState({ image: filterBaseImage!, dataUrl });
        filterBaseImage = null;
      });
    }
  }

  async function updateAdjustmentsPreview() {
    // Save base image on first preview
    if (!adjustmentsBaseImage && imageHistory.currentState.image) {
      adjustmentsBaseImage = imageHistory.currentState.image.clone();
    }

    if (!adjustmentsBaseImage) return;

    const adjusted = applyAdjustments(adjustmentsBaseImage, {
      brightness,
      contrastAmount,
      gamma,
      sharpenAmount,
      blurAmount,
    });

    // Update preview only (don't touch history)
    const dataUrl = await createDataUrl(adjusted);
    imageHistory.setCurrentState({ image: adjusted, dataUrl });
  }

  async function applyAdjustmentsAndCommit() {
    if (!adjustmentsBaseImage || !imageHistory.currentState.image) return;

    // Commit current preview to history
    const dataUrl = await createDataUrl(imageHistory.currentState.image);
    imageHistory.addToHistory(imageHistory.currentState.image, dataUrl);
    toast.success('Applied adjustments');

    // Clear base image
    adjustmentsBaseImage = null;
  }

  function cancelAdjustmentsPreview() {
    if (adjustmentsBaseImage) {
      // Revert to base image
      createDataUrl(adjustmentsBaseImage).then((dataUrl) => {
        imageHistory.setCurrentState({ image: adjustmentsBaseImage!, dataUrl });
        adjustmentsBaseImage = null;
        resetAdjustments();
      });
    }
  }

  function resetAdjustments() {
    brightness = 0;
    contrastAmount = 0;
    gamma = 1;
    sharpenAmount = 0;
    blurAmount = 0;
    if (adjustmentsBaseImage) {
      updateAdjustmentsPreview();
    }
  }

  function initializeCrop() {
    if (!imageHistory.currentState.image) return;

    const dims = initializeCropDimensions(imageHistory.currentState.image);
    cropX = dims.x;
    cropY = dims.y;
    cropWidth = dims.width;
    cropHeight = dims.height;
  }

  function setCropAspectRatio(ratio: number | null) {
    cropAspectRatio = ratio;
    if (ratio && imageHistory.currentState.image) {
      const adjusted = adjustCropForAspectRatio(
        cropX,
        cropY,
        cropWidth,
        cropHeight,
        ratio,
        imageHistory.currentState.image.width,
        imageHistory.currentState.image.height
      );
      cropWidth = adjusted.width;
      cropHeight = adjusted.height;
    }
  }

  async function applyCrop() {
    if (!imageHistory.currentState.image) return;

    // Validate crop bounds
    const img = imageHistory.currentState.image;

    // Ensure values are numbers, not strings
    const cropXNum = Number(cropX) || 0;
    const cropYNum = Number(cropY) || 0;
    const cropWidthNum = Number(cropWidth) || 1;
    const cropHeightNum = Number(cropHeight) || 1;

    const {
      x,
      y,
      width: w,
      height: h,
    } = validateCropBounds(cropXNum, cropYNum, cropWidthNum, cropHeightNum, img.width, img.height);

    if (w <= 0 || h <= 0) {
      toast.error('Invalid crop dimensions');
      return;
    }

    try {
      loading = true;
      const cropped = cropImage(img, x, y, w, h);
      await imageHistory.updateImage(cropped);

      // Update resize dimensions
      resizeWidth = cropped.width;
      resizeHeight = cropped.height;

      // Deactivate crop tool to hide overlay
      activeTool = null;

      toast.success(`Image cropped to ${w}×${h} at (${x},${y})`);
    } catch (err) {
      handleError(err, {
        operation: 'crop image',
        component: 'ImageEditorModal',
        toast: 'Failed to crop image',
      });
    } finally {
      loading = false;
    }
  }

  // Mouse event handlers for draggable crop overlay
  function handleCropMouseDown(e: MouseEvent, handle: string) {
    if (!imageHistory.currentState.image || !imagePreviewRef) return;
    e.preventDefault();

    isDragging = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;

    const imgRect = imagePreviewRef.getBoundingClientRect();
    const scaleX = imageHistory.currentState.image.width / imgRect.width;
    const scaleY = imageHistory.currentState.image.height / imgRect.height;

    const initial = { x: cropX, y: cropY, width: cropWidth, height: cropHeight };

    function handleMouseMove(moveEvent: MouseEvent) {
      if (!isDragging || !imageHistory.currentState.image) return;

      const deltaX = Math.round((moveEvent.clientX - dragStartX) * scaleX);
      const deltaY = Math.round((moveEvent.clientY - dragStartY) * scaleY);

      const result = handleCropResize(
        handle,
        deltaX,
        deltaY,
        initial,
        { x: cropX, y: cropY, width: cropWidth, height: cropHeight },
        cropAspectRatio,
        imageHistory.currentState.image.width,
        imageHistory.currentState.image.height
      );

      cropX = result.x;
      cropY = result.y;
      cropWidth = result.width;
      cropHeight = result.height;
    }

    function handleMouseUp() {
      isDragging = false;
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    }

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }

  function handleResizeWidthChange(e: Event) {
    const input = e.target as HTMLInputElement;
    resizeWidth = parseInt(input.value) || 0;

    if (maintainAspect && originalAspectRatio && resizeWidth > 0) {
      resizeHeight = Math.round(resizeWidth / originalAspectRatio);
    }
  }

  function handleResizeHeightChange(e: Event) {
    const input = e.target as HTMLInputElement;
    resizeHeight = parseInt(input.value) || 0;

    if (maintainAspect && originalAspectRatio && resizeHeight > 0) {
      resizeWidth = Math.round(resizeHeight * originalAspectRatio);
    }
  }

  async function handleSave() {
    if (!imageHistory.currentState.image) return;

    try {
      loading = true;
      const blob = await exportImageAsBlob(imageHistory.currentState.image, outputFormat, quality);
      onSave(blob);
      toast.success('Image saved');
      // After saving, close directly without checking for unsaved changes
      closeModal();
    } catch (error) {
      handleError(error, {
        operation: 'save image',
        component: 'ImageEditorModal',
        toast: 'Failed to save image',
      });
    } finally {
      loading = false;
    }
  }

  function handleClose() {
    // Check if there are unsaved changes (historyIndex > 0 means changes were made)
    const hasUnsavedChanges = imageHistory.historyIndex > 0;

    if (hasUnsavedChanges) {
      showUnsavedChangesDialog = true;
      return;
    }

    // No unsaved changes, close directly
    closeModal();
  }

  function closeModal() {
    // Clean up data URLs
    imageHistory.getHistory().forEach((entry) => URL.revokeObjectURL(entry.dataUrl));

    // If we pushed a state for back button, go back to remove it
    if (window.history.state?.modal === 'image-editor') {
      window.history.back();
    }

    open = false;
    onClose();
  }

  function handleConfirmClose() {
    showUnsavedChangesDialog = false;
    closeModal();
  }

  function handleCancelClose() {
    showUnsavedChangesDialog = false;
  }
</script>

{#if open}
  <dialog class="modal modal-open">
    <div
      class="modal-box max-w-full sm:max-w-5xl w-full h-screen sm:h-[90vh] p-0 flex flex-col rounded-none sm:rounded-lg m-0"
    >
      <!-- Top Bar -->
      <EditorToolbar
        {imageName}
        historyIndex={imageHistory.historyIndex}
        historyLength={imageHistory.history.length}
        {loading}
        canSave={!!imageHistory.currentState.image}
        onUndo={() => imageHistory.undo()}
        onRedo={() => imageHistory.redo()}
        onSave={handleSave}
        onClose={handleClose}
      />

      <div class="flex flex-1 overflow-hidden">
        <!-- Left Sidebar - Tools -->
        <EditorSidebar
          {activeTool}
          {loading}
          onToolSelect={(tool) => {
            if (tool === 'crop' && activeTool !== 'crop') {
              activeTool = tool;
              initializeCrop();
            } else {
              activeTool = activeTool === tool ? null : tool;
            }
          }}
        />

        <!-- Sub-Sidebar for Quick Presets -->
        {#if !loading}
          <QuickActionsPanel
            {activeTool}
            onRotate={rotateQuick}
            onFlip={flipQuick}
            onResizePercent={resizeByPercentage}
            onResizeSquare={resizeToSquare}
            onSetCropAspect={setCropAspectRatio}
            onQuickFilter={applyQuickFilter}
          />
        {/if}

        <!-- Adjustments Panel (kept inline) -->
        {#if activeTool === 'adjustments' && !loading}
          <div
            class="w-80 bg-base-200 border-r border-base-300 p-4 space-y-4"
            transition:slide={{ axis: 'x' as const, duration: 200 }}
          >
            <div class="flex items-center justify-between">
              <h3 class="font-semibold">Adjustments</h3>
              <button
                type="button"
                class="btn btn-xs btn-ghost"
                onclick={resetAdjustments}
                disabled={!adjustmentsBaseImage}
              >
                Reset All
              </button>
            </div>

            <!-- Brightness -->
            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <label for="brightness-slider" class="text-sm font-medium">Brightness</label>
                <span class="text-xs font-mono">{brightness > 0 ? '+' : ''}{brightness}</span>
              </div>
              <input
                id="brightness-slider"
                type="range"
                min="-100"
                max="100"
                step="1"
                class="range range-sm range-primary"
                value={brightness}
                oninput={(e) => {
                  brightness = parseInt((e.target as HTMLInputElement).value);
                  updateAdjustmentsPreview();
                }}
              />
            </div>

            <!-- Contrast -->
            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <label for="contrast-slider" class="text-sm font-medium">Contrast</label>
                <span class="text-xs font-mono"
                  >{contrastAmount > 0 ? '+' : ''}{contrastAmount}</span
                >
              </div>
              <input
                id="contrast-slider"
                type="range"
                min="-50"
                max="50"
                step="1"
                class="range range-sm range-primary"
                value={contrastAmount}
                oninput={(e) => {
                  contrastAmount = parseInt((e.target as HTMLInputElement).value);
                  updateAdjustmentsPreview();
                }}
              />
            </div>

            <!-- Gamma -->
            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <label for="gamma-slider" class="text-sm font-medium">Gamma</label>
                <span class="text-xs font-mono">{gamma.toFixed(2)}</span>
              </div>
              <input
                id="gamma-slider"
                type="range"
                min="0.1"
                max="3"
                step="0.1"
                class="range range-sm range-primary"
                value={gamma}
                oninput={(e) => {
                  gamma = parseFloat((e.target as HTMLInputElement).value);
                  updateAdjustmentsPreview();
                }}
              />
            </div>

            <!-- Sharpen -->
            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <label for="sharpen-slider" class="text-sm font-medium">Sharpen</label>
                <span class="text-xs font-mono">{sharpenAmount.toFixed(1)}</span>
              </div>
              <input
                id="sharpen-slider"
                type="range"
                min="0"
                max="5"
                step="0.1"
                class="range range-sm range-primary"
                value={sharpenAmount}
                oninput={(e) => {
                  sharpenAmount = parseFloat((e.target as HTMLInputElement).value);
                  updateAdjustmentsPreview();
                }}
              />
            </div>

            <!-- Blur -->
            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <label for="blur-slider" class="text-sm font-medium">Blur</label>
                <span class="text-xs font-mono">{blurAmount.toFixed(1)}</span>
              </div>
              <input
                id="blur-slider"
                type="range"
                min="0"
                max="10"
                step="0.1"
                class="range range-sm range-primary"
                value={blurAmount}
                oninput={(e) => {
                  blurAmount = parseFloat((e.target as HTMLInputElement).value);
                  updateAdjustmentsPreview();
                }}
              />
            </div>

            <!-- Action Buttons -->
            <div class="pt-2 flex gap-2">
              {#if adjustmentsBaseImage}
                <button type="button" class="btn btn-sm flex-1" onclick={cancelAdjustmentsPreview}>
                  {t(m.editor_cancel)}
                </button>
                <button
                  type="button"
                  class="btn btn-sm btn-primary flex-1"
                  onclick={applyAdjustmentsAndCommit}
                >
                  {t(m.editor_apply)}
                </button>
              {:else}
                <span class="text-xs opacity-70 text-center w-full"
                  >{t(m.editor_adjust_preview)}</span
                >
              {/if}
            </div>
          </div>
        {/if}

        <!-- Main Content Area -->
        <div class="flex-1 flex flex-col overflow-hidden">
          <!-- Image Preview -->
          <div
            class="flex-1 bg-base-100 flex items-center justify-center p-4 overflow-hidden h-full"
          >
            {#if loading}
              <span class="loading loading-spinner loading-lg"></span>
            {:else if imageHistory.currentState.dataUrl}
              <div
                class="relative inline-block max-w-full h-full overflow-auto flex margin-auto {activeTool ===
                'crop'
                  ? ''
                  : 'content-center'}"
              >
                <img
                  bind:this={imagePreviewRef}
                  src={imageHistory.currentState.dataUrl}
                  alt={imageName}
                  class="max-w-full max-h-full object-contain block"
                  style="image-rendering: crisp-edges;"
                />

                <!-- Crop Overlay -->
                {#if activeTool === 'crop' && imageHistory.currentState.image && imagePreviewRef}
                  <CropOverlay
                    {cropX}
                    {cropY}
                    {cropWidth}
                    {cropHeight}
                    image={imageHistory.currentState.image}
                    imageElement={imagePreviewRef}
                    onMouseDown={handleCropMouseDown}
                  />
                {/if}
              </div>
            {/if}
          </div>

          <!-- Tool Options Panel -->
          {#if activeTool && !loading}
            <div
              class="bg-base-200 border-t border-base-300 p-4"
              transition:slide={{ duration: 200 }}
            >
              {#if activeTool === 'resize'}
                <div class="flex flex-wrap items-center justify-center gap-4">
                  <div class="flex items-center gap-2">
                    <label for="resize-width" class="text-sm">Width:</label>
                    <input
                      id="resize-width"
                      type="number"
                      class="input input-sm input-bordered w-24"
                      value={resizeWidth}
                      oninput={handleResizeWidthChange}
                      min="1"
                    />
                  </div>
                  <div class="flex items-center gap-2">
                    <label for="resize-height" class="text-sm">Height:</label>
                    <input
                      id="resize-height"
                      type="number"
                      class="input input-sm input-bordered w-24"
                      value={resizeHeight}
                      oninput={handleResizeHeightChange}
                      min="1"
                    />
                  </div>
                  <label class="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      class="checkbox checkbox-sm"
                      bind:checked={maintainAspect}
                    />
                    <span class="text-sm">{t(m.editor_maintainAspectRatio)}</span>
                  </label>
                  <button type="button" class="btn btn-sm btn-primary" onclick={applyResize}>
                    Apply Resize
                  </button>
                </div>
              {:else if activeTool === 'crop'}
                <div class="flex flex-wrap items-center justify-center gap-4">
                  <div class="flex items-center gap-2">
                    <label for="crop-x" class="text-sm font-medium">X:</label>
                    <input
                      id="crop-x"
                      type="number"
                      min="0"
                      max={imageHistory.currentState.image
                        ? imageHistory.currentState.image.width - 1
                        : 0}
                      class="input input-sm input-bordered w-24"
                      bind:value={cropX}
                    />
                    <span class="text-xs opacity-70">px</span>
                  </div>
                  <div class="flex items-center gap-2">
                    <label for="crop-y" class="text-sm font-medium">Y:</label>
                    <input
                      id="crop-y"
                      type="number"
                      min="0"
                      max={imageHistory.currentState.image
                        ? imageHistory.currentState.image.height - 1
                        : 0}
                      class="input input-sm input-bordered w-24"
                      bind:value={cropY}
                    />
                    <span class="text-xs opacity-70">px</span>
                  </div>
                  <div class="flex items-center gap-2">
                    <label for="crop-width" class="text-sm font-medium">Width:</label>
                    <input
                      id="crop-width"
                      type="number"
                      min="1"
                      max={imageHistory.currentState.image
                        ? imageHistory.currentState.image.width
                        : 0}
                      class="input input-sm input-bordered w-24"
                      bind:value={cropWidth}
                      oninput={() => {
                        if (cropAspectRatio && cropWidth > 0) {
                          cropHeight = Math.round(cropWidth / cropAspectRatio);
                        }
                      }}
                    />
                    <span class="text-xs opacity-70">px</span>
                  </div>
                  <div class="flex items-center gap-2">
                    <label for="crop-height" class="text-sm font-medium">Height:</label>
                    <input
                      id="crop-height"
                      type="number"
                      min="1"
                      max={imageHistory.currentState.image
                        ? imageHistory.currentState.image.height
                        : 0}
                      class="input input-sm input-bordered w-24"
                      bind:value={cropHeight}
                      oninput={() => {
                        if (cropAspectRatio && cropHeight > 0) {
                          cropWidth = Math.round(cropHeight * cropAspectRatio);
                        }
                      }}
                    />
                    <span class="text-xs opacity-70">px</span>
                  </div>
                  {#if cropAspectRatio}
                    <span class="badge badge-sm">
                      Locked {formatAspectRatio(cropAspectRatio)}
                    </span>
                  {/if}
                  <button type="button" class="btn btn-sm btn-primary" onclick={applyCrop}>
                    Apply Crop
                  </button>
                </div>
              {:else if activeTool === 'filters'}
                <div class="flex flex-wrap items-center justify-center gap-4">
                  <div class="flex items-center gap-2">
                    <span class="font-medium">Filter:</span>
                    <select
                      class="select select-sm select-bordered"
                      bind:value={filterType}
                      onchange={() => {
                        filterBaseImage = null;
                        updateFilterPreview();
                      }}
                    >
                      <option value="blur">Blur</option>
                      <option value="pixelate">Pixelate</option>
                      <option value="denoise">Denoise</option>
                    </select>
                  </div>

                  {#if filterType === 'blur'}
                    <div class="flex items-center gap-2">
                      <span class="font-medium">Intensity:</span>
                      <input
                        type="range"
                        min="0.5"
                        max="10"
                        step="0.5"
                        class="range range-sm range-primary w-48"
                        value={blurSigma}
                        oninput={(e) => {
                          blurSigma = parseFloat((e.target as HTMLInputElement).value);
                          updateFilterPreview();
                        }}
                      />
                      <span class="text-sm font-mono w-8 text-right">{blurSigma}</span>
                    </div>
                  {:else if filterType === 'pixelate'}
                    <div class="flex items-center gap-2">
                      <span class="font-medium">Cell Size:</span>
                      <input
                        type="range"
                        min="2"
                        max="50"
                        step="1"
                        class="range range-sm range-primary w-48"
                        value={pixelSize}
                        oninput={(e) => {
                          pixelSize = parseInt((e.target as HTMLInputElement).value);
                          updateFilterPreview();
                        }}
                      />
                      <span class="text-sm font-mono w-8 text-right">{pixelSize}</span>
                    </div>
                    <div class="flex items-center gap-2">
                      <span class="font-medium">Method:</span>
                      <select
                        class="select select-sm select-bordered"
                        value={pixelAlgorithm}
                        onchange={(e) => {
                          pixelAlgorithm = (e.target as HTMLSelectElement).value as
                            | 'center'
                            | 'mean'
                            | 'median';
                          updateFilterPreview();
                        }}
                      >
                        <option value="center">Center</option>
                        <option value="mean">Mean</option>
                        <option value="median">Median</option>
                      </select>
                    </div>
                  {:else if filterType === 'denoise'}
                    <div class="flex items-center gap-2">
                      <span class="font-medium">Radius:</span>
                      <input
                        type="range"
                        min="1"
                        max="9"
                        step="2"
                        class="range range-sm range-primary w-48"
                        value={denoiseRadius}
                        oninput={(e) => {
                          // Update display value immediately
                          const value = parseInt((e.target as HTMLInputElement).value);
                          denoiseRadius = value % 2 === 0 ? value + 1 : value;
                        }}
                        onchange={() => {
                          // Only apply expensive filter when user releases slider
                          updateFilterPreview();
                        }}
                      />
                      <span class="text-sm font-mono w-8 text-right">{denoiseRadius}</span>
                    </div>
                    <div class="text-xs opacity-70 text-center w-full">
                      Release slider to preview (computationally intensive)
                    </div>
                  {/if}

                  {#if filterBaseImage}
                    <button type="button" class="btn btn-sm" onclick={cancelFilterPreview}>
                      Cancel
                    </button>
                    <button type="button" class="btn btn-sm btn-primary" onclick={applyFilter}>
                      Apply
                    </button>
                  {:else}
                    <span class="text-sm opacity-70">{t(m.editor_adjust_preview)}</span>
                  {/if}
                </div>
              {:else if activeTool === 'compress'}
                <div class="flex flex-wrap items-center justify-center gap-4">
                  <div class="flex items-center gap-2">
                    <span class="font-medium">Format:</span>
                    <select class="select select-sm select-bordered" bind:value={outputFormat}>
                      <option value="image/jpeg">JPEG</option>
                      <option value="image/png">PNG</option>
                      <option value="image/webp">WebP</option>
                    </select>
                    {#if outputFormat !== originalFormat}
                      <span class="badge badge-sm badge-info">converting</span>
                    {/if}
                  </div>

                  {#if outputFormat === 'image/jpeg' || outputFormat === 'image/webp'}
                    <div class="flex items-center gap-2">
                      <span class="font-medium">Quality:</span>
                      <input
                        type="range"
                        min="0.1"
                        max="1"
                        step="0.05"
                        class="range range-sm range-primary w-48"
                        bind:value={quality}
                      />
                      <span class="text-sm font-mono w-12 text-right"
                        >{Math.round(quality * 100)}%</span
                      >
                    </div>
                  {:else}
                    <span class="text-sm opacity-70">{t(m.editor_pngLossless)}</span>
                  {/if}
                </div>
              {/if}
            </div>
          {/if}
        </div>
      </div>
    </div>

    <!-- Backdrop -->
    <form method="dialog" class="modal-backdrop">
      <button type="button" onclick={handleClose}>close</button>
    </form>
  </dialog>

  <!-- Unsaved Changes Confirmation Dialog -->
  <ConfirmDialog
    bind:isOpen={showUnsavedChangesDialog}
    title={t(m.editor_unsaved_title)}
    message={t(m.editor_unsaved_message)}
    confirmLabel="Discard Changes"
    cancelLabel="Keep Editing"
    variant="danger"
    onConfirm={handleConfirmClose}
    onCancel={handleCancelClose}
  />
{/if}
