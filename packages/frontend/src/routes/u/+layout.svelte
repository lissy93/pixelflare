<script lang="ts">
  import Navbar from '$lib/components/layout/Navbar.svelte';
</script>

<!-- Skip to main content link for accessibility -->
<a
  href="#main-content"
  class="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-content focus:rounded-lg focus:shadow-lg"
>
  Skip to main content
</a>

<Navbar />

<main id="main-content" class="max-w-7xl mt-10 mx-auto px-4 sm:px-6 lg:px-8 py-8">
  <slot />
</main>
