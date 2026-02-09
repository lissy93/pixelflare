<script setup lang="ts">
import { Icon } from '@iconify/vue';

interface Props {
  long?: boolean;
  showMore?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  long: false,
  showMore: true,
});

const categorizedFeatures = [
  {
    category: 'Core Features',
    features: [
      {
        icon: 'lucide:wand',
        title: 'Built-in editor',
        desc: 'Edit images during upload (filters, crop, text, and more)',
        highlight: true,
      },
      {
        icon: 'lucide:scaling',
        title: 'Image Resizing',
        desc: 'Request images in specific sized, to save on bandwidth and speed up your app',
      },
      {
        icon: 'lucide:image',
        title: 'Multi-format',
        desc: 'Supports almost ever image format, plus live conversions',
      },
      {
        icon: 'lucide:image-up',
        title: 'Seamless Upload',
        desc: 'Simply paste, images, files, URLs, folders or ZIP archives to begin resumable imports',
      },
    ],
  },
  {
    category: 'Performance & Delivery',
    features: [
      {
        icon: 'lucide:zap',
        title: 'Lightening fast',
        desc: 'Served at the edge, with images cached in 300+ locations, for speedy delivery',
      },
      {
        icon: 'lucide:database',
        title: 'Smart caching',
        desc: 'Intelligent geo-based global caching for speed and reliability',
        highlight: true,
      },
      {
        icon: 'lucide:globe',
        title: 'Custom domains',
        desc: 'Link your domains, for custom image links',
        highlight: true,
      },
      {
        icon: 'lucide:share-2',
        title: 'Embed anywhere',
        desc: 'Get instant embed codes for any platform or format',
        highlight: true,
      },
      {
        icon: 'lucide:link',
        title: 'Short URLs',
        desc: 'Generate short embed URLs for any image',
        highlight: true,
      },
      {
        icon: 'lucide:code-2',
        title: 'Public API',
        desc: 'Integrate into your existing apps and workflows with free REST API',
        highlight: true,
      },
      {
        icon: 'lucide:wand-2',
        title: 'Smart Content Negotiation',
        desc: 'Automatically serve the optimal image format, size, and quality per user',
        highlight: true,
      },
      {
        icon: 'lucide:image-upscale',
        title: 'Custom Variants',
        desc: 'Configure the size, format, quality, and visual appearance of images as URL params',
        highlight: true,
      },
    ],
  },
  {
    category: 'Organization & Management',
    features: [
      {
        icon: 'lucide:folder-tree',
        title: 'Powerful organization',
        desc: 'Keep your library tidy, with albums, tags and favourites',
        highlight: true,
      },
      {
        icon: 'lucide:tags',
        title: 'Image meta',
        desc: 'Add additional attributes to your images, for improved organisation',
      },
      {
        icon: 'lucide:brain',
        title: 'Image classification',
        desc: 'AI-powered deep search that recognizes objects, scenes, and more.',
        highlight: true,
      },
      {
        icon: 'lucide:text-cursor',
        title: 'Auto-alt text',
        desc: 'Automatically generated perfect image descriptions for accessibility',
      },
      {
        icon: 'lucide:upload',
        title: 'Bulk upload',
        desc: 'Easily upload or import many images at once, with resumable uploads',
        highlight: true,
      },
      {
        icon: 'lucide:trash-2',
        title: 'Recycle bin',
        desc: 'Easily restore any accidentally deleted images for up to 30 days',
      },
      {
        icon: 'lucide:user',
        title: 'Public Profiles',
        desc: 'Curate your own landing page, to showcase selected albums and images',
      },
      {
        icon: 'lucide:images',
        title: 'Gallery Views',
        desc: 'Share public albums with a beautiful photo viewer',
      },
    ],
  },
  {
    category: 'No Vendor Lock-in',
    features: [
      {
        icon: 'lucide:cloud-upload',
        title: 'Scheduled backups',
        desc: 'Off-site backups to sync your images to your own S3-compatible storage',
        highlight: true,
      },
      {
        icon: 'lucide:globe',
        title: 'Custom domain',
        desc: 'Bring your own domain name, for professional embed links and easy migration',
      },
      {
        icon: 'lucide:book-open-check',
        title: 'Open standards',
        desc: 'Folows industry standards, with full compatibility for major protocols',
      },
      {
        icon: 'lucide:link-2',
        title: 'Predictable URLs',
        desc: 'Embed URLs can reflect the S3 location, for easy to/from migration',
      },
      {
        icon: 'lucide:folder-archive',
        title: 'Easy Export',
        desc: 'Bulk download all of your images as a ZIP archives, for easy migration or backup',
      },
      {
        icon: 'lucide:unplug',
        title: 'Integrate with Anything',
        desc: 'Use our public REST API to securely manage your images and data via any other platform',
      },
    ],
  },
  {
    category: 'Analytics & Monitoring',
    features: [
      {
        icon: 'lucide:bar-chart-3',
        title: 'Real-time stats',
        desc: "Get detailed analytics for each image's views, bandwidth and countries",
        highlight: true,
      },
      {
        icon: 'lucide:gauge',
        title: 'Usage controls',
        desc: 'Set limits, and monitor bandwidth, storage and compute usage',
        highlight: true,
      },
      {
        icon: 'lucide:activity',
        title: 'Status monitor',
        desc: 'Built-in status checks, uptime and performance stats',
      },
      {
        icon: 'lucide:scroll-text',
        title: 'Audit log',
        desc: 'Keep track of all changes ever made, for compliance purposes',
        highlight: true,
      },
      {
        icon: 'lucide:users',
        title: 'Understand your audience',
        desc: 'See which countries, browsers, websites are embeding your images',
        highlight: true,
      },
      {
        icon: 'lucide:chart-no-axes-combined',
        title: 'Optimization Metrics',
        desc: 'Get an insight into areas for optimization, based upon your read data',
      },
    ],
  },
  {
    category: 'Privacy',
    features: [
      {
        icon: 'lucide:lock',
        title: 'Encrypted pictures',
        desc: 'Enable encryption, to keep personal images secure and private',
        highlight: true,
      },
      {
        icon: 'lucide:clock-fading',
        title: 'Short-lived images',
        desc: 'Optionally enable image expiration, to auto-delete images',
      },
      {
        icon: 'lucide:image-off',
        title: 'Strip metadata',
        desc: 'View and remove any associated EXIF and metadata',
      },
      {
        icon: 'lucide:eye-off',
        title: 'Visibility controls',
        desc: 'Specify image visibility, private, public or unlisted',
        highlight: true,
      },
      {
        icon: 'lucide:shredder',
        title: 'Data removal tools',
        desc: 'Fully eradicate any or all images and invalidate the cache',
      },
      {
        icon: 'lucide:cookie',
        title: 'Privacy-respecting',
        desc: 'No invasive tracking or unnecessary data collection',
      },
    ],
  },
  {
    category: 'Security',
    features: [
      {
        icon: 'lucide:bot-off',
        title: 'Bot protection',
        desc: 'Configure safeguards to prevent abuse from automated bots',
      },
      {
        icon: 'lucide:shield-check',
        title: 'Auto SSL',
        desc: 'Issues TLS signed certificates upon deploy',
      },
      {
        icon: 'lucide:cloud-rain-wind',
        title: 'Custom limits',
        desc: 'Configurable per-asset rate-limiting',
      },
      {
        icon: 'lucide:key-round',
        title: 'SSO login',
        desc: 'Authenticate with an OAuth provider of your choice',
        highlight: true,
      },
    ],
  },
  {
    category: 'Developer Experience',
    features: [
      {
        icon: 'lucide:book-open',
        title: 'Documented',
        desc: 'Full docs, interactive spec, and schemas',
      },
      {
        icon: 'lucide:test-tube-diagonal',
        title: 'Tested',
        desc: 'Automated unit, e2e, contract and integration tests for peace of mind',
      },
      {
        icon: 'lucide:workflow',
        title: 'Fully automated',
        desc: 'Easy Terraform deployments via GitHub Actions',
        highlight: true,
      },
      {
        icon: 'lucide:sparkles',
        title: 'Neat code',
        desc: 'Artisan code, hand-crafted by a real human, no AI slop here!',
      },
    ],
  },
  {
    category: 'User Experience',
    features: [
      {
        icon: 'lucide:moon',
        title: 'Dark mode',
        desc: 'Configure your UI a choice of 12 built-in themes, or build your own',
        highlight: true,
      },
      {
        icon: 'lucide:languages',
        title: 'Multi-language',
        desc: 'Fully internationalized, with 12+ built-in locales',
        highlight: true,
      },
      {
        icon: 'lucide:accessibility',
        title: 'Accessible',
        desc: 'Accessible web UI, with custom options for specific needs',
      },
      {
        icon: 'lucide:smartphone',
        title: 'Mobile-first',
        desc: 'Fully responsive, performant web UI optimized for mobile',
      },
      {
        icon: 'lucide:globe-x',
        title: 'Offline Support',
        desc: 'Caching, resumable uploads and basic offline access for the PWA',
      },
      {
        icon: 'lucide:zap',
        title: 'Fast UI',
        desc: 'Lightweight client applications, built for speed and performance',
      },
    ],
  },
  {
    category: 'Platform',
    features: [
      {
        icon: 'lucide:git-branch',
        title: 'Open source',
        desc: 'All code is 100% free and open source under the MIT license',
      },
      {
        icon: 'lucide:coins',
        title: 'Free / cheap',
        desc: 'Zero cost required to get started, and very cheap to scale',
      },
      {
        icon: 'lucide:repeat',
        title: 'Easy migration',
        desc: 'Quick deployment, no vendor lock-in, easily switch to/from other services',
        highlight: true,
      },
      {
        icon: 'lucide:server',
        title: 'Self-hostable',
        desc: 'Deploy your own instance, to take complete control over your images and data',
      },
    ],
  },
];

// Flatten for compact view
const allFeatures = categorizedFeatures.flatMap((cat) => cat.features);
const justGoodStuff = allFeatures.filter((f) => f.highlight);
</script>

<template>
  <!-- Compact Grid View (default) -->
  <div v-if="!long" class="features-grid">
    <div
      v-for="(feature, index) in justGoodStuff"
      :key="index"
      class="feature"
      :title="feature.desc"
    >
      <Icon :icon="feature.icon" class="feature-icon" />
      <span class="feature-title">{{ feature.title }}</span>
    </div>
    <a
      v-if="showMore"
      class="feature"
      href="https://pixelflare.cc/docs/overview/features"
      title="See all features"
    >
      <Icon icon="lucide:circle-ellipsis" class="feature-icon" />
      <span class="feature-title">+ Loads more!</span>
    </a>
  </div>

  <!-- Long Categorized View -->
  <div v-else class="features-long">
    <div
      v-for="(category, catIndex) in categorizedFeatures"
      :key="catIndex"
      class="feature-category"
    >
      <h3 class="category-title">{{ category.category }}</h3>
      <div class="feature-list">
        <div v-for="(feature, index) in category.features" :key="index" class="feature-item">
          <div class="feature-header">
            <Icon :icon="feature.icon" class="feature-icon-long" />
            <h4 class="feature-title-long">{{ feature.title }}</h4>
          </div>
          <div class="feature-content">
            <p class="feature-description">{{ feature.desc }}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Compact Grid View */
.features-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 0.5rem;
  margin: 2rem 0;

  @media (max-width: 768px) {
    grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
    gap: 0.4rem;
  }

  @media (max-width: 480px) {
    grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
  }

  .feature {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem;
    background: var(--vp-c-bg-soft);
    border: 1px solid var(--vp-c-divider);
    border-radius: 0.375rem;
    transition: all 0.15s ease;
    cursor: help;

    &:hover {
      background: var(--vp-c-bg-alt);
      transform: translateY(-1px) scale(1.02);
    }

    @media (max-width: 768px) {
      padding: 0.4rem;
    }

    .feature-icon {
      font-size: 1.25rem;
      flex-shrink: 0;
      line-height: 1;

      @media (max-width: 768px) {
        font-size: 1rem;
      }
    }

    .feature-title {
      font-size: 0.8rem;
      font-weight: 500;
      color: var(--vp-c-text-1);
      line-height: 1.2;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;

      @media (max-width: 768px) {
        font-size: 0.75rem;
      }
    }
  }
}

/* Long Categorized View */
.features-long {
  margin: 2rem 0;

  .feature-category {
    margin-bottom: 3rem;

    &:last-child {
      margin-bottom: 0;
    }

    .category-title {
      font-size: 1.2rem;
      font-weight: 700;
      color: var(--vp-c-text-1);
      margin: 1rem 0;
      padding-bottom: 0.5rem;
      border-bottom: 2px solid var(--vp-c-divider);

      @media (max-width: 768px) {
        font-size: 1.25rem;
      }
    }

    .feature-list {
      display: grid;
      gap: 1rem;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));

      .feature-item {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        padding: 1rem;
        background: var(--vp-c-bg-soft);
        border: 1px solid var(--vp-c-divider);
        border-radius: 0.5rem;
        transition: all 0.2s ease;

        .feature-header {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          h4 {
            margin: 0;
          }
        }

        &:hover {
          transform: scale(1.02);
        }

        @media (max-width: 768px) {
          flex-direction: column;
          gap: 0.75rem;
        }

        .feature-icon-long {
          font-size: 1.5rem;
          color: var(--vp-c-brand-1);
          flex-shrink: 0;
          @media (max-width: 768px) {
            font-size: 1.5rem;
          }
        }

        .feature-content {
          flex: 1;

          .feature-title-long {
            font-size: 1.1rem;
            font-weight: 600;
            color: var(--vp-c-text-1);
            margin: 0 0 0.5rem 0;
          }

          .feature-description {
            font-size: 0.95rem;
            color: var(--vp-c-text-2);
            margin: 0;
            line-height: 1.6;
          }
        }
      }
    }
  }
}
</style>
