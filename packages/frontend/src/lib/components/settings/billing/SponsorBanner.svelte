<script lang="ts">
  import { Heart } from '@lucide/svelte';

  interface Props {
    isSponsor: boolean;
  }

  const { isSponsor }: Props = $props();
</script>

<div class="alert bg-pink-500/10 border-pink-500/20">
  <Heart class="w-5 h-5 text-pink-500" />
  <span class="text-sm">
    {#if isSponsor}
      Thanks for supporting Pixelflare on GitHub! As a small thank you, we've upgraded your plan to
      Starter.
    {:else}
      Enjoying Pixelflare? Consider sponsoring us on GitHub to help us cover our costs. <a
        href="https://github.com/sponsors/lissy93"
        target="_blank"
        rel="noopener noreferrer"
        class="link link-hover font-semibold"
      >
        Become a sponsor
      </a>
    {/if}
  </span>
</div>
