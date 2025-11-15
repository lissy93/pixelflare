<script lang="ts">
  import { slide } from 'svelte/transition';
  import {
    RotateCcwSquare,
    RotateCwSquare,
    FlipHorizontal2,
    FlipVertical2,
    Expand,
    Shrink,
    Crop,
    Square,
    RectangleHorizontal,
    RectangleVertical,
    Image as ImageIcon,
    ScanLine,
    Contrast,
    Scan,
    Layers,
  } from 'lucide-svelte';
  import { tooltip } from '$lib/actions/tooltip';
  import type { Tool } from './imageEditorTypes';
  import type { ComponentType } from 'svelte';

  interface Props {
    activeTool: Tool;
    onRotate: (degrees: number) => void;
    onFlip: (axis: 'horizontal' | 'vertical') => void;
    onResizePercent: (percent: number) => void;
    onResizeSquare: (size: number) => void;
    onSetCropAspect: (ratio: number | null) => void;
    onQuickFilter: (type: 'grayscale' | 'invert' | 'contrast' | 'edges' | 'threshold') => void;
  }

  const {
    activeTool,
    onRotate,
    onFlip,
    onResizePercent,
    onResizeSquare,
    onSetCropAspect,
    onQuickFilter,
  }: Props = $props();

  const rotateButtons = [
    { degrees: -90, icon: RotateCcwSquare, label: 'Rotate 90° CCW' },
    { degrees: 90, icon: RotateCwSquare, label: 'Rotate 90° CW' },
  ];

  const flipButtons = [
    { axis: 'horizontal' as const, icon: FlipHorizontal2, label: 'Flip Horizontal' },
    { axis: 'vertical' as const, icon: FlipVertical2, label: 'Flip Vertical' },
  ];

  const resizePercentButtons = [
    { percent: 110, icon: Expand, label: 'Expand +10%' },
    { percent: 90, icon: Shrink, label: 'Shrink -10%' },
  ];

  const resizeSquareSizes = [32, 64, 180, 512, 1024];

  const cropAspects = [
    { ratio: null, icon: Crop, label: 'Free Crop' },
    { ratio: 1, icon: Square, label: 'Square (1:1)' },
    { ratio: 16 / 9, icon: RectangleHorizontal, label: '16:9' },
    { ratio: 4 / 3, icon: RectangleVertical, label: '4:3' },
  ];

  const filterButtons: {
    type: 'grayscale' | 'invert' | 'contrast' | 'edges' | 'threshold';
    icon: ComponentType;
    label: string;
  }[] = [
    { type: 'grayscale', icon: ImageIcon, label: 'Grayscale' },
    { type: 'invert', icon: ScanLine, label: 'Invert Colors' },
    { type: 'contrast', icon: Contrast, label: 'Auto Contrast' },
  ];

  const advancedFilters: {
    type: 'grayscale' | 'invert' | 'contrast' | 'edges' | 'threshold';
    icon: ComponentType;
    label: string;
  }[] = [
    { type: 'edges', icon: Scan, label: 'Edge Detect' },
    { type: 'threshold', icon: Layers, label: 'Threshold (B&W)' },
  ];
</script>

{#if activeTool === 'rotate'}
  <div
    class="w-16 bg-base-200 border-r border-base-300 flex flex-col items-center gap-2 p-2"
    transition:slide={{ axis: 'x', duration: 200 }}
  >
    {#each rotateButtons as button}
      {@const Icon = button.icon}
      <button
        type="button"
        class="btn btn-sm btn-square btn-ghost"
        onclick={() => onRotate(button.degrees)}
        use:tooltip={{ text: button.label, position: 'right' }}
      >
        <Icon class="w-4 h-4" />
      </button>
    {/each}

    <div class="divider my-1"></div>

    {#each flipButtons as button}
      {@const Icon = button.icon}
      <button
        type="button"
        class="btn btn-sm btn-square btn-ghost"
        onclick={() => onFlip(button.axis)}
        use:tooltip={{ text: button.label, position: 'right' }}
      >
        <Icon class="w-4 h-4" />
      </button>
    {/each}
  </div>
{:else if activeTool === 'resize'}
  <div
    class="w-16 bg-base-200 border-r border-base-300 flex flex-col items-center gap-2 p-2"
    transition:slide={{ axis: 'x', duration: 200 }}
  >
    {#each resizePercentButtons as button}
      {@const Icon = button.icon}
      <button
        type="button"
        class="btn btn-sm btn-square btn-ghost"
        onclick={() => onResizePercent(button.percent)}
        use:tooltip={{ text: button.label, position: 'right' }}
      >
        <Icon class="w-4 h-4" />
      </button>
    {/each}

    <div class="divider my-1"></div>

    {#each resizeSquareSizes as size}
      <button
        type="button"
        class="btn btn-xs btn-ghost"
        onclick={() => onResizeSquare(size)}
        use:tooltip={{ text: `${size}×${size}px`, position: 'right' }}
      >
        {size}
      </button>
    {/each}
  </div>
{:else if activeTool === 'crop'}
  <div
    class="w-16 bg-base-200 border-r border-base-300 flex flex-col items-center gap-2 p-2"
    transition:slide={{ axis: 'x', duration: 200 }}
  >
    {#each cropAspects as aspect}
      {@const Icon = aspect.icon}
      <button
        type="button"
        class="btn btn-sm btn-square btn-ghost"
        onclick={() => onSetCropAspect(aspect.ratio)}
        use:tooltip={{ text: aspect.label, position: 'right' }}
      >
        <Icon class="w-4 h-4" />
      </button>
    {/each}
  </div>
{:else if activeTool === 'filters'}
  <div
    class="w-16 bg-base-200 border-r border-base-300 flex flex-col items-center gap-2 p-2"
    transition:slide={{ axis: 'x', duration: 200 }}
  >
    {#each filterButtons as button}
      {@const Icon = button.icon}
      <button
        type="button"
        class="btn btn-sm btn-square btn-ghost"
        onclick={() => onQuickFilter(button.type)}
        use:tooltip={{ text: button.label, position: 'right' }}
      >
        <Icon class="w-4 h-4" />
      </button>
    {/each}

    <div class="divider my-1"></div>

    {#each advancedFilters as button}
      {@const Icon = button.icon}
      <button
        type="button"
        class="btn btn-sm btn-square btn-ghost"
        onclick={() => onQuickFilter(button.type)}
        use:tooltip={{ text: button.label, position: 'right' }}
      >
        <Icon class="w-4 h-4" />
      </button>
    {/each}
  </div>
{/if}
