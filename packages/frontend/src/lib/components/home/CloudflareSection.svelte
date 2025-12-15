<script lang="ts">
  import type { ComponentType } from 'svelte';
  import { scrollReveal } from '$lib/actions/scrollReveal';
  import { parallax } from '$lib/actions/parallax';
  import { onMount } from 'svelte';
  import '$lib/styles/card-base.css';
  import {
    Server,
    Database,
    HardDrive,
    Sparkles,
    Image as ImageIcon,
    FileCode,
    Workflow,
    BarChart3,
    Zap,
    Globe,
    Shield,
    Bot,
  } from 'lucide-svelte';
  import { t, m } from '$lib/utils/language';

  interface CloudflareService {
    icon: ComponentType;
    name: string;
    description: string;
    usage: string;
  }

  interface Metric {
    value: string;
    label: string;
    suffix?: string;
    animate?: boolean;
  }

  const services: CloudflareService[] = [
    {
      icon: Server,
      name: t(m.home_cloudflare_service_workers),
      description: t(m.home_cloudflare_service_workers_description),
      usage: t(m.home_cloudflare_service_workers_usage),
    },
    {
      icon: HardDrive,
      name: t(m.home_cloudflare_service_r2),
      description: t(m.home_cloudflare_service_r2_description),
      usage: t(m.home_cloudflare_service_r2_usage),
    },
    {
      icon: Database,
      name: t(m.home_cloudflare_service_d1),
      description: t(m.home_cloudflare_service_d1_description),
      usage: t(m.home_cloudflare_service_d1_usage),
    },
    {
      icon: Sparkles,
      name: t(m.home_cloudflare_service_workers_ai),
      description: t(m.home_cloudflare_service_workers_ai_description),
      usage: t(m.home_cloudflare_service_workers_ai_usage),
    },
    {
      icon: ImageIcon,
      name: t(m.home_cloudflare_service_image_resizing),
      description: t(m.home_cloudflare_service_image_resizing_description),
      usage: t(m.home_cloudflare_service_image_resizing_usage),
    },
    {
      icon: FileCode,
      name: t(m.home_cloudflare_service_pages),
      description: t(m.home_cloudflare_service_pages_description),
      usage: t(m.home_cloudflare_service_pages_usage),
    },
    {
      icon: Workflow,
      name: t(m.home_cloudflare_service_queues),
      description: t(m.home_cloudflare_service_queues_description),
      usage: t(m.home_cloudflare_service_queues_usage),
    },
    {
      icon: BarChart3,
      name: t(m.home_cloudflare_service_analytic_engine),
      description: t(m.home_cloudflare_service_analytic_engine_description),
      usage: t(m.home_cloudflare_service_analytic_engine_usage),
    },
    {
      icon: Zap,
      name: t(m.home_cloudflare_service_kv),
      description: t(m.home_cloudflare_service_kv_description),
      usage: t(m.home_cloudflare_service_kv_usage),
    },
    {
      icon: Globe,
      name: t(m.home_cloudflare_service_domains),
      description: t(m.home_cloudflare_service_domains_description),
      usage: t(m.home_cloudflare_service_domains_usage),
    },
    {
      icon: Shield,
      name: t(m.home_cloudflare_service_zero_trust),
      description: t(m.home_cloudflare_service_zero_trust_description),
      usage: t(m.home_cloudflare_service_zero_trust_usage),
    },
    {
      icon: Bot,
      name: t(m.home_cloudflare_service_turnstile),
      description: t(m.home_cloudflare_service_turnstile_description),
      usage: t(m.home_cloudflare_service_turnstile_usage),
    },
  ];

  const metrics: Metric[] = [
    {
      value: '330',
      label: t(m.home_cloudflare_metric_edge_locations),
      suffix: '+',
      animate: false,
    },
    { value: '99.9', label: t(m.home_cloudflare_metric_uptime_sla), suffix: '%', animate: true },
    { value: '~50', label: t(m.home_cloudflare_metric_speed), suffix: 'ms', animate: false },
  ];

  let animatedValue = $state(67);

  onMount(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && animatedValue === 67) {
            animateCounter();
          }
        });
      },
      { threshold: 0.3 }
    );

    const section = document.getElementById('cloudflare-section');
    if (section) {
      observer.observe(section);
    }

    return () => observer.disconnect();
  });

  function animateCounter() {
    const start = 67;
    const target = 99.9;
    const duration = 1000;
    const steps = 60;
    const increment = (target - start) / steps;
    const stepDuration = duration / steps;

    let current = start;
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
  id="cloudflare-section"
  class="min-h-[calc(100vh-3rem)] py-8 md:py-16 bg-gradient-to-b from-base-200 to-base-100 relative overflow-hidden"
>
  <div
    class="absolute top-0 left-0 w-96 h-96 rounded-full blur-3xl opacity-20"
    style="background: #f6821f;"
    use:parallax={{ intensity: 0.1, direction: 'down' }}
  ></div>
  <div
    class="absolute bottom-0 right-0 w-96 h-96 rounded-full blur-3xl opacity-20"
    style="background: #fbad41;"
    use:parallax={{ intensity: 0.12, direction: 'up' }}
  ></div>

  <div class="container mx-auto px-4 relative z-10">
    <div
      class="text-center md:gap-6 mb-4 sm:md-6 md:mb-8 lg:mb-16 max-w-4xl mx-auto"
      use:scrollReveal={{ duration: 600 }}
    >
      <div class="flex items-center justify-center gap-4 mb-6 flex-col sm:flex-row">
        <svg
          class="w-12 h-12 md:w-16 md:h-16"
          viewBox="0 0 256 128"
          version="1.1"
          xmlns="http://www.w3.org/2000/svg"
          xmlns:xlink="http://www.w3.org/1999/xlink"
          preserveAspectRatio="xMidYMid"
        >
          <g>
            <g transform="translate(0.000000, -1.000000)">
              <path
                d="M202.3569,50.394 L197.0459,48.27 C172.0849,104.434 72.7859,70.289 66.8109,86.997 C65.8149,98.283 121.0379,89.143 160.5169,91.056 C172.5559,91.639 178.5929,100.727 173.4809,115.54 L183.5499,115.571 C195.1649,79.362 232.2329,97.841 233.7819,85.891 C231.2369,78.034 191.1809,85.891 202.3569,50.394 Z"
                fill="#FFFFFF"
              ></path>
              <path
                d="M176.332,109.3483 C177.925,104.0373 177.394,98.7263 174.739,95.5393 C172.083,92.3523 168.365,90.2283 163.585,89.6973 L71.17,88.6343 C70.639,88.6343 70.108,88.1033 69.577,88.1033 C69.046,87.5723 69.046,87.0413 69.577,86.5103 C70.108,85.4483 70.639,84.9163 71.701,84.9163 L164.647,83.8543 C175.801,83.3233 187.486,74.2943 191.734,63.6723 L197.046,49.8633 C197.046,49.3313 197.577,48.8003 197.046,48.2693 C191.203,21.1823 166.772,0.9993 138.091,0.9993 C111.535,0.9993 88.697,17.9953 80.73,41.8963 C75.419,38.1783 69.046,36.0533 61.61,36.5853 C48.863,37.6473 38.772,48.2693 37.178,61.0163 C36.647,64.2033 37.178,67.3903 37.71,70.5763 C16.996,71.1073 0,88.1033 0,109.3483 C0,111.4723 0,113.0663 0.531,115.1903 C0.531,116.2533 1.593,116.7843 2.125,116.7843 L172.614,116.7843 C173.676,116.7843 174.739,116.2533 174.739,115.1903 L176.332,109.3483 Z"
                fill="#F4811F"
              ></path>
              <path
                d="M205.5436,49.8628 L202.8876,49.8628 C202.3566,49.8628 201.8256,50.3938 201.2946,50.9248 L197.5766,63.6718 C195.9836,68.9828 196.5146,74.2948 199.1706,77.4808 C201.8256,80.6678 205.5436,82.7918 210.3236,83.3238 L229.9756,84.3858 C230.5066,84.3858 231.0376,84.9168 231.5686,84.9168 C232.0996,85.4478 232.0996,85.9788 231.5686,86.5098 C231.0376,87.5728 230.5066,88.1038 229.4436,88.1038 L209.2616,89.1658 C198.1076,89.6968 186.4236,98.7258 182.1746,109.3478 L181.1116,114.1288 C180.5806,114.6598 181.1116,115.7218 182.1746,115.7218 L252.2826,115.7218 C253.3446,115.7218 253.8756,115.1908 253.8756,114.1288 C254.9376,109.8798 255.9996,105.0998 255.9996,100.3188 C255.9996,72.7008 233.1616,49.8628 205.5436,49.8628"
                fill="#FAAD3F"
              ></path>
            </g>
          </g>
        </svg>
        <h2 class="text-3xl md:text-4xl lg:text-5xl font-bold">
          <!-- eslint-disable-next-line svelte/no-at-html-tags -->
          {@html t(m.home_cloudflare_title, {
            cloudflare: `<span style="color: #f6821f;">${t(m.home_cloudflare_title_cloudflare)}</span>`,
          })}
        </h2>
      </div>
      <p class="text-lg md:text-xl text-base-content/70 leading-relaxed">
        {t(m.home_cloudflare_subtitle)}
      </p>
    </div>

    <div
      class="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3 md:gap-6 mb-4 sm:md-6 md:mb-8 lg:mb-16 max-w-4xl mx-auto"
      use:scrollReveal={{ stagger: 100, staggerSelector: '.metric-card', duration: 600 }}
    >
      {#each metrics as metric}
        <div class="metric-card card-base bg-base-100 border border-base-300/50">
          <div class="card-body items-center text-center p-6">
            <div class="text-4xl md:text-5xl font-bold mb-2" style="color: #f6821f;">
              {#if metric.animate}
                {animatedValue.toFixed(1)}{metric.suffix || ''}
              {:else}
                {metric.value}{metric.suffix || ''}
              {/if}
            </div>
            <p class="text-base-content/70">{metric.label}</p>
          </div>
        </div>
      {/each}
    </div>

    <div class="max-w-7xl mx-auto">
      <div
        class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5 lg:gap-6 grid-flow-dense"
        use:scrollReveal={{ stagger: 60, staggerSelector: '.service-card', threshold: 0.05 }}
      >
        {#each services as service}
          {@const Icon = service.icon}
          <div class="service-card border-transparent group min-w-0 min-h-0">
            <div
              class="card-base bg-base-100/80
								flex flex-col gap-1
								h-full p-3 md:p-4
								backdrop-blur-sm
								border border-base-300/50 hover:border-[#f6821f]/10
								transition-all duration-300"
            >
              <div class="card-head flex gap-2 items-start">
                <div
                  class="service-icon mb-3 group-hover:scale-102 group-hover:rotate-1 transition-all duration-300"
                >
                  <Icon size={24} />
                </div>
                <div class="">
                  <h3 class="font-bold text-base md:text-lg m-0">{service.name}</h3>
                  <p class="text-sm md:text-sm text-base-content/80 m-0">{service.description}</p>
                </div>
              </div>
              <div class="card-body p-0">
                <p class="text-base-content/50 italic m-0">{service.usage}</p>
              </div>
            </div>
          </div>
        {/each}
      </div>
    </div>
  </div>
</section>

<style>
  .card-base {
    min-width: 0;
    box-sizing: border-box;
    border-radius: 0.7rem;
  }

  .service-icon {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 3rem;
    height: 3rem;
    border-radius: 0.75rem;
    corner-shape: round;
    background: linear-gradient(135deg, #f6821f 0%, #fbad41 100%);
    box-shadow:
      0 8px 16px -4px rgb(246 130 31 / 0.3),
      inset 0 -1px 4px 0 rgb(0 0 0 / 0.18),
      inset 0 1px 2px 0 rgb(255 255 255 / 0.2),
      0 0 0 1px rgb(246 130 31 / 0.2);
    color: white;
    flex-shrink: 0;
  }

  .service-icon::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: linear-gradient(
      135deg,
      rgb(255 255 255 / 0.3) 0%,
      rgb(255 255 255 / 0.05) 50%,
      rgb(0 0 0 / 0.05) 100%
    );
    pointer-events: none;
  }

  .group:hover .service-icon {
    box-shadow:
      0 12px 24px -6px rgb(246 130 31 / 0.4),
      inset 0 -2px 6px 0 rgb(0 0 0 / 0.15),
      inset 0 2px 3px 0 rgb(255 255 255 / 0.2),
      0 0 0 1px rgb(246 130 31 / 0.3),
      0 0 20px rgb(246 130 31 / 0.2);
    filter: brightness(1.1);
  }

  @media (prefers-reduced-motion: reduce) {
    .service-icon,
    .service-card {
      transition: none;
    }
    .group:hover .service-icon {
      transform: none;
      filter: none;
    }
  }
</style>
