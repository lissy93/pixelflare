<script lang="ts">
  import { Zap, FileImage, Upload, Shield, Globe2, Workflow } from '@lucide/svelte';
  import { scrollReveal } from '$lib/actions/scrollReveal';
  import { parallax } from '$lib/actions/parallax';
  import { t, m } from '$lib/utils/language';
  import { onMount } from 'svelte';

  interface Spec {
    icon: typeof Zap;
    labelKey: string;
    valueKey: string;
    suffixKey?: string;
    animate?: boolean;
  }

  interface Integration {
    icon: typeof Workflow;
    nameKey: string;
    descriptionKey: string;
  }

  const specs: Spec[] = [
    {
      icon: Zap,
      labelKey: 'home_tech_specs_edge_locations_label',
      valueKey: 'home_tech_specs_edge_locations_value',
      animate: false,
    },
    {
      icon: Globe2,
      labelKey: 'home_tech_specs_global_reach_label',
      valueKey: 'home_tech_specs_global_reach_value',
      animate: false,
    },
    {
      icon: FileImage,
      labelKey: 'home_tech_specs_formats_label',
      valueKey: 'home_tech_specs_formats_value',
      animate: false,
    },
    {
      icon: Upload,
      labelKey: 'home_tech_specs_file_size_label',
      valueKey: 'home_tech_specs_file_size_value',
      suffixKey: 'home_tech_specs_file_size_suffix',
      animate: false,
    },
    {
      icon: Shield,
      labelKey: 'home_tech_specs_uptime_label',
      valueKey: 'home_tech_specs_uptime_value',
      suffixKey: 'home_tech_specs_uptime_suffix',
      animate: true,
    },
    {
      icon: Workflow,
      labelKey: 'home_tech_specs_rate_limit_label',
      valueKey: 'home_tech_specs_rate_limit_value',
      suffixKey: 'home_tech_specs_rate_limit_suffix',
      animate: false,
    },
  ];

  const integrations: Integration[] = [
    {
      icon: Workflow,
      nameKey: 'home_tech_specs_integration_rest_api_name',
      descriptionKey: 'home_tech_specs_integration_rest_api_description',
    },
    {
      icon: Upload,
      nameKey: 'home_tech_specs_integration_web_upload_name',
      descriptionKey: 'home_tech_specs_integration_web_upload_description',
    },
    {
      icon: Shield,
      nameKey: 'home_tech_specs_integration_s3_backup_name',
      descriptionKey: 'home_tech_specs_integration_s3_backup_description',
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
        {t(m.home_tech_specs_title, {
          performance: `<span class="text-primary">${t(m.home_tech_specs_title_performance)}</span>`,
          scale: `<span class="text-accent">${t(m.home_tech_specs_title_scale)}</span>`,
        })}
      </h2>
      <p class="text-lg md:text-xl text-base-content/70">
        {t(m.home_tech_specs_subtitle)}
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
                {animatedValue.toFixed(1)}{spec.suffixKey
                  ? t(
                      m[spec.suffixKey as keyof typeof m] as (
                        inputs?: never,
                        options?: never
                      ) => string
                    )
                  : ''}
              {:else}
                {t(
                  m[spec.valueKey as keyof typeof m] as (inputs?: never, options?: never) => string
                )}{spec.suffixKey
                  ? t(
                      m[spec.suffixKey as keyof typeof m] as (
                        inputs?: never,
                        options?: never
                      ) => string
                    )
                  : ''}
              {/if}
            </div>

            <!-- Label -->
            <p class="text-base-content/70">
              {t(m[spec.labelKey as keyof typeof m] as (inputs?: never, options?: never) => string)}
            </p>
          </div>
        </div>
      {/each}
    </div>

    <!-- Integrations -->
    <div class="max-w-4xl mx-auto" use:scrollReveal={{ duration: 600, translateY: 40 }}>
      <h3 class="text-2xl md:text-3xl font-bold text-center mb-8">
        {t(m.home_tech_specs_integration_heading)}
      </h3>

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
                <h4 class="card-title text-lg">
                  {t(
                    m[integration.nameKey as keyof typeof m] as (
                      inputs?: never,
                      options?: never
                    ) => string
                  )}
                </h4>
              </div>
              <p class="text-sm text-base-content/70">
                {t(
                  m[integration.descriptionKey as keyof typeof m] as (
                    inputs?: never,
                    options?: never
                  ) => string
                )}
              </p>
            </div>
          </div>
        {/each}
      </div>
    </div>

    <!-- Format support badges -->
    <div class="mt-16 text-center" use:scrollReveal={{ duration: 600, delay: 200 }}>
      <p class="text-sm text-base-content/60 mb-4">{t(m.home_tech_specs_formats_heading)}</p>
      <div class="flex flex-wrap justify-center gap-3">
        {#each ['home_tech_specs_format_webp', 'home_tech_specs_format_avif', 'home_tech_specs_format_png', 'home_tech_specs_format_jpeg', 'home_tech_specs_format_gif', 'home_tech_specs_format_svg'] as formatKey}
          <div class="badge badge-lg badge-outline gap-2">
            <FileImage size={14} />
            {t(m[formatKey as keyof typeof m] as (inputs?: never, options?: never) => string)}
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
