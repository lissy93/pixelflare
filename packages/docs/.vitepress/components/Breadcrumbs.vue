<script setup lang="ts">
import { useData, useRoute } from 'vitepress';
import { computed } from 'vue';

const { page } = useData();
const route = useRoute();

interface Breadcrumb {
  text: string;
  link?: string;
}

const breadcrumbs = computed<Breadcrumb[]>(() => {
  const path = route.path;
  const parts = path
    .replace(/^\//, '')
    .replace(/\/$/, '')
    .split('/')
    .filter(Boolean);

  const crumbs: Breadcrumb[] = [
    { text: 'Docs', link: '/' },
  ];

  let currentPath = '';
  parts.forEach((part, index) => {
    currentPath += `/${part}`;

    // Format the text (capitalize, replace hyphens with spaces)
    const text = part
      .split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');

    // Last item is current page, no link
    if (index === parts.length - 1) {
      crumbs.push({ text: page.value.title || text });
    } else {
      crumbs.push({ text, link: currentPath });
    }
  });

  return crumbs;
});
</script>

<template>
  <nav v-if="breadcrumbs.length > 1" class="breadcrumbs" aria-label="Breadcrumb">
    <ol>
      <li v-for="(crumb, index) in breadcrumbs" :key="index">
        <a v-if="crumb.link" :href="crumb.link">{{ crumb.text }}</a>
        <span v-else aria-current="page">{{ crumb.text }}</span>
        <span v-if="index < breadcrumbs.length - 1" class="separator" aria-hidden="true">/</span>
      </li>
    </ol>
  </nav>
</template>

<style scoped>
.breadcrumbs {
  margin-bottom: 1.5rem;
  padding: 0.75rem 0;
  border-bottom: 1px solid var(--vp-c-divider);
}

.breadcrumbs ol {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  list-style: none;
  padding: 0;
  margin: 0;
  font-size: 0.875rem;
}

.breadcrumbs li {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.breadcrumbs a {
  color: var(--vp-c-text-2);
  text-decoration: none;
  transition: color 0.2s;
}

.breadcrumbs a:hover {
  color: var(--vp-c-brand-1);
}

.breadcrumbs span[aria-current='page'] {
  color: var(--vp-c-text-1);
  font-weight: 500;
}

.breadcrumbs .separator {
  color: var(--vp-c-text-3);
  user-select: none;
}

@media (max-width: 768px) {
  .breadcrumbs {
    font-size: 0.8125rem;
  }

  .breadcrumbs ol {
    gap: 0.375rem;
  }

  .breadcrumbs li {
    gap: 0.375rem;
  }
}
</style>
