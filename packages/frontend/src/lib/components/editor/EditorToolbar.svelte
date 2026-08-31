<script lang="ts">
  import { Undo, Redo, X, Check } from '@lucide/svelte';
  import { tooltip } from '$lib/actions/tooltip';

  interface Props {
    imageName: string;
    historyIndex: number;
    historyLength: number;
    loading: boolean;
    canSave: boolean;
    onUndo: () => void;
    onRedo: () => void;
    onSave: () => void;
    onClose: () => void;
  }

  const {
    imageName,
    historyIndex,
    historyLength,
    loading,
    canSave,
    onUndo,
    onRedo,
    onSave,
    onClose,
  }: Props = $props();

  const canUndo = $derived(historyIndex > 0 && !loading);
  const canRedo = $derived(historyIndex < historyLength - 1 && !loading);
</script>

<div class="flex items-center justify-between px-4 py-3 border-b border-base-300">
  <div class="flex items-center gap-2">
    <button
      type="button"
      class="btn btn-sm gap-2"
      onclick={onUndo}
      disabled={!canUndo}
      use:tooltip={{ text: canUndo ? 'Undo' : 'No changes to undo', position: 'bottom' }}
    >
      <Undo class="w-4 h-4" />
    </button>
    <button
      type="button"
      class="btn btn-sm gap-2"
      onclick={onRedo}
      disabled={!canRedo}
      use:tooltip={{ text: canRedo ? 'Redo' : 'No changes to redo', position: 'bottom' }}
    >
      <Redo class="w-4 h-4" />
    </button>
  </div>

  <h3 class="font-semibold truncate flex-1 text-center px-4">{imageName}</h3>

  <div class="flex items-center gap-2">
    <button type="button" class="btn btn-sm gap-2" onclick={onClose} disabled={loading}>
      <X class="w-4 h-4" />
      Cancel
    </button>
    <button
      type="button"
      class="btn btn-sm btn-primary gap-2"
      onclick={onSave}
      disabled={loading || !canSave}
    >
      <Check class="w-4 h-4" />
      Save
    </button>
  </div>
</div>
