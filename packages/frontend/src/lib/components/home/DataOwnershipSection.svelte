<script lang="ts">
  import { scrollReveal } from '$lib/actions/scrollReveal';
  import {
    Database,
    Globe2,
    Download,
    FileSearch,
    ArrowLeftRight,
    Lock,
    Code2,
  } from 'lucide-svelte';

  const features = [
    {
      icon: Globe2,
      title: 'Custom Domains',
      description: 'Brand consistency and seamless migration with your own domain',
    },
    {
      icon: Download,
      title: 'Automated Backups',
      description: 'Sync to any S3-compatible storage provider automatically',
    },
    {
      icon: FileSearch,
      title: 'Complete Audit Logs',
      description: 'Track every action for compliance and security purposes',
    },
    {
      icon: ArrowLeftRight,
      title: 'Zero Lock-in',
      description: 'Standard formats and APIs for easy transfer to/from providers',
    },
    {
      icon: Code2,
      title: 'Open Standards',
      description: 'Built on S3 API, REST, and OAuth for maximum compatibility',
    },
    {
      icon: Lock,
      title: 'Full Control',
      description: 'You own the infrastructure, keys, and access policies',
    },
  ];
</script>

<section
  id="data-ownership"
  class="min-h-[calc(100vh-3rem)] py-12 md:py-20 relative overflow-hidden bg-gradient-to-b from-base-200 to-base-100"
>
  <div class="container mx-auto px-4">
    <div class="max-w-5xl mx-auto">
      <!-- Header -->
      <div class="text-center mb-8" use:scrollReveal={{ duration: 600 }}>
        <div class="inline-flex items-center gap-2 px-3 py-1.5 bg-purple-500/10 rounded-full mb-3">
          <Database size={14} class="text-purple-500" />
          <span class="text-xs font-medium text-purple-500 uppercase tracking-wider"
            >Data Sovereignty</span
          >
        </div>
        <h2 class="text-3xl md:text-4xl font-bold mb-3">
          Own your <span class="text-purple-500">data</span>
        </h2>
        <p class="text-base text-base-content/60 max-w-xl mx-auto">
          Full control over your assets, infrastructure, and access policies
        </p>
      </div>

      <!-- Main Card with Feature List -->
      <div
        class="card bg-base-100/80 backdrop-blur border border-base-300/50 shadow-lg opacity-0"
        use:scrollReveal={{ duration: 600, delay: 100 }}
      >
        <div class="card-body p-8">
          <div class="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-6">
            {#each features as feature, i}
              {@const Icon = feature.icon}
              <div
                class="flex items-start gap-3 opacity-0"
                use:scrollReveal={{ duration: 500, delay: 200 + i * 80 }}
              >
                <div class="p-2.5 rounded-lg bg-purple-500/10 text-purple-500 mt-0.5">
                  <Icon size={20} />
                </div>
                <div class="flex-1">
                  <h3 class="font-semibold text-sm mb-1">{feature.title}</h3>
                  <p class="text-xs text-base-content/60 leading-relaxed">{feature.description}</p>
                </div>
              </div>
            {/each}
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

<style>
  .card {
    position: relative;
    overflow: hidden;
    border-radius: 1rem;
    corner-shape: squircle(1rem);
    box-shadow:
      0 8px 20px -6px rgb(0 0 0 / 0.12),
      0 2px 6px -2px rgb(0 0 0 / 0.08),
      inset 0 1px 2px 0 rgb(255 255 255 / 0.04),
      inset 0 -1px 3px 0 rgb(0 0 0 / 0.02);
  }

  .card::before {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(
      135deg,
      rgb(255 255 255 / 0.1) 0%,
      rgb(255 255 255 / 0.03) 40%,
      transparent 60%
    );
    opacity: 0.3;
    border-radius: inherit;
    pointer-events: none;
  }
</style>
