<script lang="ts">
  import Navbar from '$lib/components/layout/Navbar.svelte';
  import Footer from '$lib/components/layout/Footer.svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import HeroSection from '$lib/components/home/HeroSection.svelte';
  import StepsContents from '$lib/components/home/StepsContents.svelte';
  import CloudflareSection from '$lib/components/home/CloudflareSection.svelte';
  import CoreFeaturesSection from '$lib/components/home/CoreFeaturesSection.svelte';
  import DataOwnershipSection from '$lib/components/home/DataOwnershipSection.svelte';
  import WebUISection from '$lib/components/home/WebUISection.svelte';
  import StatsSection from '$lib/components/home/StatsSection.svelte';
  import APISection from '$lib/components/home/APISection.svelte';
  import DeploymentSection from '$lib/components/home/DeploymentSection.svelte';
  import PricingSection from '$lib/components/home/PricingSection.svelte';
  import CTASection from '$lib/components/home/CTASection.svelte';
  import '$lib/styles/home-world.css';
</script>

<PageMeta route="home" />

<div class="pf-home flex flex-col min-h-screen">
  <Navbar transparent hideOnTop />

  <main>
    <HeroSection />
    <StepsContents />
    <CoreFeaturesSection />
    <WebUISection />
    <StatsSection />
    <DataOwnershipSection />
    <APISection />
    <DeploymentSection />
    <CloudflareSection />
    <PricingSection />
    <CTASection />
  </main>

  <Footer />
</div>

<style>
  :global(html) {
    scroll-behavior: smooth;
    scroll-padding-top: 4.5rem;
  }

  @media (prefers-reduced-motion: reduce) {
    :global(html) {
      scroll-behavior: auto;
    }
  }
</style>
