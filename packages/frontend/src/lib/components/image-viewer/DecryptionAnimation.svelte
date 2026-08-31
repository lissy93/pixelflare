<script lang="ts">
  import { scale, fade } from 'svelte/transition';
  import { Cog } from '@lucide/svelte';
  import { t, m } from '$lib/utils/language';
</script>

<div
  class="w-full h-64 flex flex-col items-center justify-center gap-4 bg-gradient-to-br from-base-300 to-base-200 rounded-lg relative overflow-hidden"
  in:scale={{ duration: 400, start: 0.95 }}
  out:fade={{ duration: 300 }}
>
  <!-- Animated background glow -->
  <div
    class="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 animate-pulse"
  ></div>

  <!-- Spinning cog with non-linear animation -->
  <div class="relative z-10">
    <Cog class="w-20 h-20 text-primary/70 cog-spin" />
  </div>

  <!-- Decrypting text with shimmer effect -->
  <div class="text-center relative z-10">
    <p
      class="text-base font-medium bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent animate-pulse"
    >
      Decrypting
    </p>
    <p class="text-xs opacity-50 mt-1">{t(m.encryption_algorithm)}</p>
  </div>

  <!-- Particle effects -->
  <div class="absolute inset-0 pointer-events-none">
    <div
      class="absolute top-1/4 left-1/4 w-2 h-2 bg-primary/30 rounded-full animate-ping"
      style="animation-delay: 0s;"
    ></div>
    <div
      class="absolute top-1/3 right-1/3 w-1.5 h-1.5 bg-accent/30 rounded-full animate-ping"
      style="animation-delay: 0.5s;"
    ></div>
    <div
      class="absolute bottom-1/3 left-1/3 w-1 h-1 bg-primary/20 rounded-full animate-ping"
      style="animation-delay: 1s;"
    ></div>
  </div>
</div>

<style>
  @keyframes cog-spin-nonlinear {
    0% {
      transform: rotate(0deg);
    }
    20% {
      transform: rotate(90deg);
    }
    40% {
      transform: rotate(180deg);
    }
    50% {
      transform: rotate(200deg);
    }
    70% {
      transform: rotate(270deg);
    }
    100% {
      transform: rotate(360deg);
    }
  }

  :global(.cog-spin) {
    animation: cog-spin-nonlinear 3s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite;
  }
</style>
