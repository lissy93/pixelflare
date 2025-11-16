<script lang="ts">
  import { page } from '$app/stores';
  import Navbar from '$lib/components/layout/Navbar.svelte';
  import Footer from '$lib/components/layout/Footer.svelte';
  import { t, m } from '$lib/utils/language';

  const status = $page.status;
  const message = $page.error?.message || 'An unexpected error occurred';

  const notFoundTitle = $derived.by(() => t(m.error_notFound));
  const serverErrorTitle = $derived.by(() => t(m.error_serverError));
  const goHome = $derived.by(() => t(m.error_goHome));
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
        {status === 404 ? notFoundTitle : serverErrorTitle}
      </h2>

      <p class="mb-8 text-lg opacity-70">
        {message}
      </p>

      <a href="/" class="btn btn-primary">{goHome}</a>
    </div>
  </div>

  <Footer />
</div>
