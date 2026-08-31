<script lang="ts">
  import { Lock } from '@lucide/svelte';

  interface Props {
    size?: 'sm' | 'md' | 'lg';
    imageView?: boolean;
  }

  const { size = 'md', imageView = false }: Props = $props();

  const iconSize = $derived(size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-20 h-20' : 'w-10 h-10');
  const textSize = $derived(size === 'lg' ? 'text-base' : 'text-xs');
</script>

{#if imageView}
  <div class="w-full h-fit flex items-center justify-center relative">
    <div class="z-10 flex flex-col items-center justify-center gap-2 opacity-40">
      <Lock class={iconSize} />
      <span class="{textSize} text-lg">Encrypted</span>
    </div>
  </div>
{:else}
  <div class="w-full h-full bg-base-200 flex items-center justify-center relative">
    <div class="absolute inset-0 bg-gradient-to-br from-base-200 to-base-300"></div>
    <div class="relative z-10 flex flex-col items-center justify-center gap-2 opacity-40">
      <Lock class={iconSize} />
      <span class="{textSize} font-medium">Encrypted</span>
    </div>
  </div>
{/if}
