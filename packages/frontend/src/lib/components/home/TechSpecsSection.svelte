<script lang="ts">
  import { Zap, FileImage, Upload, Shield, Globe2, Workflow } from 'lucide-svelte';
  import { scrollReveal } from '$lib/actions/scrollReveal';
  import { parallax } from '$lib/actions/parallax';
  import { onMount } from 'svelte';

  interface Spec {
    icon: typeof Zap;
    label: string;
    value: string;
    suffix?: string;
    animate?: boolean;
  }

  interface Integration {
    icon: typeof Workflow;
    name: string;
    description: string;
  }

  const specs: Spec[] = [
    {
      icon: Zap,
      label: 'Edge locations',
      value: '275+',
      suffix: '',
      animate: false,
    },
    {
      icon: Globe2,
      label: 'Global reach',
      value: '100%',
      suffix: '',
      animate: false,
    },
    {
      icon: FileImage,
      label: 'Image formats',
      value: 'WebP, AVIF, PNG, JPEG, GIF',
      suffix: '',
      animate: false,
    },
    {
      icon: Upload,
      label: 'Max file size',
      value: '100',
      suffix: 'MB',
      animate: false,
    },
    {
      icon: Shield,
      label: 'Uptime SLA',
      value: '99.9',
      suffix: '%',
      animate: true,
    },
    {
      icon: Workflow,
      label: 'API rate limit',
      value: '10,000',
      suffix: '/hour',
      animate: false,
    },
  ];

  const integrations: Integration[] = [
    {
      icon: Workflow,
      name: 'REST API',
      description: 'Full-featured API with authentication, CRUD operations, and webhooks',
    },
    {
      icon: Upload,
      name: 'Web Upload',
      description: 'Drag-and-drop interface with batch uploads and progress tracking',
    },
    {
      icon: Shield,
      name: 'S3 Backup',
      description: 'Automated backups to AWS S3, Cloudflare R2, or compatible storage',
    },
  ];

  let isVisible = $state(false);
  let animatedValue = $state(0);

  onMount(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !isVisible) {
            isVisible = true;
            animateCounter();
          }
        });
      },
      { threshold: 0.3 }
    );

    const section = document.getElementById('tech-specs-section');
    if (section) {
      observer.observe(section);
    }

    return () => observer.disconnect();
  });

  function animateCounter() {
    const target = 99.9;
    const duration = 2000;
    const steps = 60;
    const increment = target / steps;
    const stepDuration = duration / steps;

    let current = 0;
    const interval = setInterval(() => {
      current += increment;
      if (current >= target) {
        animatedValue = target;
        clearInterval(interval);
      } else {
        animatedValue = current;
      }
    }, stepDuration);
  }
</script>

<section
  id="tech-specs-section"
  class="py-20 md:py-32 bg-gradient-to-b from-base-100 to-base-200 relative overflow-hidden"
>
  <!-- Parallax background gradients -->
  <div
    class="absolute top-0 right-0 w-96 h-96 bg-accent/10 rounded-full blur-3xl"
    use:parallax={{ intensity: 0.08, direction: 'down' }}
  ></div>
  <div
    class="absolute bottom-0 left-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl"
    use:parallax={{ intensity: 0.12, direction: 'up' }}
  ></div>

  <div class="container mx-auto px-4 relative z-10">
    <!-- Section header -->
    <div class="text-center mb-16 max-w-3xl mx-auto" use:scrollReveal={{ duration: 600 }}>
      <h2 class="text-4xl md:text-5xl lg:text-6xl font-bold mb-6">
        Built for <span class="text-primary">performance</span> and
        <span class="text-accent">scale</span>
      </h2>
      <p class="text-lg md:text-xl text-base-content/70">
        Enterprise-grade infrastructure with the flexibility of open source
      </p>
    </div>

    <!-- Specs grid -->
    <div
      class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16"
      use:scrollReveal={{ stagger: 100, staggerSelector: '.spec-card' }}
    >
      {#each specs as spec}
        {@const Icon = spec.icon}
        <div
          class="spec-card card bg-base-100 border border-base-300/50 shadow-lg hover:shadow-xl hover:border-primary/30 transition-all duration-300"
        >
          <div class="card-body items-center text-center">
            <!-- Icon -->
            <div
              class="w-12 h-12 rounded-lg bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center mb-4"
            >
              <Icon size={24} class="text-primary" />
            </div>

            <!-- Value -->
            <div class="text-3xl md:text-4xl font-bold text-primary mb-2">
              {#if spec.animate}
                {animatedValue.toFixed(1)}{spec.suffix}
              {:else}
                {spec.value}{spec.suffix}
              {/if}
            </div>

            <!-- Label -->
            <p class="text-base-content/70">{spec.label}</p>
          </div>
        </div>
      {/each}
    </div>

    <!-- Integrations -->
    <div class="max-w-4xl mx-auto" use:scrollReveal={{ duration: 600, translateY: 40 }}>
      <h3 class="text-2xl md:text-3xl font-bold text-center mb-8">Seamless integration</h3>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        {#each integrations as integration}
          {@const Icon = integration.icon}
          <div
            class="card bg-base-100/80 backdrop-blur-sm border border-base-300/50 hover:border-primary/50 transition-all duration-300 hover:scale-[1.02]"
          >
            <div class="card-body">
              <div class="flex items-center gap-3 mb-3">
                <div
                  class="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center text-primary-content"
                >
                  <Icon size={20} />
                </div>
                <h4 class="card-title text-lg">{integration.name}</h4>
              </div>
              <p class="text-sm text-base-content/70">{integration.description}</p>
            </div>
          </div>
        {/each}
      </div>
    </div>

    <!-- Format support badges -->
    <div class="mt-16 text-center" use:scrollReveal={{ duration: 600, delay: 200 }}>
      <p class="text-sm text-base-content/60 mb-4">Supported formats</p>
      <div class="flex flex-wrap justify-center gap-3">
        {#each ['WebP', 'AVIF', 'PNG', 'JPEG', 'GIF', 'SVG'] as format}
          <div class="badge badge-lg badge-outline gap-2">
            <FileImage size={14} />
            {format}
          </div>
        {/each}
      </div>
    </div>
  </div>
</section>

<style>
  .card {
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }

  @media (prefers-reduced-motion: reduce) {
    .card {
      transition: none;
    }

    .card:hover {
      transform: none;
    }
  }
</style>
