<script lang="ts">
  import { page } from '$app/stores';
  import { Home, ArrowLeft, Search, AlertCircle } from '@lucide/svelte';
  import Navbar from '$lib/components/layout/Navbar.svelte';
  import Footer from '$lib/components/layout/Footer.svelte';
  import { t, m } from '$lib/utils/language';

  const status = $page.status;
  const message = $page.error?.message || 'An unexpected error occurred';

  const notFoundTitle = $derived.by(() => t(m.error_notFound));
  const serverErrorTitle = $derived.by(() => t(m.error_serverError));
  const goHome = $derived.by(() => t(m.error_goHome));

  const errorDetails = $derived.by(() => {
    if (status === 404) {
      return {
        title: notFoundTitle,
        description: "The page you're looking for doesn't exist or has been moved.",
        suggestions: [
          'Check the URL for typos',
          'Go back to the previous page',
          'Visit our home page',
        ],
      };
    } else if (status >= 500) {
      return {
        title: serverErrorTitle,
        description:
          "Something went wrong on our end. We've been notified, and will work to fix it.",
        suggestions: [
          'Try refreshing the page',
          'Wait a few moments and try again',
          'Contact support if the problem persists',
        ],
      };
    } else {
      return {
        title: 'Error',
        description: message,
        suggestions: ['Go back to the previous page', 'Visit our home page'],
      };
    }
  });
</script>

<svelte:head>
  <title>{status} - Pixflare CDN</title>
</svelte:head>

<div class="flex flex-col min-h-screen">
  <Navbar />

  <div class="flex-1 flex items-center justify-center bg-base-100 px-4 mx-auto mt-20 mb-10">
    <div class="max-w-2xl w-full text-center space-y-8">
      <div class="space-y-4">
        <div class="flex justify-center">
          <div class="rounded-full p-6 bg-error/10 flex items-center justify-center">
            <AlertCircle class="w-16 h-16 text-error" />
          </div>
        </div>

        <h1 class="text-7xl font-bold text-primary">
          {status}
        </h1>

        <h2 class="text-3xl font-bold">
          {errorDetails.title}
        </h2>

        <p class="text-lg opacity-70 max-w-md mx-auto">
          {errorDetails.description}
        </p>
      </div>

      {#if errorDetails.suggestions.length > 0}
        <div class="card bg-base-200">
          <div class="card-body">
            <h3 class="font-semibold text-left mb-0">What you can try:</h3>
            <ul class="text-left space-y-1 opacity-80">
              {#each errorDetails.suggestions as suggestion}
                <li class="flex items-start gap-2">
                  <span class="text-primary">•</span>
                  <span>{suggestion}</span>
                </li>
              {/each}
            </ul>
          </div>
        </div>
      {/if}

      <div class="flex gap-3 justify-center flex-wrap">
        <button onclick={() => window.history.back()} class="btn btn-ghost gap-2">
          <ArrowLeft class="w-4 h-4" />
          Go Back
        </button>
        <a href="/" class="btn btn-primary gap-2">
          <Home class="w-4 h-4" />
          {goHome}
        </a>
        <a href="/explore" class="btn btn-ghost gap-2">
          <Search class="w-4 h-4" />
          Explore
        </a>
      </div>
    </div>
  </div>

  <Footer />
</div>
