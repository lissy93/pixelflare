<script lang="ts">
  import Navbar from '$lib/components/layout/Navbar.svelte';
  import Footer from '$lib/components/layout/Footer.svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import PricingSection from '$lib/components/home/PricingSection.svelte';
</script>

<PageMeta route="about/pricing" />

<div class="flex flex-col min-h-screen bg-gradient-to-b from-base-200 to-base-100">
  <Navbar />
  <PricingSection />
  <Footer />
</div>
