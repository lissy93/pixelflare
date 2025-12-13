<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { tooltip } from '$lib/actions/tooltip';

  interface Section {
    id: string;
    name: string;
    color: string;
    fillColor: string;
    ringColor: string;
  }

  const sections: Section[] = [
    // {
    //   id: 'hero',
    //   name: 'Home',
    //   color: 'border-primary',
    //   fillColor: 'bg-primary',
    //   ringColor: 'focus-visible:ring-primary',
    // },
    {
      id: 'core-features',
      name: 'Core Features',
      color: 'border-emerald-500',
      fillColor: 'bg-emerald-500',
      ringColor: 'focus-visible:ring-emerald-800',
    },
    {
      id: 'web-ui',
      name: 'Web UI',
      color: 'border-indigo-500',
      fillColor: 'bg-indigo-500',
      ringColor: 'focus-visible:ring-indigo-800',
    },
    {
      id: 'stats',
      name: 'Analytics',
      color: 'border-yellow-500',
      fillColor: 'bg-yellow-500',
      ringColor: 'focus-visible:ring-yellow-800',
    },
    {
      id: 'data-ownership',
      name: 'Data Ownership',
      color: 'border-purple-500',
      fillColor: 'bg-purple-500',
      ringColor: 'focus-visible:ring-purple-800',
    },
    {
      id: 'api',
      name: 'API',
      color: 'border-cyan-500',
      fillColor: 'bg-cyan-500',
      ringColor: 'focus-visible:ring-cyan-800',
    },
    {
      id: 'deployment',
      name: 'Deployment',
      color: 'border-pink-400',
      fillColor: 'bg-pink-400',
      ringColor: 'focus-visible:ring-pink-800',
    },
    {
      id: 'cloudflare-section',
      name: 'Cloudflare',
      color: 'border-[#f6821f]',
      fillColor: 'bg-[#f6821f]',
      ringColor: 'focus-visible:ring-[#c5550a]',
    },
    {
      id: 'pricing',
      name: 'Pricing',
      color: 'border-sky-500',
      fillColor: 'bg-sky-500',
      ringColor: 'focus-visible:ring-sky-500',
    },
    {
      id: 'cta',
      name: 'Get Started',
      color: 'border-red-400',
      fillColor: 'bg-red-400',
      ringColor: 'focus-visible:ring-red-400',
    },
  ];

  let activeSection = $state<string | null>(null);
  let isVisible = $state(false);
  let isMouseActive = $state(true);
  let isHovering = $state(false);
  let observer: IntersectionObserver | null = null;
  let mouseTimeout: ReturnType<typeof setTimeout> | null = null;

  function scrollToSection(sectionId: string) {
    const element = document.getElementById(sectionId);
    if (element) {
      const start = window.scrollY;
      const target = element.offsetTop;
      const distance = target - start;
      const duration = 400;
      let startTime: number | null = null;

      function easeOutQuad(t: number): number {
        return 1 - (1 - t) * (1 - t);
      }

      function animation(currentTime: number) {
        if (startTime === null) startTime = currentTime;
        const timeElapsed = currentTime - startTime;
        const progress = Math.min(timeElapsed / duration, 1);
        const ease = easeOutQuad(progress);

        window.scrollTo(0, start + distance * ease);

        if (progress < 1) {
          requestAnimationFrame(animation);
        }
      }

      requestAnimationFrame(animation);
    }
  }

  onMount(() => {
    const handleScroll = () => {
      const heroElement = document.getElementById('hero');
      if (heroElement) {
        const heroBottom = heroElement.offsetTop + heroElement.offsetHeight;
        isVisible = window.scrollY > heroBottom * 0.3;
      }
    };

    const handleMouseMove = () => {
      isMouseActive = true;
      if (mouseTimeout) {
        clearTimeout(mouseTimeout);
      }
      mouseTimeout = setTimeout(() => {
        if (!isHovering) {
          isMouseActive = false;
        }
      }, 2000);
    };

    observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            activeSection = entry.target.id;
          }
        });
      },
      {
        rootMargin: '-50% 0px -50% 0px',
        threshold: 0,
      }
    );

    sections.forEach(({ id }) => {
      const element = document.getElementById(id);
      if (element) {
        observer?.observe(element);
      }
    });

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('mousemove', handleMouseMove);
      if (mouseTimeout) {
        clearTimeout(mouseTimeout);
      }
      observer?.disconnect();
    };
  });

  onDestroy(() => {
    if (mouseTimeout) {
      clearTimeout(mouseTimeout);
    }
    observer?.disconnect();
  });
</script>

<nav
  class="fixed right-6 top-1/2 -translate-y-1/2 z-[5] hidden lg:flex flex-col gap-4 transition-opacity duration-500"
  class:opacity-0={!isVisible || !isMouseActive}
  class:pointer-events-none={!isVisible}
  onmouseenter={() => {
    isHovering = true;
    isMouseActive = true;
    if (mouseTimeout) {
      clearTimeout(mouseTimeout);
    }
  }}
  onmouseleave={() => {
    isHovering = false;
    mouseTimeout = setTimeout(() => {
      if (!isHovering) {
        isMouseActive = false;
      }
    }, 2000);
  }}
  aria-label="Section navigation"
>
  {#each sections as section}
    {#key `${section.id}-${activeSection}`}
      <button
        onclick={() => scrollToSection(section.id)}
        use:tooltip={{ text: section.name, position: 'left', delay: 200 }}
        class="w-3 h-3 rounded-full border-2 transition-all duration-300 hover:scale-150 focus-visible:scale-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 {section.color} {section.ringColor} {activeSection ===
        section.id
          ? section.fillColor
          : 'bg-transparent'}"
        aria-label={`Navigate to ${section.name}`}
        aria-current={activeSection === section.id ? 'true' : 'false'}
      ></button>
    {/key}
  {/each}
</nav>

<style>
  button {
    cursor: pointer;
  }

  @media (prefers-reduced-motion: reduce) {
    button {
      transition: none;
    }
    button:hover,
    button:focus {
      transform: none;
    }
  }
</style>
