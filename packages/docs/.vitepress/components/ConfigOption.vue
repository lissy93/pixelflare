<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  name: string;
  type?: 'env' | 'terraform' | 'config';
  required?: boolean;
  default?: string;
  description: string;
  example?: string;
}>();

const badge = computed(() => {
  if (props.required) return { text: 'Required', color: 'danger' };
  return { text: 'Optional', color: 'tip' };
});

const typeLabel = computed(() => {
  switch (props.type) {
    case 'env':
      return 'Environment Variable';
    case 'terraform':
      return 'Terraform Variable';
    case 'config':
      return 'Configuration';
    default:
      return 'Option';
  }
});
</script>

<template>
  <div class="config-option">
    <div class="config-header">
      <code class="config-name">{{ name }}</code>
      <span :class="`config-badge config-badge--${badge.color}`">{{ badge.text }}</span>
    </div>

    <div class="config-body">
      <p class="config-type">{{ typeLabel }}</p>
      <p class="config-description">{{ description }}</p>

      <div v-if="props.default" class="config-detail">
        <strong>Default:</strong> <code>{{ props.default }}</code>
      </div>

      <div v-if="props.example" class="config-example">
        <strong>Example:</strong>
        <pre><code>{{ props.example }}</code></pre>
      </div>
    </div>
  </div>
</template>

<style scoped>
.config-option {
  margin: 1.5rem 0;
  padding: 1.25rem;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 0.5rem;
}

.config-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.75rem;
  flex-wrap: wrap;
}

.config-name {
  font-size: 1rem;
  font-weight: 600;
  color: var(--vp-c-brand-1);
  background: var(--vp-c-bg-alt);
  padding: 0.25rem 0.5rem;
  border-radius: 0.25rem;
}

.config-badge {
  font-size: 0.7rem;
  font-weight: 600;
  padding: 0.15rem 0.5rem;
  border-radius: 999px;
  text-transform: uppercase;
}

.config-badge--danger {
  background: var(--vp-c-danger-soft);
  color: var(--vp-c-danger-1);
}

.config-badge--tip {
  background: var(--vp-c-tip-soft);
  color: var(--vp-c-tip-1);
}

.config-body {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.config-type {
  margin: 0;
  font-size: 0.85rem;
  color: var(--vp-c-text-3);
  font-weight: 500;
}

.config-description {
  margin: 0;
  color: var(--vp-c-text-1);
  line-height: 1.6;
}

.config-detail {
  font-size: 0.9rem;
  color: var(--vp-c-text-2);
}

.config-detail code {
  background: var(--vp-c-bg-alt);
  padding: 0.2rem 0.4rem;
  border-radius: 0.25rem;
  font-size: 0.85rem;
}

.config-example {
  margin-top: 0.5rem;
}

.config-example strong {
  display: block;
  margin-bottom: 0.5rem;
  color: var(--vp-c-text-2);
  font-size: 0.9rem;
}

.config-example pre {
  margin: 0;
  padding: 0.75rem;
  background: var(--vp-c-bg-alt);
  border-radius: 0.25rem;
  overflow-x: auto;
}

.config-example code {
  font-size: 0.85rem;
}
</style>
