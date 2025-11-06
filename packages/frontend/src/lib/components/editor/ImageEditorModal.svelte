<script lang="ts">
  import { onMount } from 'svelte';
  import { slide } from 'svelte/transition';
  import { decode, encode, type Image } from 'image-js';
  import {
    RotateCw,
    RotateCwSquare,
    RotateCcwSquare,
    FlipHorizontal2,
    FlipVertical2,
    Maximize2,
    Expand,
    Shrink,
    Crop,
    Sparkles,
    FileDown,
    Undo,
    X,
    Check,
    Image as ImageIcon,
    ScanLine,
    Contrast,
    Scan
  } from 'lucide-svelte';
  import { tooltip } from '$lib/actions/tooltip';
  import toast from '$lib/components/ui/Toast';

  interface Props {
    open: boolean;
    imageFile: File;
    imageName: string;
    onSave: (blob: Blob) => void;
    onClose: () => void;
  }

  let { open = $bindable(), imageFile, imageName, onSave, onClose }: Props = $props();

  type Tool = 'rotate' | 'flip' | 'resize' | 'crop' | 'filters' | 'compress' | null;

  interface ImageState {
    image: Image | null;
    dataUrl: string;
  }

  interface HistoryEntry {
    image: Image;
    dataUrl: string;
  }

  // State
  let activeTool = $state<Tool>(null);
  let currentState = $state<ImageState>({ image: null, dataUrl: '' });
  let history = $state<HistoryEntry[]>([]);
  let historyIndex = $state(-1);
  let loading = $state(true);
  let canvas = $state<HTMLCanvasElement>();

  // Tool-specific state
  let resizeWidth = $state(0);
  let resizeHeight = $state(0);
  let maintainAspect = $state(true);
  let originalAspectRatio = $state(1);
  let quality = $state(0.9);
  let filterType = $state<'blur' | 'pixelate' | 'denoise'>('blur');
  let blurSigma = $state(3);
  let pixelSize = $state(10);
  let pixelAlgorithm = $state<'center' | 'mean' | 'median'>('mean');
  let denoiseRadius = $state(3);
  let outputFormat = $state<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');
  let originalFormat = $state<string>('image/jpeg');

  // Filter preview state
  let filterBaseImage = $state<Image | null>(null);
  let filterDebounceTimer = $state<number | null>(null);

  // Load image on mount
  onMount(async () => {
    try {
      const buffer = await imageFile.arrayBuffer();
      const img = decode(new Uint8Array(buffer));
      const dataUrl = await createDataUrl(img);

      // Detect original format
      const fileType = imageFile.type || 'image/jpeg';
      if (fileType === 'image/png' || fileType === 'image/jpeg' || fileType === 'image/webp') {
        originalFormat = fileType;
        outputFormat = fileType as 'image/jpeg' | 'image/png' | 'image/webp';
      }

      currentState = { image: img, dataUrl };
      resizeWidth = img.width;
      resizeHeight = img.height;
      originalAspectRatio = img.width / img.height;

      addToHistory(img, dataUrl);
      loading = false;
    } catch (error) {
      console.error('Failed to load image:', error);
      toast.error('Failed to load image');
      onClose();
    }
  });

  async function createDataUrl(img: Image): Promise<string> {
    const encoded = encode(img, { format: 'png' });
    const blob = new Blob([encoded], { type: 'image/png' });
    return URL.createObjectURL(blob);
  }

  function addToHistory(img: Image, dataUrl: string) {
    // Remove any future history if we're not at the end
    if (historyIndex < history.length - 1) {
      history = history.slice(0, historyIndex + 1);
    }

    history.push({ image: img.clone(), dataUrl });
    historyIndex = history.length - 1;

    // Limit history to 20 entries
    if (history.length > 20) {
      history.shift();
      historyIndex--;
    }
  }

  async function updateImage(newImage: Image) {
    const dataUrl = await createDataUrl(newImage);
    currentState = { image: newImage, dataUrl };
    addToHistory(newImage, dataUrl);
  }

  function undo() {
    if (historyIndex > 0) {
      historyIndex--;
      const entry = history[historyIndex];
      currentState = { image: entry.image.clone(), dataUrl: entry.dataUrl };
    }
  }

  async function rotateQuick(degrees: number) {
    if (!currentState.image) return;
    const rotated = currentState.image.rotate(degrees);
    await updateImage(rotated);
    resizeWidth = rotated.width;
    resizeHeight = rotated.height;
    toast.success(`Rotated ${degrees > 0 ? '+' : ''}${degrees}°`);
  }

  async function flipQuick(axis: 'horizontal' | 'vertical') {
    if (!currentState.image) return;
    const flipped = currentState.image.flip({ axis });
    await updateImage(flipped);
    toast.success(`Flipped ${axis}`);
  }

  async function applyQuickFilter(type: 'grayscale' | 'invert' | 'contrast' | 'edges') {
    if (!currentState.image) return;

    let filtered: Image;
    let message: string;

    switch (type) {
      case 'grayscale':
        filtered = currentState.image.grey();
        message = 'Applied grayscale';
        break;
      case 'invert':
        filtered = currentState.image.invert();
        message = 'Inverted colors';
        break;
      case 'contrast':
        filtered = currentState.image.increaseContrast({ uniform: true });
        message = 'Enhanced contrast';
        break;
      case 'edges':
        // Edge detection returns a Mask, so we need to convert it back to an image
        const mask = currentState.image.cannyEdgeDetector();
        // Convert mask to grayscale image
        filtered = Image.createFrom(mask, { colorModel: 'GREY' });
        // Copy mask data to image
        for (let i = 0; i < mask.size; i++) {
          const value = mask.getBit(i) ? 255 : 0;
          filtered.setValueByIndex(i, 0, value);
        }
        message = 'Detected edges';
        break;
    }

    await updateImage(filtered);
    toast.success(message);
  }

  async function applyResize() {
    if (!currentState.image || resizeWidth <= 0 || resizeHeight <= 0) {
      toast.error('Invalid dimensions');
      return;
    }

    const resized = currentState.image.resize({
      width: Math.round(resizeWidth),
      height: Math.round(resizeHeight)
    });
    await updateImage(resized);
    toast.success('Resized image');
  }

  async function resizeByPercentage(percentage: number) {
    if (!currentState.image) return;
    const newWidth = Math.round(currentState.image.width * (percentage / 100));
    const newHeight = Math.round(currentState.image.height * (percentage / 100));

    const resized = currentState.image.resize({
      width: newWidth,
      height: newHeight
    });
    await updateImage(resized);
    resizeWidth = newWidth;
    resizeHeight = newHeight;
    toast.success(`Resized to ${percentage}%`);
  }

  async function resizeToSquare(size: number) {
    if (!currentState.image) return;

    const resized = currentState.image.resize({
      width: size,
      height: size
    });
    await updateImage(resized);
    resizeWidth = size;
    resizeHeight = size;
    toast.success(`Resized to ${size}×${size}px`);
  }

  async function updateFilterPreview() {
    // Save base image on first preview
    if (!filterBaseImage && currentState.image) {
      filterBaseImage = currentState.image.clone();
    }

    if (!filterBaseImage) return;

    let filtered: Image;

    switch (filterType) {
      case 'blur':
        filtered = filterBaseImage.gaussianBlur({ sigma: blurSigma });
        break;
      case 'pixelate':
        filtered = filterBaseImage.pixelate({
          cellSize: pixelSize,
          algorithm: pixelAlgorithm
        });
        break;
      case 'denoise':
        filtered = filterBaseImage.medianFilter({
          cellSize: denoiseRadius,
          borderType: 'reflect101'
        });
        break;
    }

    // Update preview only (don't touch history)
    const dataUrl = await createDataUrl(filtered);
    currentState = { image: filtered, dataUrl };
  }

  async function applyParametricFilter() {
    if (!filterBaseImage || !currentState.image) return;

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
    const dataUrl = await createDataUrl(currentState.image);
    addToHistory(currentState.image, dataUrl);
    toast.success(message);

    // Clear base image so next adjustment starts fresh
    filterBaseImage = null;
  }

  function cancelFilterPreview() {
    if (filterBaseImage) {
      // Revert to base image
      createDataUrl(filterBaseImage).then(dataUrl => {
        currentState = { image: filterBaseImage!, dataUrl };
        filterBaseImage = null;
      });
    }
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
    if (!currentState.image) return;

    try {
      loading = true;

      // Create a canvas to convert the image with format and quality control
      const canvas = document.createElement('canvas');
      canvas.width = currentState.image.width;
      canvas.height = currentState.image.height;
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        throw new Error('Failed to get canvas context');
      }

      // Get image data and draw to canvas
      const imageData = new ImageData(
        new Uint8ClampedArray(currentState.image.data),
        currentState.image.width,
        currentState.image.height
      );
      ctx.putImageData(imageData, 0, 0);

      // Convert canvas to blob with selected format and quality
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob);
            } else {
              reject(new Error('Failed to create blob'));
            }
          },
          outputFormat,
          // Quality only applies to JPEG and WebP, ignored for PNG
          outputFormat === 'image/png' ? undefined : quality
        );
      });

      onSave(blob);
      toast.success('Image saved');
      handleClose();
    } catch (error) {
      console.error('Failed to save image:', error);
      toast.error('Failed to save image');
    } finally {
      loading = false;
    }
  }

  function handleClose() {
    // Clean up data URLs
    history.forEach(entry => URL.revokeObjectURL(entry.dataUrl));
    open = false;
    onClose();
  }
</script>

{#if open}
  <dialog class="modal modal-open">
    <div class="modal-box max-w-5xl w-full h-[90vh] p-0 flex flex-col">
      <!-- Top Bar -->
      <div class="flex items-center justify-between px-4 py-3 border-b border-base-300">
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="btn btn-sm btn-ghost gap-2"
            onclick={undo}
            disabled={historyIndex <= 0 || loading}
            use:tooltip={"Undo"}
          >
            <Undo class="w-4 h-4" />
          </button>
        </div>

        <h3 class="font-semibold">{imageName}</h3>

        <div class="flex items-center gap-2">
          <button
            type="button"
            class="btn btn-sm btn-ghost gap-2"
            onclick={handleClose}
            disabled={loading}
          >
            <X class="w-4 h-4" />
            Cancel
          </button>
          <button
            type="button"
            class="btn btn-sm btn-primary gap-2"
            onclick={handleSave}
            disabled={loading || !currentState.image}
          >
            <Check class="w-4 h-4" />
            Save
          </button>
        </div>
      </div>

      <div class="flex flex-1 overflow-hidden">
        <!-- Left Sidebar - Tools -->
        <div class="w-16 bg-base-300 border-r border-base-300 flex flex-col gap-2 p-2">
          <button
            type="button"
            class="btn btn-sm btn-square {activeTool === 'rotate' ? 'btn-primary' : 'btn-ghost'}"
            onclick={() => activeTool = activeTool === 'rotate' ? null : 'rotate'}
            disabled={loading}
            use:tooltip={{ text: 'Rotate', position: 'right' }}
          >
            <RotateCw class="w-4 h-4" />
          </button>

          <button
            type="button"
            class="btn btn-sm btn-square {activeTool === 'flip' ? 'btn-primary' : 'btn-ghost'}"
            onclick={() => activeTool = activeTool === 'flip' ? null : 'flip'}
            disabled={loading}
            use:tooltip={{ text: 'Flip', position: 'right' }}
          >
            <FlipHorizontal2 class="w-4 h-4" />
          </button>

          <button
            type="button"
            class="btn btn-sm btn-square {activeTool === 'resize' ? 'btn-primary' : 'btn-ghost'}"
            onclick={() => activeTool = activeTool === 'resize' ? null : 'resize'}
            disabled={loading}
            use:tooltip={{ text: 'Resize', position: 'right' }}
          >
            <Maximize2 class="w-4 h-4" />
          </button>

          <button
            type="button"
            class="btn btn-sm btn-square {activeTool === 'filters' ? 'btn-primary' : 'btn-ghost'}"
            onclick={() => activeTool = activeTool === 'filters' ? null : 'filters'}
            disabled={loading}
            use:tooltip={{ text: 'Filters', position: 'right' }}
          >
            <Sparkles class="w-4 h-4" />
          </button>

          <button
            type="button"
            class="btn btn-sm btn-square {activeTool === 'compress' ? 'btn-primary' : 'btn-ghost'}"
            onclick={() => activeTool = activeTool === 'compress' ? null : 'compress'}
            disabled={loading}
            use:tooltip={{ text: 'Compression', position: 'right' }}
          >
            <FileDown class="w-4 h-4" />
          </button>
        </div>

        <!-- Sub-Sidebar for Quick Presets -->
        {#if activeTool === 'rotate' && !loading}
          <div class="w-16 bg-base-200 border-r border-base-300 flex flex-col gap-2 p-2" transition:slide={{ axis: 'x', duration: 200 }}>
            <button
              type="button"
              class="btn btn-sm btn-square btn-ghost"
              onclick={() => rotateQuick(-90)}
              use:tooltip={{ text: 'Rotate 90° CCW', position: 'right' }}
            >
              <RotateCcwSquare class="w-4 h-4" />
            </button>
            <button
              type="button"
              class="btn btn-sm btn-square btn-ghost"
              onclick={() => rotateQuick(90)}
              use:tooltip={{ text: 'Rotate 90° CW', position: 'right' }}
            >
              <RotateCwSquare class="w-4 h-4" />
            </button>
          </div>
        {:else if activeTool === 'flip' && !loading}
          <div class="w-16 bg-base-200 border-r border-base-300 flex flex-col gap-2 p-2" transition:slide={{ axis: 'x', duration: 200 }}>
            <button
              type="button"
              class="btn btn-sm btn-square btn-ghost"
              onclick={() => flipQuick('horizontal')}
              use:tooltip={{ text: 'Flip Horizontal', position: 'right' }}
            >
              <FlipHorizontal2 class="w-4 h-4" />
            </button>
            <button
              type="button"
              class="btn btn-sm btn-square btn-ghost"
              onclick={() => flipQuick('vertical')}
              use:tooltip={{ text: 'Flip Vertical', position: 'right' }}
            >
              <FlipVertical2 class="w-4 h-4" />
            </button>
          </div>
        {:else if activeTool === 'resize' && !loading}
          <div class="w-16 bg-base-200 border-r border-base-300 flex flex-col gap-2 p-2" transition:slide={{ axis: 'x', duration: 200 }}>
            <!-- Expand/Shrink Section -->
            <button
              type="button"
              class="btn btn-sm btn-square btn-ghost"
              onclick={() => resizeByPercentage(110)}
              use:tooltip={{ text: 'Expand +10%', position: 'right' }}
            >
              <Expand class="w-4 h-4" />
            </button>
            <button
              type="button"
              class="btn btn-sm btn-square btn-ghost"
              onclick={() => resizeByPercentage(90)}
              use:tooltip={{ text: 'Shrink -10%', position: 'right' }}
            >
              <Shrink class="w-4 h-4" />
            </button>

            <div class="divider my-1"></div>

            <!-- Preset Sizes -->
            <button
              type="button"
              class="btn btn-xs btn-ghost"
              onclick={() => resizeToSquare(32)}
              use:tooltip={{ text: '32×32px', position: 'right' }}
            >
              32
            </button>
            <button
              type="button"
              class="btn btn-xs btn-ghost"
              onclick={() => resizeToSquare(64)}
              use:tooltip={{ text: '64×64px', position: 'right' }}
            >
              64
            </button>
            <button
              type="button"
              class="btn btn-xs btn-ghost"
              onclick={() => resizeToSquare(180)}
              use:tooltip={{ text: '180×180px', position: 'right' }}
            >
              180
            </button>
            <button
              type="button"
              class="btn btn-xs btn-ghost"
              onclick={() => resizeToSquare(512)}
              use:tooltip={{ text: '512×512px', position: 'right' }}
            >
              512
            </button>
            <button
              type="button"
              class="btn btn-xs btn-ghost"
              onclick={() => resizeToSquare(1024)}
              use:tooltip={{ text: '1024×1024px', position: 'right' }}
            >
              1024
            </button>
          </div>
        {:else if activeTool === 'filters' && !loading}
          <div class="w-16 bg-base-200 border-r border-base-300 flex flex-col gap-2 p-2" transition:slide={{ axis: 'x', duration: 200 }}>
            <button
              type="button"
              class="btn btn-sm btn-square btn-ghost"
              onclick={() => applyQuickFilter('grayscale')}
              use:tooltip={{ text: 'Grayscale', position: 'right' }}
            >
              <ImageIcon class="w-4 h-4" />
            </button>
            <button
              type="button"
              class="btn btn-sm btn-square btn-ghost"
              onclick={() => applyQuickFilter('invert')}
              use:tooltip={{ text: 'Invert Colors', position: 'right' }}
            >
              <ScanLine class="w-4 h-4" />
            </button>
            <button
              type="button"
              class="btn btn-sm btn-square btn-ghost"
              onclick={() => applyQuickFilter('contrast')}
              use:tooltip={{ text: 'Auto Contrast', position: 'right' }}
            >
              <Contrast class="w-4 h-4" />
            </button>

            <div class="divider my-1"></div>

            <button
              type="button"
              class="btn btn-sm btn-square btn-ghost"
              onclick={() => applyQuickFilter('edges')}
              use:tooltip={{ text: 'Edge Detect', position: 'right' }}
            >
              <Scan class="w-4 h-4" />
            </button>
          </div>
        {/if}

        <!-- Main Content Area -->
        <div class="flex-1 flex flex-col overflow-hidden">
          <!-- Image Preview -->
          <div class="flex-1 bg-base-100 flex items-center justify-center p-4 overflow-auto">
            {#if loading}
              <span class="loading loading-spinner loading-lg"></span>
            {:else if currentState.dataUrl}
              <img
                src={currentState.dataUrl}
                alt={imageName}
                class="max-w-full max-h-full object-contain"
                style="image-rendering: crisp-edges;"
              />
            {/if}
          </div>

          <!-- Tool Options Panel -->
          {#if activeTool && !loading}
            <div class="bg-base-200 border-t border-base-300 p-4" transition:slide={{ duration: 200 }}>
              {#if activeTool === 'resize'}
                <div class="flex flex-wrap items-center justify-center gap-4">
                  <div class="flex items-center gap-2">
                    <label class="text-sm">Width:</label>
                    <input
                      type="number"
                      class="input input-sm input-bordered w-24"
                      value={resizeWidth}
                      oninput={handleResizeWidthChange}
                      min="1"
                    />
                  </div>
                  <div class="flex items-center gap-2">
                    <label class="text-sm">Height:</label>
                    <input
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
                    <span class="text-sm">Maintain aspect ratio</span>
                  </label>
                  <button
                    type="button"
                    class="btn btn-sm btn-primary"
                    onclick={applyResize}
                  >
                    Apply Resize
                  </button>
                </div>

              {:else if activeTool === 'filters'}
                <div class="flex flex-wrap items-center justify-center gap-4">
                  <div class="flex items-center gap-2">
                    <span class="font-medium">Filter:</span>
                    <select
                      class="select select-sm select-bordered"
                      bind:value={filterType}
                      onchange={() => { filterBaseImage = null; updateFilterPreview(); }}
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
                        oninput={(e) => { blurSigma = parseFloat((e.target as HTMLInputElement).value); updateFilterPreview(); }}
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
                        oninput={(e) => { pixelSize = parseInt((e.target as HTMLInputElement).value); updateFilterPreview(); }}
                      />
                      <span class="text-sm font-mono w-8 text-right">{pixelSize}</span>
                    </div>
                    <div class="flex items-center gap-2">
                      <span class="font-medium">Method:</span>
                      <select
                        class="select select-sm select-bordered"
                        value={pixelAlgorithm}
                        onchange={(e) => { pixelAlgorithm = (e.target as HTMLSelectElement).value as 'center' | 'mean' | 'median'; updateFilterPreview(); }}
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
                        max="10"
                        step="1"
                        class="range range-sm range-primary w-48"
                        value={denoiseRadius}
                        oninput={(e) => { denoiseRadius = parseInt((e.target as HTMLInputElement).value); updateFilterPreview(); }}
                      />
                      <span class="text-sm font-mono w-8 text-right">{denoiseRadius}</span>
                    </div>
                  {/if}

                  {#if filterBaseImage}
                    <button
                      type="button"
                      class="btn btn-sm btn-ghost"
                      onclick={cancelFilterPreview}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      class="btn btn-sm btn-primary"
                      onclick={applyParametricFilter}
                    >
                      Apply
                    </button>
                  {:else}
                    <span class="text-sm opacity-70">Adjust sliders to preview</span>
                  {/if}
                </div>

              {:else if activeTool === 'compress'}
                <div class="flex flex-wrap items-center justify-center gap-4">
                  <div class="flex items-center gap-2">
                    <span class="font-medium">Format:</span>
                    <select
                      class="select select-sm select-bordered"
                      bind:value={outputFormat}
                    >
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
                      <span class="text-sm font-mono w-12 text-right">{Math.round(quality * 100)}%</span>
                    </div>
                  {:else}
                    <span class="text-sm opacity-70">PNG is lossless (no quality setting)</span>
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
{/if}
