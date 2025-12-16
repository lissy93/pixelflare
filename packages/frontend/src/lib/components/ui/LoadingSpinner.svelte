<script lang="ts">
  const { size = 'md', text = 'Loading...' } = $props();

  const sizeClass = $derived(
    {
      sm: 'loading-sm',
      md: 'loading-md',
      lg: 'loading-lg',
    }[size] || 'loading-md'
  );
</script>

<div class="flex flex-col items-center justify-center gap-4 p-8">
  <span class="loading loading-spinner {sizeClass} text-primary"></span>
  {#if text}
    <p class="text-sm opacity-70">{text}</p>
  {/if}
</div>
