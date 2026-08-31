<script lang="ts">
  import { RotateCw, Maximize2, Crop, Sparkles, FileDown, SlidersHorizontal } from '@lucide/svelte';
  import { tooltip } from '$lib/actions/tooltip';
  import type { Tool } from './imageEditorTypes';

  interface Props {
    activeTool: Tool;
    loading: boolean;
    onToolSelect: (tool: Tool) => void;
  }

  const { activeTool, loading, onToolSelect }: Props = $props();

  const tools = [
    { id: 'rotate' as Tool, icon: RotateCw, label: 'Rotate and Flip' },
    { id: 'resize' as Tool, icon: Maximize2, label: 'Resize' },
    { id: 'crop' as Tool, icon: Crop, label: 'Crop' },
    { id: 'filters' as Tool, icon: Sparkles, label: 'Filters' },
    { id: 'compress' as Tool, icon: FileDown, label: 'Compression' },
    { id: 'adjustments' as Tool, icon: SlidersHorizontal, label: 'Adjustments' },
  ];
</script>

<div class="w-16 bg-base-300 border-r border-base-300 flex flex-col gap-2 p-2 items-center">
  {#each tools as tool}
    {@const Icon = tool.icon}
    <button
      type="button"
      class="btn btn-sm btn-square {activeTool === tool.id ? 'btn-primary' : 'btn-ghost'}"
      onclick={() => onToolSelect(tool.id)}
      disabled={loading}
      use:tooltip={{ text: tool.label, position: 'right' }}
    >
      <Icon class="w-4 h-4" />
    </button>
  {/each}
</div>
