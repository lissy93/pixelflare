<script lang="ts">
  import PageMeta from '$lib/components/PageMeta.svelte';
  import { Info } from 'lucide-svelte';
</script>

<PageMeta route="settings-debug" />

<div class="space-y-6">
  <!-- Placeholder About Page -->
  <div class="flex flex-col items-center justify-center py-16 text-center">
    <div class="rounded-full bg-base-200 p-6 mb-6">
      <Info class="w-16 h-16 text-base-content/60" />
    </div>
    <h2 class="text-2xl font-bold mb-2">About PixelFlare</h2>
    <p class="text-base-content/70 max-w-md">
      This page is currently under construction. Check back later for information about this
      instance.
    </p>
  </div>
</div>
