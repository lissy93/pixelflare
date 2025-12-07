<script lang="ts">
  import type { ComponentType } from 'svelte';
  import {
    Clock,
    Globe,
    BarChart,
    Database,
    Code,
    Sparkles,
    FolderTree,
    Brain,
    Settings,
    Heart,
    Zap,
    Shield,
    Palette,
    FileType,
  } from 'lucide-svelte';
  import { scrollReveal } from '$lib/actions/scrollReveal';

  type FeatureSize = 'mini' | 'small' | 'medium' | 'large';

  interface Feature {
    icon: ComponentType;
    title: string;
    description: string;
    size: FeatureSize;
    highlight?: boolean;
    desktopOnly?: boolean;
  }

  const ICON_SIZES: Record<FeatureSize, number> = {
    mini: 28,
    small: 28,
    medium: 28,
    large: 32,
  };

  const features: Feature[] = [
    {
      icon: Clock,
      title: 'Never expires',
      description:
        'Your images stay online forever, unless you say otherwise. No expiration dates or surprise deletions. Upload once, use everywhere, always.',
      size: 'medium',
    },
    {
      icon: Sparkles,
      title: 'On-the-fly transformations',
      description:
        'Speed up your site, by requesting the exact size you need. Resize, crop, format, and optimize images on demand.',
      size: 'large',
      highlight: true,
    },
    {
      icon: Globe,
      title: 'Custom domains',
      description:
        'Use your own domain, for short, neat, professional image URLs. Reduces vendor lock-in too!',
      size: 'small',
    },
    {
      icon: Zap,
      title: 'Lightning fast',
      description: 'Global CDN delivery',
      size: 'mini',
      desktopOnly: true,
    },
    {
      icon: Brain,
      title: 'AI-classification and deep search',
      description:
        "Always find the image you're looking for, with AI-powered deep search that recognizes objects, scenes, and more.",
      size: 'large',
      highlight: true,
    },
    {
      icon: BarChart,
      title: 'Real-time stats',
      description: 'Track per-image views, bandwidth, and geographic data with detailed analytics.',
      size: 'small',
    },
    {
      icon: Shield,
      title: 'Secure & private',
      description: 'Your data, your control',
      size: 'mini',
      desktopOnly: true,
    },
    {
      icon: Database,
      title: 'Automated S3 backups',
      description:
        'Never lose your images. Automatic backups to your own remote S3-compatible storage.',
      size: 'medium',
    },
    {
      icon: Code,
      title: 'Public API',
      description:
        'Full REST API, to make integrating into your own workflows and apps seamlessly.',
      size: 'small',
    },
    {
      icon: Palette,
      title: 'Themeable',
      description: 'Make it your own, with light, dark and 10+ more themes',
      size: 'mini',
      desktopOnly: true,
    },
    {
      icon: FolderTree,
      title: 'Powerful organizational features',
      description: 'Albums, tags, favorites, and smart search. Organize thousands of images.',
      size: 'medium',
    },
    {
      icon: FileType,
      title: 'Format support',
      description: 'WebP, AVIF, PNG, JPEG',
      size: 'mini',
      desktopOnly: true,
    },
    {
      icon: Settings,
      title: 'Highly customizable',
      description: 'Configure everything! Set image defaults for view and upload preferences',
      size: 'small',
    },
    {
      icon: Heart,
      title: 'Free and open source',
      description:
        'MIT licensed and community-driven. Easily deploy your own, self-host or use our free tier.',
      size: 'medium',
      highlight: true,
    },
  ];

  const isMini = (size: FeatureSize) => size === 'mini';
</script>

<section class="py-20 md:py-32 bg-base-100 relative overflow-hidden">
  <div
    class="absolute inset-0 bg-gradient-to-b from-base-100 via-primary/5 to-base-100 -z-10"
  ></div>

  <div class="container mx-auto px-4">
    <div class="text-center mb-16 max-w-3xl mx-auto" use:scrollReveal={{ duration: 600 }}>
      <h2 class="text-4xl md:text-5xl lg:text-6xl font-bold mb-6">
        Everything you need in an <span class="text-primary">image CDN</span>
      </h2>
      <p class="text-lg md:text-xl text-base-content/70">
        Production-ready features that scale from personal projects to enterprise deployments
      </p>
    </div>

    <div class="max-w-7xl mx-auto">
      <div
        class="bento-grid"
        use:scrollReveal={{ stagger: 80, staggerSelector: '.bento-card', threshold: 0.05 }}
      >
        {#each features as { icon: Icon, title, description, size, highlight, desktopOnly }}
          <div
            class="bento-card group bento-{size}"
            class:bento-highlight={highlight}
            class:hidden={desktopOnly}
            class:lg:block={desktopOnly}
          >
            <div class="card h-full backdrop-blur-sm">
              <div
                class="card-body bg-base-300/60 flex flex-col p-6"
                class:justify-center={isMini(size)}
                class:items-center={isMini(size)}
                class:text-center={isMini(size)}
                class:md:p-8={!isMini(size)}
              >
                {#if isMini(size)}
                  <div class="icon-container-mini icon-hover mb-2">
                    <Icon size={ICON_SIZES[size]} />
                  </div>
                  <h3 class="text-lg font-bold">{title}</h3>
                  <p class="text-base-content/60 m-0">{description}</p>
                {:else}
                  <div class="flex items-center gap-3 mb-3">
                    <div class="icon-container icon-hover" class:icon-large={size === 'large'}>
                      <Icon size={ICON_SIZES[size]} />
                    </div>
                    <h3 class="card-title text-xl md:text-2xl flex-1">{title}</h3>
                  </div>

                  <p class="text-base-content/70 text-sm md:text-base leading-relaxed flex-1">
                    {description}
                  </p>

                  {#if highlight}
                    <div class="mt-4 pt-4 border-t border-base-300/50">
                      <div class="badge badge-primary badge-sm gap-1">
                        <Sparkles size={12} />
                        Popular
                      </div>
                    </div>
                  {/if}
                {/if}
              </div>
            </div>
          </div>
        {/each}
      </div>
    </div>
  </div>
</section>

<style>
  .bento-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
    grid-auto-flow: dense;
    width: 100%;
    max-width: 100%;
  }

  @media (min-width: 768px) {
    .bento-grid {
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 1.5rem;
    }
    .bento-small,
    .bento-mini {
      grid-column: span 1;
    }
    .bento-medium,
    .bento-large {
      grid-column: span 2;
    }
    .bento-large {
      grid-row: span 2;
    }
  }

  @media (min-width: 1024px) {
    .bento-grid {
      grid-template-columns: repeat(6, minmax(0, 1fr));
    }
    .bento-mini {
      grid-column: span 1;
    }
    .bento-small {
      grid-column: span 2;
    }
    .bento-medium,
    .bento-large {
      grid-column: span 3;
    }
  }

  .bento-card {
    min-width: 0;
    min-height: 0;
  }

  .card {
    position: relative;
    overflow: hidden;
    min-width: 0;
    box-sizing: border-box;
    border-radius: 1rem;
    corner-shape: round;
    box-shadow:
      0 8px 20px -6px rgb(0 0 0 / 0.15),
      0 2px 6px -2px rgb(0 0 0 / 0.1),
      inset 0 2px 4px 0 rgb(255 255 255 / 0.2),
      inset 0 -3px 6px 0 rgb(0 0 0 / 0.15),
      inset 1px 0 2px 0 rgb(255 255 255 / 0.1),
      inset -1px 0 2px 0 rgb(0 0 0 / 0.05);
  }

  .card::before {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(
      135deg,
      rgb(255 255 255 / 0.15) 0%,
      rgb(255 255 255 / 0.05) 40%,
      rgb(255 255 255 / 0) 60%,
      rgb(0 0 0 / 0.02) 100%
    );
    opacity: 0.2;
    border-radius: inherit;
    pointer-events: none;
  }

  .icon-container,
  .icon-container-mini {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 0.75rem;
    corner-shape: round;
    transition: all 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
    color: white;
    flex-shrink: 0;
  }

  /* Color gradients for each feature */
  .bento-card:nth-child(1) .icon-container,
  .bento-card:nth-child(1) .icon-container-mini {
    background: linear-gradient(135deg, rgb(239 68 68), rgb(220 38 38));
    box-shadow:
      0 8px 16px -4px rgb(239 68 68 / 0.3),
      inset 0 -2px 8px 0 rgb(0 0 0 / 0.2),
      inset 0 2px 4px 0 rgb(255 255 255 / 0.25),
      0 0 0 1px rgb(239 68 68 / 0.2);
  }

  .bento-card:nth-child(2) .icon-container,
  .bento-card:nth-child(2) .icon-container-mini {
    background: linear-gradient(135deg, rgb(251 146 60), rgb(249 115 22));
    box-shadow:
      0 8px 16px -4px rgb(251 146 60 / 0.3),
      inset 0 -2px 8px 0 rgb(0 0 0 / 0.2),
      inset 0 2px 4px 0 rgb(255 255 255 / 0.25),
      0 0 0 1px rgb(251 146 60 / 0.2);
  }

  .bento-card:nth-child(3) .icon-container,
  .bento-card:nth-child(3) .icon-container-mini {
    background: linear-gradient(135deg, rgb(251 191 36), rgb(245 158 11));
    box-shadow:
      0 8px 16px -4px rgb(251 191 36 / 0.3),
      inset 0 -2px 8px 0 rgb(0 0 0 / 0.2),
      inset 0 2px 4px 0 rgb(255 255 255 / 0.25),
      0 0 0 1px rgb(251 191 36 / 0.2);
  }

  .bento-card:nth-child(4) .icon-container,
  .bento-card:nth-child(4) .icon-container-mini {
    background: linear-gradient(135deg, rgb(163 230 53), rgb(132 204 22));
    box-shadow:
      0 8px 16px -4px rgb(163 230 53 / 0.3),
      inset 0 -2px 8px 0 rgb(0 0 0 / 0.2),
      inset 0 2px 4px 0 rgb(255 255 255 / 0.25),
      0 0 0 1px rgb(163 230 53 / 0.2);
  }

  .bento-card:nth-child(5) .icon-container,
  .bento-card:nth-child(5) .icon-container-mini {
    background: linear-gradient(135deg, rgb(52 211 153), rgb(16 185 129));
    box-shadow:
      0 8px 16px -4px rgb(52 211 153 / 0.3),
      inset 0 -2px 8px 0 rgb(0 0 0 / 0.2),
      inset 0 2px 4px 0 rgb(255 255 255 / 0.25),
      0 0 0 1px rgb(52 211 153 / 0.2);
  }

  .bento-card:nth-child(6) .icon-container,
  .bento-card:nth-child(6) .icon-container-mini {
    background: linear-gradient(135deg, rgb(20 184 166), rgb(13 148 136));
    box-shadow:
      0 8px 16px -4px rgb(20 184 166 / 0.3),
      inset 0 -2px 8px 0 rgb(0 0 0 / 0.2),
      inset 0 2px 4px 0 rgb(255 255 255 / 0.25),
      0 0 0 1px rgb(20 184 166 / 0.2);
  }

  .bento-card:nth-child(7) .icon-container,
  .bento-card:nth-child(7) .icon-container-mini {
    background: linear-gradient(135deg, rgb(56 189 248), rgb(14 165 233));
    box-shadow:
      0 8px 16px -4px rgb(56 189 248 / 0.3),
      inset 0 -2px 8px 0 rgb(0 0 0 / 0.2),
      inset 0 2px 4px 0 rgb(255 255 255 / 0.25),
      0 0 0 1px rgb(56 189 248 / 0.2);
  }

  .bento-card:nth-child(8) .icon-container,
  .bento-card:nth-child(8) .icon-container-mini {
    background: linear-gradient(135deg, rgb(59 130 246), rgb(37 99 235));
    box-shadow:
      0 8px 16px -4px rgb(59 130 246 / 0.3),
      inset 0 -2px 8px 0 rgb(0 0 0 / 0.2),
      inset 0 2px 4px 0 rgb(255 255 255 / 0.25),
      0 0 0 1px rgb(59 130 246 / 0.2);
  }

  .bento-card:nth-child(9) .icon-container,
  .bento-card:nth-child(9) .icon-container-mini {
    background: linear-gradient(135deg, rgb(99 102 241), rgb(79 70 229));
    box-shadow:
      0 8px 16px -4px rgb(99 102 241 / 0.3),
      inset 0 -2px 8px 0 rgb(0 0 0 / 0.2),
      inset 0 2px 4px 0 rgb(255 255 255 / 0.25),
      0 0 0 1px rgb(99 102 241 / 0.2);
  }

  .bento-card:nth-child(10) .icon-container,
  .bento-card:nth-child(10) .icon-container-mini {
    background: linear-gradient(135deg, rgb(139 92 246), rgb(124 58 237));
    box-shadow:
      0 8px 16px -4px rgb(139 92 246 / 0.3),
      inset 0 -2px 8px 0 rgb(0 0 0 / 0.2),
      inset 0 2px 4px 0 rgb(255 255 255 / 0.25),
      0 0 0 1px rgb(139 92 246 / 0.2);
  }

  .bento-card:nth-child(11) .icon-container,
  .bento-card:nth-child(11) .icon-container-mini {
    background: linear-gradient(135deg, rgb(232 121 249), rgb(217 70 239));
    box-shadow:
      0 8px 16px -4px rgb(232 121 249 / 0.3),
      inset 0 -2px 8px 0 rgb(0 0 0 / 0.2),
      inset 0 2px 4px 0 rgb(255 255 255 / 0.25),
      0 0 0 1px rgb(232 121 249 / 0.2);
  }

  .bento-card:nth-child(12) .icon-container,
  .bento-card:nth-child(12) .icon-container-mini {
    background: linear-gradient(135deg, rgb(244 114 182), rgb(236 72 153));
    box-shadow:
      0 8px 16px -4px rgb(244 114 182 / 0.3),
      inset 0 -2px 8px 0 rgb(0 0 0 / 0.2),
      inset 0 2px 4px 0 rgb(255 255 255 / 0.25),
      0 0 0 1px rgb(244 114 182 / 0.2);
  }

  .bento-card:nth-child(13) .icon-container,
  .bento-card:nth-child(13) .icon-container-mini {
    background: linear-gradient(135deg, rgb(251 113 133), rgb(244 63 94));
    box-shadow:
      0 8px 16px -4px rgb(251 113 133 / 0.3),
      inset 0 -2px 8px 0 rgb(0 0 0 / 0.2),
      inset 0 2px 4px 0 rgb(255 255 255 / 0.25),
      0 0 0 1px rgb(251 113 133 / 0.2);
  }

  .bento-card:nth-child(14) .icon-container,
  .bento-card:nth-child(14) .icon-container-mini {
    background: linear-gradient(135deg, rgb(34 197 94), rgb(22 163 74));
    box-shadow:
      0 8px 16px -4px rgb(34 197 94 / 0.3),
      inset 0 -2px 8px 0 rgb(0 0 0 / 0.2),
      inset 0 2px 4px 0 rgb(255 255 255 / 0.25),
      0 0 0 1px rgb(34 197 94 / 0.2);
  }

  .icon-container,
  .icon-container-mini {
    width: 3rem;
    height: 3rem;
  }

  .icon-container.icon-large {
    width: 3.5rem;
    height: 3.5rem;
  }

  @media (min-width: 768px) {
    .icon-container,
    .icon-container-mini {
      width: 3.5rem;
      height: 3.5rem;
    }
    .icon-container.icon-large {
      width: 4rem;
      height: 4rem;
    }
  }

  .icon-container::before,
  .icon-container-mini::before {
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

  .group:hover .icon-hover {
    transform: scale(1.04) rotate(1.5deg);
    filter: brightness(1.1);
  }

  .bento-card.group:nth-child(1):hover .icon-hover {
    box-shadow:
      0 12px 24px -6px rgb(239 68 68 / 0.4),
      inset 0 -3px 10px 0 rgb(0 0 0 / 0.25),
      inset 0 3px 6px 0 rgb(255 255 255 / 0.3),
      0 0 0 1px rgb(239 68 68 / 0.3),
      0 0 20px rgb(239 68 68 / 0.2);
  }

  .bento-card.group:nth-child(2):hover .icon-hover {
    box-shadow:
      0 12px 24px -6px rgb(251 146 60 / 0.4),
      inset 0 -3px 10px 0 rgb(0 0 0 / 0.25),
      inset 0 3px 6px 0 rgb(255 255 255 / 0.3),
      0 0 0 1px rgb(251 146 60 / 0.3),
      0 0 20px rgb(251 146 60 / 0.2);
  }

  .bento-card.group:nth-child(3):hover .icon-hover {
    box-shadow:
      0 12px 24px -6px rgb(251 191 36 / 0.4),
      inset 0 -3px 10px 0 rgb(0 0 0 / 0.25),
      inset 0 3px 6px 0 rgb(255 255 255 / 0.3),
      0 0 0 1px rgb(251 191 36 / 0.3),
      0 0 20px rgb(251 191 36 / 0.2);
  }

  .bento-card.group:nth-child(4):hover .icon-hover {
    box-shadow:
      0 12px 24px -6px rgb(163 230 53 / 0.4),
      inset 0 -3px 10px 0 rgb(0 0 0 / 0.25),
      inset 0 3px 6px 0 rgb(255 255 255 / 0.3),
      0 0 0 1px rgb(163 230 53 / 0.3),
      0 0 20px rgb(163 230 53 / 0.2);
  }

  .bento-card.group:nth-child(5):hover .icon-hover {
    box-shadow:
      0 12px 24px -6px rgb(52 211 153 / 0.4),
      inset 0 -3px 10px 0 rgb(0 0 0 / 0.25),
      inset 0 3px 6px 0 rgb(255 255 255 / 0.3),
      0 0 0 1px rgb(52 211 153 / 0.3),
      0 0 20px rgb(52 211 153 / 0.2);
  }

  .bento-card.group:nth-child(6):hover .icon-hover {
    box-shadow:
      0 12px 24px -6px rgb(20 184 166 / 0.4),
      inset 0 -3px 10px 0 rgb(0 0 0 / 0.25),
      inset 0 3px 6px 0 rgb(255 255 255 / 0.3),
      0 0 0 1px rgb(20 184 166 / 0.3),
      0 0 20px rgb(20 184 166 / 0.2);
  }

  .bento-card.group:nth-child(7):hover .icon-hover {
    box-shadow:
      0 12px 24px -6px rgb(56 189 248 / 0.4),
      inset 0 -3px 10px 0 rgb(0 0 0 / 0.25),
      inset 0 3px 6px 0 rgb(255 255 255 / 0.3),
      0 0 0 1px rgb(56 189 248 / 0.3),
      0 0 20px rgb(56 189 248 / 0.2);
  }

  .bento-card.group:nth-child(8):hover .icon-hover {
    box-shadow:
      0 12px 24px -6px rgb(59 130 246 / 0.4),
      inset 0 -3px 10px 0 rgb(0 0 0 / 0.25),
      inset 0 3px 6px 0 rgb(255 255 255 / 0.3),
      0 0 0 1px rgb(59 130 246 / 0.3),
      0 0 20px rgb(59 130 246 / 0.2);
  }

  .bento-card.group:nth-child(9):hover .icon-hover {
    box-shadow:
      0 12px 24px -6px rgb(99 102 241 / 0.4),
      inset 0 -3px 10px 0 rgb(0 0 0 / 0.25),
      inset 0 3px 6px 0 rgb(255 255 255 / 0.3),
      0 0 0 1px rgb(99 102 241 / 0.3),
      0 0 20px rgb(99 102 241 / 0.2);
  }

  .bento-card.group:nth-child(10):hover .icon-hover {
    box-shadow:
      0 12px 24px -6px rgb(139 92 246 / 0.4),
      inset 0 -3px 10px 0 rgb(0 0 0 / 0.25),
      inset 0 3px 6px 0 rgb(255 255 255 / 0.3),
      0 0 0 1px rgb(139 92 246 / 0.3),
      0 0 20px rgb(139 92 246 / 0.2);
  }

  .bento-card.group:nth-child(11):hover .icon-hover {
    box-shadow:
      0 12px 24px -6px rgb(232 121 249 / 0.4),
      inset 0 -3px 10px 0 rgb(0 0 0 / 0.25),
      inset 0 3px 6px 0 rgb(255 255 255 / 0.3),
      0 0 0 1px rgb(232 121 249 / 0.3),
      0 0 20px rgb(232 121 249 / 0.2);
  }

  .bento-card.group:nth-child(12):hover .icon-hover {
    box-shadow:
      0 12px 24px -6px rgb(244 114 182 / 0.4),
      inset 0 -3px 10px 0 rgb(0 0 0 / 0.25),
      inset 0 3px 6px 0 rgb(255 255 255 / 0.3),
      0 0 0 1px rgb(244 114 182 / 0.3),
      0 0 20px rgb(244 114 182 / 0.2);
  }

  .bento-card.group:nth-child(13):hover .icon-hover {
    box-shadow:
      0 12px 24px -6px rgb(251 113 133 / 0.4),
      inset 0 -3px 10px 0 rgb(0 0 0 / 0.25),
      inset 0 3px 6px 0 rgb(255 255 255 / 0.3),
      0 0 0 1px rgb(251 113 133 / 0.3),
      0 0 20px rgb(251 113 133 / 0.2);
  }

  .bento-card.group:nth-child(14):hover .icon-hover {
    box-shadow:
      0 12px 24px -6px rgb(34 197 94 / 0.4),
      inset 0 -3px 10px 0 rgb(0 0 0 / 0.25),
      inset 0 3px 6px 0 rgb(255 255 255 / 0.3),
      0 0 0 1px rgb(34 197 94 / 0.3),
      0 0 20px rgb(34 197 94 / 0.2);
  }

  @media (prefers-reduced-motion: reduce) {
    .icon-container,
    .icon-container-mini {
      transition: none;
    }
    .group:hover .icon-hover {
      transform: none;
      filter: none;
    }
  }
</style>
