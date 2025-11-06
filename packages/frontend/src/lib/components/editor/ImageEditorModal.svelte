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
    Redo,
    X,
    Check,
    Image as ImageIcon,
    ScanLine,
    Contrast,
    Scan,
    SlidersHorizontal,
    Layers,
    Square,
    RectangleHorizontal,
    RectangleVertical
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

  type Tool = 'rotate' | 'resize' | 'crop' | 'filters' | 'compress' | 'adjustments' | null;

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

      // Cleanup
      return () => {
        window.removeEventListener('popstate', handlePopState);
      };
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

  function redo() {
    if (historyIndex < history.length - 1) {
      historyIndex++;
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

  async function applyQuickFilter(type: 'grayscale' | 'invert' | 'contrast' | 'edges' | 'threshold') {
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
      case 'threshold':
        // Threshold creates pure black & white (binary)
        // First convert to greyscale if not already
        const greyImg = currentState.image.colorModel === 'GREY' ? currentState.image : currentState.image.grey();
        const thresholdMask = greyImg.threshold({ algorithm: 'otsu' });
        // Convert mask to grayscale image
        filtered = Image.createFrom(thresholdMask, { colorModel: 'GREY' });
        for (let i = 0; i < thresholdMask.size; i++) {
          const value = thresholdMask.getBit(i) ? 255 : 0;
          filtered.setValueByIndex(i, 0, value);
        }
        message = 'Applied threshold';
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

  async function updateAdjustmentsPreview() {
    // Save base image on first preview
    if (!adjustmentsBaseImage && currentState.image) {
      adjustmentsBaseImage = currentState.image.clone();
    }

    if (!adjustmentsBaseImage) return;

    let adjusted: Image = adjustmentsBaseImage;

    // Apply brightness
    if (brightness !== 0) {
      const brightnessValue = brightness * 2.55; // Convert -100/100 to -255/255
      adjusted = adjusted.level({
        outputMin: Math.max(0, brightnessValue),
        outputMax: Math.min(adjusted.maxValue, adjusted.maxValue + brightnessValue)
      });
    }

    // Apply contrast
    if (contrastAmount !== 0) {
      // Map -50 to 50 into input range compression/expansion
      const factor = 1 + (contrastAmount / 100);
      const mid = adjusted.maxValue / 2;
      const inputMin = mid - (mid * factor);
      const inputMax = mid + (mid * factor);
      adjusted = adjusted.level({
        inputMin: Math.max(0, inputMin),
        inputMax: Math.min(adjusted.maxValue, inputMax)
      });
    }

    // Apply gamma
    if (gamma !== 1) {
      adjusted = adjusted.level({ gamma });
    }

    // Apply sharpen
    if (sharpenAmount > 0) {
      // Sharpen kernel scaled by amount
      const center = 1 + (sharpenAmount * 0.8);
      const edge = -sharpenAmount * 0.2;
      const kernel = [
        [0, edge, 0],
        [edge, center, edge],
        [0, edge, 0]
      ];
      adjusted = adjusted.directConvolution(kernel, { normalize: false });
    }

    // Apply blur
    if (blurAmount > 0) {
      adjusted = adjusted.gaussianBlur({ sigma: blurAmount });
    }

    // Update preview only (don't touch history)
    const dataUrl = await createDataUrl(adjusted);
    currentState = { image: adjusted, dataUrl };
  }

  async function applyAdjustments() {
    if (!adjustmentsBaseImage || !currentState.image) return;

    // Commit current preview to history
    const dataUrl = await createDataUrl(currentState.image);
    addToHistory(currentState.image, dataUrl);
    toast.success('Applied adjustments');

    // Clear base image and reset sliders
    adjustmentsBaseImage = null;
  }

  function cancelAdjustmentsPreview() {
    if (adjustmentsBaseImage) {
      // Revert to base image
      createDataUrl(adjustmentsBaseImage).then(dataUrl => {
        currentState = { image: adjustmentsBaseImage!, dataUrl };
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
    if (!currentState.image) return;

    // Initialize crop to center 70% of image with better positioning
    const img = currentState.image;
    cropWidth = Math.round(img.width * 0.7);
    cropHeight = Math.round(img.height * 0.7);
    cropX = Math.round((img.width - cropWidth) / 2);
    cropY = Math.round((img.height - cropHeight) / 2);
  }

  function setCropAspectRatio(ratio: number | null) {
    cropAspectRatio = ratio;
    if (ratio && currentState.image) {
      // Adjust height to match ratio
      cropHeight = Math.round(cropWidth / ratio);
      // Ensure it fits within image bounds
      if (cropY + cropHeight > currentState.image.height) {
        cropHeight = currentState.image.height - cropY;
        cropWidth = Math.round(cropHeight * ratio);
      }
    }
  }

  async function applyCrop() {
    if (!currentState.image) return;

    // Validate crop bounds
    const img = currentState.image;

    // Ensure values are numbers, not strings
    const cropXNum = Number(cropX) || 0;
    const cropYNum = Number(cropY) || 0;
    const cropWidthNum = Number(cropWidth) || 1;
    const cropHeightNum = Number(cropHeight) || 1;

    const x = Math.max(0, Math.min(cropXNum, img.width - 1));
    const y = Math.max(0, Math.min(cropYNum, img.height - 1));
    const w = Math.max(1, Math.min(cropWidthNum, img.width - x));
    const h = Math.max(1, Math.min(cropHeightNum, img.height - y));

    console.log('Crop params:', { cropX: cropXNum, cropY: cropYNum, cropWidth: cropWidthNum, cropHeight: cropHeightNum });
    console.log('Validated crop params:', { x, y, width: w, height: h });

    if (w <= 0 || h <= 0) {
      toast.error('Invalid crop dimensions');
      return;
    }

    try {
      loading = true;
      // image-js uses origin: { row, column } instead of { x, y }
      const cropped = img.crop({
        origin: { row: y, column: x },
        width: w,
        height: h
      });
      await updateImage(cropped);

      // Update resize dimensions
      resizeWidth = cropped.width;
      resizeHeight = cropped.height;

      // Deactivate crop tool to hide overlay
      activeTool = null;

      toast.success(`Image cropped to ${w}×${h} at (${x},${y})`);
    } catch (err) {
      handleError(err, {
        operation: 'Crop image',
        component: 'ImageEditorModal'
      });
    } finally {
      loading = false;
    }
  }

  // Mouse event handlers for draggable crop overlay
  function handleCropMouseDown(e: MouseEvent, handle: string) {
    if (!currentState.image || !imagePreviewRef) return;
    e.preventDefault();

    isDragging = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;

    const imgRect = imagePreviewRef.getBoundingClientRect();
    const scaleX = currentState.image.width / imgRect.width;
    const scaleY = currentState.image.height / imgRect.height;

    const initialCropX = cropX;
    const initialCropY = cropY;
    const initialCropWidth = cropWidth;
    const initialCropHeight = cropHeight;

    function handleMouseMove(moveEvent: MouseEvent) {
      if (!isDragging || !currentState.image) return;

      const deltaX = Math.round((moveEvent.clientX - dragStartX) * scaleX);
      const deltaY = Math.round((moveEvent.clientY - dragStartY) * scaleY);

      if (handle === 'move') {
        // Move the entire crop area
        cropX = Math.max(0, Math.min(initialCropX + deltaX, currentState.image.width - cropWidth));
        cropY = Math.max(0, Math.min(initialCropY + deltaY, currentState.image.height - cropHeight));
      } else {
        // Resize based on handle direction
        if (handle.includes('e')) {
          const newWidth = Math.max(10, initialCropWidth + deltaX);
          if (cropAspectRatio) {
            cropWidth = Math.min(newWidth, currentState.image.width - cropX);
            cropHeight = Math.round(cropWidth / cropAspectRatio);
          } else {
            cropWidth = Math.min(newWidth, currentState.image.width - cropX);
          }
        }
        if (handle.includes('w')) {
          const newWidth = Math.max(10, initialCropWidth - deltaX);
          const newX = initialCropX + deltaX;
          if (newX >= 0 && newWidth >= 10) {
            cropX = newX;
            if (cropAspectRatio) {
              cropWidth = newWidth;
              cropHeight = Math.round(cropWidth / cropAspectRatio);
            } else {
              cropWidth = newWidth;
            }
          }
        }
        if (handle.includes('s')) {
          const newHeight = Math.max(10, initialCropHeight + deltaY);
          if (cropAspectRatio) {
            cropHeight = Math.min(newHeight, currentState.image.height - cropY);
            cropWidth = Math.round(cropHeight * cropAspectRatio);
          } else {
            cropHeight = Math.min(newHeight, currentState.image.height - cropY);
          }
        }
        if (handle.includes('n')) {
          const newHeight = Math.max(10, initialCropHeight - deltaY);
          const newY = initialCropY + deltaY;
          if (newY >= 0 && newHeight >= 10) {
            cropY = newY;
            if (cropAspectRatio) {
              cropHeight = newHeight;
              cropWidth = Math.round(cropHeight * cropAspectRatio);
            } else {
              cropHeight = newHeight;
            }
          }
        }
      }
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

      // Convert image-js image to RGBA if needed (ImageData requires RGBA)
      let rgbaImage = currentState.image;
      if (currentState.image.colorModel !== 'RGBA') {
        rgbaImage = currentState.image.convertColor('RGBA');
      }

      // Get image data and draw to canvas
      const imageData = new ImageData(
        new Uint8ClampedArray(rgbaImage.data),
        rgbaImage.width,
        rgbaImage.height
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

    // If we pushed a state for back button, go back to remove it
    if (window.history.state?.modal === 'image-editor') {
      window.history.back();
    }

    open = false;
    onClose();
  }
</script>

{#if open}
  <dialog class="modal modal-open">
    <div class="modal-box max-w-full sm:max-w-5xl w-full h-screen sm:h-[90vh] p-0 flex flex-col rounded-none sm:rounded-lg m-0">
      <!-- Top Bar -->
      <div class="flex items-center justify-between px-4 py-3 border-b border-base-300">
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="btn btn-sm gap-2"
            onclick={undo}
            disabled={historyIndex <= 0 || loading}
            use:tooltip={{ text: historyIndex <= 0 ? 'No changes to undo' : 'Undo', position: 'bottom' }}
          >
            <Undo class="w-4 h-4" />
          </button>
          <button
            type="button"
            class="btn btn-sm gap-2"
            onclick={redo}
            disabled={historyIndex >= history.length - 1 || loading}
            use:tooltip={{ text: historyIndex >= history.length - 1 ? 'No changes to redo' : 'Redo', position: 'bottom' }}
          >
            <Redo class="w-4 h-4" />
          </button>
        </div>

        <h3 class="font-semibold truncate flex-1 text-center px-4">{imageName}</h3>

        <div class="flex items-center gap-2">
          <button
            type="button"
            class="btn btn-sm gap-2"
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
        <div class="w-16 bg-base-300 border-r border-base-300 flex flex-col gap-2 p-2 items-center">
          <button
            type="button"
            class="btn btn-sm btn-square {activeTool === 'rotate' ? 'btn-primary' : 'btn-ghost'}"
            onclick={() => activeTool = activeTool === 'rotate' ? null : 'rotate'}
            disabled={loading}
            use:tooltip={{ text: 'Rotate and Flip', position: 'right' }}
          >
            <RotateCw class="w-4 h-4" />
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
            class="btn btn-sm btn-square {activeTool === 'crop' ? 'btn-primary' : 'btn-ghost'}"
            onclick={() => {
              if (activeTool === 'crop') {
                activeTool = null;
              } else {
                activeTool = 'crop';
                initializeCrop();
              }
            }}
            disabled={loading}
            use:tooltip={{ text: 'Crop', position: 'right' }}
          >
            <Crop class="w-4 h-4" />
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

          <button
            type="button"
            class="btn btn-sm btn-square {activeTool === 'adjustments' ? 'btn-primary' : 'btn-ghost'}"
            onclick={() => activeTool = activeTool === 'adjustments' ? null : 'adjustments'}
            disabled={loading}
            use:tooltip={{ text: 'Adjustments', position: 'right' }}
          >
            <SlidersHorizontal class="w-4 h-4" />
          </button>
        </div>

        <!-- Sub-Sidebar for Quick Presets -->
        {#if activeTool === 'rotate' && !loading}
          <div class="w-16 bg-base-200 border-r border-base-300 flex flex-col items-center gap-2 p-2" transition:slide={{ axis: 'x', duration: 200 }}>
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

            <div class="divider my-1"></div>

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
          <div class="w-16 bg-base-200 border-r border-base-300 flex flex-col items-center gap-2 p-2" transition:slide={{ axis: 'x', duration: 200 }}>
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
        {:else if activeTool === 'crop' && !loading}
          <div class="w-16 bg-base-200 border-r border-base-300 flex flex-col items-center gap-2 p-2" transition:slide={{ axis: 'x', duration: 200 }}>
            <button
              type="button"
              class="btn btn-sm btn-square btn-ghost"
              onclick={() => setCropAspectRatio(null)}
              use:tooltip={{ text: 'Free Crop', position: 'right' }}
            >
              <Crop class="w-4 h-4" />
            </button>
            <button
              type="button"
              class="btn btn-sm btn-square btn-ghost"
              onclick={() => setCropAspectRatio(1)}
              use:tooltip={{ text: 'Square (1:1)', position: 'right' }}
            >
              <Square class="w-4 h-4" />
            </button>
            <button
              type="button"
              class="btn btn-sm btn-square btn-ghost"
              onclick={() => setCropAspectRatio(16/9)}
              use:tooltip={{ text: '16:9', position: 'right' }}
            >
              <RectangleHorizontal class="w-4 h-4" />
            </button>
            <button
              type="button"
              class="btn btn-sm btn-square btn-ghost"
              onclick={() => setCropAspectRatio(4/3)}
              use:tooltip={{ text: '4:3', position: 'right' }}
            >
              <RectangleVertical class="w-4 h-4" />
            </button>
          </div>
        {:else if activeTool === 'filters' && !loading}
          <div class="w-16 bg-base-200 border-r border-base-300 flex flex-col items-center gap-2 p-2" transition:slide={{ axis: 'x', duration: 200 }}>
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
            <button
              type="button"
              class="btn btn-sm btn-square btn-ghost"
              onclick={() => applyQuickFilter('threshold')}
              use:tooltip={{ text: 'Threshold (B&W)', position: 'right' }}
            >
              <Layers class="w-4 h-4" />
            </button>
          </div>
        {:else if activeTool === 'adjustments' && !loading}
          <div class="w-80 bg-base-200 border-r border-base-300 p-4 space-y-4" transition:slide={{ axis: 'x', duration: 200 }}>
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
                <label class="text-sm font-medium">Brightness</label>
                <span class="text-xs font-mono">{brightness > 0 ? '+' : ''}{brightness}</span>
              </div>
              <input
                type="range"
                min="-100"
                max="100"
                step="1"
                class="range range-sm range-primary"
                value={brightness}
                oninput={(e) => { brightness = parseInt((e.target as HTMLInputElement).value); updateAdjustmentsPreview(); }}
              />
            </div>

            <!-- Contrast -->
            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <label class="text-sm font-medium">Contrast</label>
                <span class="text-xs font-mono">{contrastAmount > 0 ? '+' : ''}{contrastAmount}</span>
              </div>
              <input
                type="range"
                min="-50"
                max="50"
                step="1"
                class="range range-sm range-primary"
                value={contrastAmount}
                oninput={(e) => { contrastAmount = parseInt((e.target as HTMLInputElement).value); updateAdjustmentsPreview(); }}
              />
            </div>

            <!-- Gamma -->
            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <label class="text-sm font-medium">Gamma</label>
                <span class="text-xs font-mono">{gamma.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0.1"
                max="3"
                step="0.1"
                class="range range-sm range-primary"
                value={gamma}
                oninput={(e) => { gamma = parseFloat((e.target as HTMLInputElement).value); updateAdjustmentsPreview(); }}
              />
            </div>

            <!-- Sharpen -->
            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <label class="text-sm font-medium">Sharpen</label>
                <span class="text-xs font-mono">{sharpenAmount.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min="0"
                max="5"
                step="0.1"
                class="range range-sm range-primary"
                value={sharpenAmount}
                oninput={(e) => { sharpenAmount = parseFloat((e.target as HTMLInputElement).value); updateAdjustmentsPreview(); }}
              />
            </div>

            <!-- Blur -->
            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <label class="text-sm font-medium">Blur</label>
                <span class="text-xs font-mono">{blurAmount.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min="0"
                max="10"
                step="0.1"
                class="range range-sm range-primary"
                value={blurAmount}
                oninput={(e) => { blurAmount = parseFloat((e.target as HTMLInputElement).value); updateAdjustmentsPreview(); }}
              />
            </div>

            <!-- Action Buttons -->
            <div class="pt-2 flex gap-2">
              {#if adjustmentsBaseImage}
                <button
                  type="button"
                  class="btn btn-sm flex-1"
                  onclick={cancelAdjustmentsPreview}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  class="btn btn-sm btn-primary flex-1"
                  onclick={applyAdjustments}
                >
                  Apply
                </button>
              {:else}
                <span class="text-xs opacity-70 text-center w-full">Adjust sliders to preview</span>
              {/if}
            </div>
          </div>
        {/if}

        <!-- Main Content Area -->
        <div class="flex-1 flex flex-col overflow-hidden">
          <!-- Image Preview -->
          <div class="flex-1 bg-base-100 flex items-center justify-center p-4 overflow-hidden h-full">
            {#if loading}
              <span class="loading loading-spinner loading-lg"></span>
            {:else if currentState.dataUrl}
              <div class="relative inline-block max-w-full h-full overflow-auto flex margin-auto {activeTool === 'crop' ? '' : 'content-center'}">
                <img
                  bind:this={imagePreviewRef}
                  src={currentState.dataUrl}
                  alt={imageName}
                  class="max-w-full max-h-full object-contain block"
                  style="image-rendering: crisp-edges;"
                />

                <!-- Crop Overlay -->
                {#if activeTool === 'crop' && currentState.image && imagePreviewRef}
                  {@const imgRect = imagePreviewRef.getBoundingClientRect()}
                  {@const scaleX = imgRect.width / currentState.image.width}
                  {@const scaleY = imgRect.height / currentState.image.height}
                  {@const overlayX = cropX * scaleX}
                  {@const overlayY = cropY * scaleY}
                  {@const overlayWidth = cropWidth * scaleX}
                  {@const overlayHeight = cropHeight * scaleY}

                  <div
                    class="absolute inset-0 pointer-events-none"
                    style="width: {imgRect.width}px; height: {imgRect.height}px;"
                  >
                    <!-- Dark overlay outside crop area -->
                    <svg class="absolute inset-0 w-full h-full">
                      <defs>
                        <mask id="crop-mask">
                          <rect x="0" y="0" width="100%" height="100%" fill="white"/>
                          <rect
                            x={overlayX}
                            y={overlayY}
                            width={overlayWidth}
                            height={overlayHeight}
                            fill="black"
                          />
                        </mask>
                      </defs>
                      <rect
                        x="0"
                        y="0"
                        width="100%"
                        height="100%"
                        fill="black"
                        opacity="0.5"
                        mask="url(#crop-mask)"
                      />
                    </svg>

                    <!-- Crop rectangle with handles -->
                    <div
                      class="absolute border-2 border-primary cursor-move pointer-events-auto"
                      style="left: {overlayX}px; top: {overlayY}px; width: {overlayWidth}px; height: {overlayHeight}px;"
                      onmousedown={(e) => handleCropMouseDown(e, 'move')}
                    >
                      <!-- Corner handles -->
                      <div
                        class="absolute w-3 h-3 bg-primary rounded-full cursor-nw-resize -left-1.5 -top-1.5"
                        onmousedown={(e) => { e.stopPropagation(); handleCropMouseDown(e, 'nw'); }}
                      ></div>
                      <div
                        class="absolute w-3 h-3 bg-primary rounded-full cursor-ne-resize -right-1.5 -top-1.5"
                        onmousedown={(e) => { e.stopPropagation(); handleCropMouseDown(e, 'ne'); }}
                      ></div>
                      <div
                        class="absolute w-3 h-3 bg-primary rounded-full cursor-sw-resize -left-1.5 -bottom-1.5"
                        onmousedown={(e) => { e.stopPropagation(); handleCropMouseDown(e, 'sw'); }}
                      ></div>
                      <div
                        class="absolute w-3 h-3 bg-primary rounded-full cursor-se-resize -right-1.5 -bottom-1.5"
                        onmousedown={(e) => { e.stopPropagation(); handleCropMouseDown(e, 'se'); }}
                      ></div>

                      <!-- Edge handles -->
                      <div
                        class="absolute w-3 h-3 bg-primary rounded-full cursor-n-resize left-1/2 -translate-x-1/2 -top-1.5"
                        onmousedown={(e) => { e.stopPropagation(); handleCropMouseDown(e, 'n'); }}
                      ></div>
                      <div
                        class="absolute w-3 h-3 bg-primary rounded-full cursor-s-resize left-1/2 -translate-x-1/2 -bottom-1.5"
                        onmousedown={(e) => { e.stopPropagation(); handleCropMouseDown(e, 's'); }}
                      ></div>
                      <div
                        class="absolute w-3 h-3 bg-primary rounded-full cursor-w-resize top-1/2 -translate-y-1/2 -left-1.5"
                        onmousedown={(e) => { e.stopPropagation(); handleCropMouseDown(e, 'w'); }}
                      ></div>
                      <div
                        class="absolute w-3 h-3 bg-primary rounded-full cursor-e-resize top-1/2 -translate-y-1/2 -right-1.5"
                        onmousedown={(e) => { e.stopPropagation(); handleCropMouseDown(e, 'e'); }}
                      ></div>
                    </div>
                  </div>
                {/if}
              </div>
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

              {:else if activeTool === 'crop'}
                <div class="flex flex-wrap items-center justify-center gap-4">
                  <div class="flex items-center gap-2">
                    <label class="text-sm font-medium">X:</label>
                    <input
                      type="number"
                      min="0"
                      max={currentState.image ? currentState.image.width - 1 : 0}
                      class="input input-sm input-bordered w-24"
                      bind:value={cropX}
                    />
                    <span class="text-xs opacity-70">px</span>
                  </div>
                  <div class="flex items-center gap-2">
                    <label class="text-sm font-medium">Y:</label>
                    <input
                      type="number"
                      min="0"
                      max={currentState.image ? currentState.image.height - 1 : 0}
                      class="input input-sm input-bordered w-24"
                      bind:value={cropY}
                    />
                    <span class="text-xs opacity-70">px</span>
                  </div>
                  <div class="flex items-center gap-2">
                    <label class="text-sm font-medium">Width:</label>
                    <input
                      type="number"
                      min="1"
                      max={currentState.image ? currentState.image.width : 0}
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
                    <label class="text-sm font-medium">Height:</label>
                    <input
                      type="number"
                      min="1"
                      max={currentState.image ? currentState.image.height : 0}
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
                      Locked {cropAspectRatio === 1 ? '1:1' : cropAspectRatio === 16/9 ? '16:9' : cropAspectRatio === 4/3 ? '4:3' : cropAspectRatio.toFixed(2)}
                    </span>
                  {/if}
                  <button
                    type="button"
                    class="btn btn-sm btn-primary"
                    onclick={applyCrop}
                  >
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
                        max="9"
                        step="2"
                        class="range range-sm range-primary w-48"
                        value={denoiseRadius}
                        oninput={(e) => {
                          // Update display value immediately
                          let value = parseInt((e.target as HTMLInputElement).value);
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
                    <button
                      type="button"
                      class="btn btn-sm"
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
