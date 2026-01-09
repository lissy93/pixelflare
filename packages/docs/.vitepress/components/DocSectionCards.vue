<script setup lang="ts">
import { withBase } from 'vitepress';

interface DocSection {
  title: string;
  description: string;
  link: string;
  image: string;
}

const sections: DocSection[] = [
  {
    title: 'About',
    description: "Overview of Pixelflare, what it does, why it exists, and who it's for",
    link: '/overview',
    image: 'https://pixelflare.cc/alicia/assets/pixelflare-about/w128',
  },
  {
    title: 'Deploying',
    description: 'Deployment guide for self-hosting Pixelflare on Cloudflare',
    link: '/deploy',
    image: 'https://pixelflare.cc/alicia/assets/pixelflare-server-setup/w128',
  },
  {
    title: 'Developing',
    description: 'Developer setup, code overview and contribution guidelines',
    link: '/develop',
    image: 'https://pixelflare.cc/alicia/assets/pixelflare-dev-profile-image/w128',
  },
  {
    title: 'Usage Guide',
    description:
      'Learn how to use Pixelflare, from uploading, editing, organising and managing images to using CDN features and embedding',
    link: '/usage',
    image: 'https://pixelflare.cc/alicia/assets/pixelflare-usage-guide-2/w128',
  },
  {
    title: 'Terms, Privacy & Security',
    description: 'Legal information, privacy policy, security practices and licensing details',
    link: '/legal',
    image: 'https://pixelflare.cc/alicia/images/pixelflare-data.png/w128',
  },
];
</script>

<template>
  <nav class="doc-sections" aria-label="Documentation sections">
    <ul class="sections-grid">
      <li v-for="section in sections" :key="section.link" class="section-card">
        <a :href="withBase(section.link)" class="section-link">
          <div class="section-content">
            <div class="section-text">
              <h3 class="section-title">{{ section.title }}</h3>
              <p class="section-description">{{ section.description }}</p>
            </div>
            <div class="section-image">
              <img
                :src="section.image"
                :alt="`${section.title} icon`"
                width="96"
                height="96"
                loading="lazy"
                decoding="async"
              />
            </div>
          </div>
        </a>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
.doc-sections {
  width: 100%;
  margin: 2rem 0;
}

.sections-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1rem;
  list-style: none;
  padding: 0;
  margin: 0;
}

@media (max-width: 640px) {
  .sections-grid {
    grid-template-columns: 1fr;
  }
}

.section-card {
  height: 100%;
  margin: 0;
}

.section-link {
  display: block;
  height: 100%;
  text-decoration: none;
  color: inherit;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 0.5rem;
  transition: all 0.2s ease;
  padding: 1.25rem;
}

.section-link:hover {
  border-color: var(--vp-c-brand-1);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  text-decoration: none;
}

.section-link:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}

.section-content {
  display: flex;
  gap: 1rem;
  align-items: flex-start;
  height: 100%;
}

.section-text {
  flex: 1;
  min-width: 0;
}

.section-title {
  margin: 0 0 0.5rem 0;
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--vp-c-text-1);
  line-height: 1.3;
}

.section-description {
  margin: 0;
  font-size: 0.9rem;
  line-height: 1.5;
  color: var(--vp-c-text-2);
}

.section-image {
  flex-shrink: 0;
  width: 96px;
  height: 96px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 0.375rem;
  overflow: hidden;
}

.section-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.2s ease;
}

.section-link:hover .section-image img {
  transform: scale(1.05);
}

@media (max-width: 480px) {
  .section-content {
    flex-direction: column;
  }

  .section-image {
    width: 64px;
    height: 64px;
    align-self: center;
  }

  .section-title {
    font-size: 1rem;
  }

  .section-description {
    font-size: 0.85rem;
  }
}
</style>
