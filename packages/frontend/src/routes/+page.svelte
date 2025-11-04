<script lang="ts">
  import { Rocket, ShieldCheck, Zap, CheckCircle } from 'lucide-svelte';
  import Navbar from '$lib/components/layout/Navbar.svelte';
  import Footer from '$lib/components/layout/Footer.svelte';
  import { authStore } from '$lib/stores/auth.svelte';

  const features = [
    {
      icon: Rocket,
      title: 'Lightning Fast',
      description: 'Served on Cloudflare\'s global edge network for instant image delivery'
    },
    {
      icon: ShieldCheck,
      title: 'Secure & Private',
      description: 'Your images, your infrastructure. Self-hosted with enterprise-grade security'
    },
    {
      icon: Zap,
      title: 'Auto Transformations',
      description: 'On-the-fly resizing, cropping, and format conversion with intelligent caching'
    },
    {
      icon: CheckCircle,
      title: 'Free & Open Source',
      description: 'Deploy for free on Cloudflare\'s generous free tier. No vendor lock-in'
    }
  ];
</script>

<svelte:head>
  <title>PixelFlare CDN - Self-hosted Image CDN on Cloudflare</title>
  <meta name="description" content="Deploy your own Imgur alternative on Cloudflare. Fast, secure, and cost-effective image hosting with automatic transformations." />
</svelte:head>

<div class="flex flex-col min-h-screen">
  <Navbar transparent />

  <!-- Hero Section -->
  <section class="flex-1 bg-gradient-to-b from-primary to-base-100">
    <div class="max-w-screen-xl px-4 py-32 mx-auto text-center lg:py-48">
      <h1 class="mb-4 text-4xl font-extrabold tracking-tight leading-none md:text-5xl lg:text-6xl">
        Your Own Image CDN
        <span class="text-primary">on Cloudflare</span>
      </h1>

      <p class="mb-8 text-lg font-normal opacity-80 lg:text-xl sm:px-16 lg:px-48">
        Deploy your own Imgur alternative in minutes. Fast, secure, and cost-effective image hosting with automatic transformations.
      </p>

      <div class="flex flex-col space-y-4 sm:flex-row sm:justify-center sm:space-y-0 sm:space-x-4">
        {#if authStore.isAuthenticated}
          <a href="/app" class="btn btn-primary btn-lg">
            Go to Dashboard
          </a>
        {:else}
          <a href="/app" class="btn btn-primary btn-lg">
            Get Started
          </a>
        {/if}

        <a href="/docs" class="btn btn-outline btn-lg">
          Read Documentation
        </a>
      </div>
    </div>
  </section>

  <!-- Features Section -->
  <section class="bg-base-100">
    <div class="max-w-screen-xl px-4 py-16 mx-auto lg:py-24">
      <div class="mb-12 text-center">
        <h2 class="mb-4 text-3xl font-extrabold tracking-tight">
          Why PixelFlare?
        </h2>
        <p class="opacity-70 text-xl">
          Everything you need for modern image hosting
        </p>
      </div>

      <div class="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
        {#each features as feature}
          <div class="card bg-base-200 shadow-lg">
            <div class="card-body items-center text-center">
              <div class="flex items-center justify-center w-12 h-12 mb-4 rounded-lg bg-primary text-primary-content">
                <svelte:component this={feature.icon} class="w-6 h-6" />
              </div>
              <h3 class="card-title text-xl">
                {feature.title}
              </h3>
              <p class="opacity-70">
                {feature.description}
              </p>
            </div>
          </div>
        {/each}
      </div>
    </div>
  </section>

  <!-- CTA Section -->
  <section class="bg-primary text-primary-content">
    <div class="max-w-screen-xl px-4 py-16 mx-auto text-center lg:py-24">
      <h2 class="mb-4 text-3xl font-extrabold md:text-4xl">
        Ready to get started?
      </h2>
      <p class="mb-8 text-lg opacity-90">
        Deploy your own image CDN in under 5 minutes
      </p>
      <a href="/app" class="btn btn-neutral btn-lg">
        Sign In with GitHub
      </a>
    </div>
  </section>

  <Footer />
</div>
