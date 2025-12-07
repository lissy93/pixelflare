<script setup lang="ts">
const props = defineProps<{
  icon?: string;
  title: string;
  description: string;
  link?: string;
}>();
</script>

<template>
  <component
    :is="link ? 'a' : 'div'"
    :href="link"
    :class="['feature-card', { 'feature-card--link': link }]"
  >
    <div v-if="icon" class="feature-icon" aria-hidden="true">{{ icon }}</div>
    <h3 class="feature-title">{{ title }}</h3>
    <p class="feature-description">{{ description }}</p>
  </component>
</template>

<style scoped>
.feature-card {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1.5rem;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 0.5rem;
  transition: all 0.2s;
}

.feature-card--link {
  cursor: pointer;
  text-decoration: none;
  color: inherit;
}

.feature-card--link:hover {
  border-color: var(--vp-c-brand-1);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
}

.feature-icon {
  font-size: 2rem;
  line-height: 1;
}

.feature-title {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--vp-c-text-1);
}

.feature-description {
  margin: 0;
  font-size: 0.9rem;
  line-height: 1.6;
  color: var(--vp-c-text-2);
}
</style>
