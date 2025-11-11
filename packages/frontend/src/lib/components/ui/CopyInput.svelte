<script lang="ts">
  import { Copy, Check } from 'lucide-svelte';
  import { copyToClipboard } from '$lib/utils/format';
  import toast from '$lib/components/ui/Toast';

  interface Props {
    value: string;
    label?: string;
    copied?: boolean;
    onCopy?: () => void;
  }

  const { value, label, copied = false, onCopy }: Props = $props();

  let localCopied = $state(false);

  async function handleCopy() {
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
  <div class="join w-full">
    <input
      type="text"
      {value}
      readonly
      class="input input-bordered input-sm join-item flex-1 font-mono text-xs overflow-x-auto
             focus:input-primary focus:outline-none transition-colors duration-200"
      aria-label={label || 'Copy input'}
      onclick={(e) => e.currentTarget.select()}
    />
    <button
      class="btn btn-sm join-item transition-all duration-200 bg-base-100"
      class:btn-success={isCopied}
      class:hover:btn-primary={!isCopied}
      onclick={handleCopy}
      aria-label={label ? `Copy ${label}` : 'Copy'}
    >
      <label class="swap swap-rotate">
        <input type="checkbox" checked={isCopied} class="hidden" />
        <Check class="swap-on w-3.5 h-3.5 transition-transform duration-200" />
        <Copy class="swap-off w-3.5 h-3.5 transition-transform duration-200" />
      </label>
    </button>
  </div>
</div>
