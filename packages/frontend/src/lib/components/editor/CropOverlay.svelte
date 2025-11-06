<script lang="ts">
  import type { Image } from 'image-js';

  interface Props {
    cropX: number;
    cropY: number;
    cropWidth: number;
    cropHeight: number;
    image: Image;
    imageElement: HTMLImageElement;
    onMouseDown: (e: MouseEvent, handle: string) => void;
  }

  let { cropX, cropY, cropWidth, cropHeight, image, imageElement, onMouseDown }: Props = $props();

  const imgRect = $derived(imageElement.getBoundingClientRect());
  const scaleX = $derived(imgRect.width / image.width);
  const scaleY = $derived(imgRect.height / image.height);
  const overlayX = $derived(cropX * scaleX);
  const overlayY = $derived(cropY * scaleY);
  const overlayWidth = $derived(cropWidth * scaleX);
  const overlayHeight = $derived(cropHeight * scaleY);

  const handles = [
    { id: 'nw', cursor: 'nw-resize', class: '-left-1.5 -top-1.5' },
    { id: 'ne', cursor: 'ne-resize', class: '-right-1.5 -top-1.5' },
    { id: 'sw', cursor: 'sw-resize', class: '-left-1.5 -bottom-1.5' },
    { id: 'se', cursor: 'se-resize', class: '-right-1.5 -bottom-1.5' },
    { id: 'n', cursor: 'n-resize', class: 'left-1/2 -translate-x-1/2 -top-1.5' },
    { id: 's', cursor: 's-resize', class: 'left-1/2 -translate-x-1/2 -bottom-1.5' },
    { id: 'w', cursor: 'w-resize', class: 'top-1/2 -translate-y-1/2 -left-1.5' },
    { id: 'e', cursor: 'e-resize', class: 'top-1/2 -translate-y-1/2 -right-1.5' }
  ];
</script>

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
    role="button"
    tabindex="0"
    class="absolute border-2 border-primary cursor-move pointer-events-auto"
    style="left: {overlayX}px; top: {overlayY}px; width: {overlayWidth}px; height: {overlayHeight}px;"
    onmousedown={(e) => onMouseDown(e, 'move')}
    onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') e.preventDefault(); }}
  >
    {#each handles as handle}
      <div
        role="button"
        tabindex="0"
        class="absolute w-3 h-3 bg-primary rounded-full cursor-{handle.cursor} {handle.class}"
        onmousedown={(e) => { e.stopPropagation(); onMouseDown(e, handle.id); }}
      ></div>
    {/each}
  </div>
</div>
