<script lang="ts">
  import { page } from '$app/stores';
  import Navbar from '$lib/components/layout/Navbar.svelte';
  import Footer from '$lib/components/layout/Footer.svelte';

  const status = $page.status;
  const message = $page.error?.message || 'An unexpected error occurred';
</script>

<svelte:head>
  <title>{status} - PixelFlare CDN</title>
</svelte:head>

<div class="flex flex-col min-h-screen">
  <Navbar />

  <div class="flex-1 flex items-center justify-center bg-base-100">
    <div class="text-center px-4">
      <h1 class="mb-4 text-7xl font-bold text-primary">
        {status}
      </h1>

      <h2 class="mb-4 text-3xl font-bold">
        {status === 404 ? 'Page Not Found' : 'Something Went Wrong'}
      </h2>

      <p class="mb-8 text-lg opacity-70">
        {message}
      </p>

      <a href="/" class="btn btn-primary">
        Go Back Home
      </a>
    </div>
  </div>

  <Footer />
</div>
