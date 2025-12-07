<script lang="ts">
  import { Copy, Check } from 'lucide-svelte';
  import { copyToClipboard } from '$lib/utils/format';
  import toast from '$lib/components/ui/Toast';

  interface Props {
    value: string;
    label?: string;
    copied?: boolean;
    onCopy?: () => void;
    multiline?: boolean;
  }

  const { value, label, copied = false, onCopy, multiline = false }: Props = $props();

  let localCopied = $state(false);
  let copying = $state(false);

  async function handleCopy() {
    // Guard: prevent multiple simultaneous calls
    if (copying) return;

    copying = true;
    try {
      const success = await copyToClipboard(value);
      if (success) {
        localCopied = true;
        // Only show toast if no onCopy callback is provided (to avoid duplication)
        if (!onCopy) {
          toast.success('Copied to clipboard');
        }
        setTimeout(() => (localCopied = false), 1000);
        onCopy?.();
      } else {
        toast.error('Failed to copy to clipboard');
      }
    } finally {
      // Reset copying flag after a small delay
      setTimeout(() => (copying = false), 100);
    }
  }

  const isCopied = $derived(copied || localCopied);
</script>

<div class="form-control">
  {#if label}
    <label class="label py-1">
      <span class="label-text text-sm font-medium">{label}</span>
      {#if isCopied}
        <span
          class="label-text-alt text-success text-xs flex items-center gap-1 transition-opacity"
        >
          <Check class="w-3 h-3" />
          Copied
        </span>
      {/if}
    </label>
  {/if}
  <div class="join w-full {multiline ? 'flex-col sm:flex-row' : ''}">
    {#if multiline}
      <textarea
        {value}
        readonly
        rows={value.split('\n').length}
        class="textarea textarea-bordered join-item flex-1 font-mono text-xs resize-none
               focus:textarea-primary focus:outline-none transition-colors duration-200
               whitespace-pre overflow-x-auto"
        style="tab-size: 2;"
        aria-label={label || 'Copy input'}
        onclick={(e) => e.currentTarget.select()}
      ></textarea>
    {:else}
      <input
        type="text"
        {value}
        readonly
        class="input input-bordered input-sm join-item flex-1 font-mono text-xs overflow-x-auto
               focus:input-primary focus:outline-none transition-colors duration-200"
        aria-label={label || 'Copy input'}
        onclick={(e) => e.currentTarget.select()}
      />
    {/if}
    <button
      class="btn btn-sm join-item transition-all duration-200 bg-base-100 {multiline
        ? 'self-start'
        : ''}"
      class:btn-success={isCopied}
      class:hover:btn-primary={!isCopied}
      onclick={handleCopy}
      aria-label={label ? `Copy ${label}` : 'Copy'}
      disabled={copying}
    >
      {#if isCopied}
        <Check class="w-3.5 h-3.5 transition-transform duration-200" />
      {:else}
        <Copy class="w-3.5 h-3.5 transition-transform duration-200" />
      {/if}
    </button>
  </div>
</div>
