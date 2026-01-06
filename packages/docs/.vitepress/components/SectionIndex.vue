<script setup lang="ts">
import { withBase } from 'vitepress';
import { data as pages } from '../data/pages.data';

interface Props {
  section: string;
  title?: string;
  description?: string;
}

const props = withDefaults(defineProps<Props>(), {
  title: '',
  description: '',
});

const sectionPages = pages
  .filter((page: any) => {
    const isInSection = page.url.startsWith(`/${props.section}/`);
    const isNotIndex = page.url !== `/${props.section}/` && page.url !== `/${props.section}`;
    const hasTitle = page.title && page.title !== 'Untitled';
    return isInSection && isNotIndex && hasTitle;
  })
  .sort((a: any, b: any) => a.url.localeCompare(b.url));
</script>

<template>
  <div class="section-index">
    <div v-if="title || description" class="section-header">
      <h1 v-if="title" class="section-title">{{ title }}</h1>
      <p v-if="description" class="section-description">{{ description }}</p>
    </div>

    <nav class="page-grid" aria-label="Section pages">
      <a v-for="page in sectionPages" :key="page.url" :href="withBase(page.url)" class="page-card">
        <h3 class="page-title">{{ page.title }}</h3>
        <p v-if="page.description" class="page-description">{{ page.description }}</p>
      </a>
    </nav>

    <p v-if="!sectionPages.length" class="empty-state">No pages found in this section.</p>
  </div>
</template>

<style scoped>
.section-header {
  margin-bottom: 2rem;

  .section-title {
    font-size: 2rem;
    font-weight: 700;
    color: var(--vp-c-text-1);
    margin: 0 0 0.5rem 0;
  }

  .section-description {
    font-size: 1.1rem;
    color: var(--vp-c-text-2);
    margin: 0;
    max-width: 48rem;
  }
}

.page-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1rem;
  margin: 0;

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
    gap: 0.75rem;
  }
}

.page-card {
  display: block;
  padding: 1.25rem;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 0.5rem;
  text-decoration: none;
  transition: all 0.2s ease;

  &:hover {
    background: var(--vp-c-bg-alt);
    border-color: var(--vp-c-brand-1);
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    text-decoration: none;
  }

  .page-title {
    font-size: 1.1rem;
    font-weight: 600;
    color: var(--vp-c-brand-1);
    margin: 0 0 0.5rem 0;
  }

  .page-description {
    font-size: 0.9rem;
    color: var(--vp-c-text-2);
    margin: 0;
    line-height: 1.5;
  }

  @media (max-width: 768px) {
    padding: 1rem;

    .page-title {
      font-size: 1rem;
    }

    .page-description {
      font-size: 0.85rem;
    }
  }
}

.empty-state {
  text-align: center;
  padding: 3rem 1rem;
  color: var(--vp-c-text-2);
  font-style: italic;
}
</style>
