<script setup lang="ts">
const props = defineProps<{
  name: string;
  required?: boolean;
  default?: string;
  description: string;
  example?: string;
  secret?: boolean;
}>();
</script>

<template>
  <div :class="['env-var', { 'env-var--secret': secret }]">
    <div class="env-header">
      <code class="env-name">{{ name }}</code>
      <div class="env-badges">
        <span v-if="secret" class="env-badge env-badge--danger" title="Sensitive value"
          >🔐 Secret</span
        >
        <span v-if="required" class="env-badge env-badge--warning">Required</span>
        <span v-else class="env-badge env-badge--info">Optional</span>
      </div>
    </div>

    <p class="env-description">{{ description }}</p>

    <div v-if="props.default" class="env-detail">
      <strong>Default:</strong> <code>{{ props.default }}</code>
    </div>

    <div v-if="props.example" class="env-example">
      <strong>Example:</strong>
      <pre><code>{{ name }}={{ props.example }}</code></pre>
    </div>
  </div>
</template>

<style scoped>
.env-var {
  margin: 1.5rem 0;
  padding: 1.25rem;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 0.5rem;
}

.env-var--secret {
  border-left: 4px solid var(--vp-c-danger-1);
}

.env-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 0.75rem;
  flex-wrap: wrap;
}

.env-name {
  font-size: 1rem;
  font-weight: 600;
  color: var(--vp-c-brand-1);
  background: var(--vp-c-bg-alt);
  padding: 0.35rem 0.75rem;
  border-radius: 0.25rem;
  font-family: var(--vp-font-family-mono);
}

.env-badges {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.env-badge {
  font-size: 0.7rem;
  font-weight: 600;
  padding: 0.2rem 0.5rem;
  border-radius: 999px;
  text-transform: uppercase;
}

.env-badge--danger {
  background: var(--vp-c-danger-soft);
  color: var(--vp-c-danger-1);
}

.env-badge--warning {
  background: var(--vp-c-warning-soft);
  color: var(--vp-c-warning-1);
}

.env-badge--info {
  background: var(--vp-c-tip-soft);
  color: var(--vp-c-tip-1);
}

.env-description {
  margin: 0 0 0.75rem;
  color: var(--vp-c-text-1);
  line-height: 1.6;
}

.env-detail {
  font-size: 0.9rem;
  color: var(--vp-c-text-2);
  margin-bottom: 0.75rem;
}

.env-detail code {
  background: var(--vp-c-bg-alt);
  padding: 0.2rem 0.4rem;
  border-radius: 0.25rem;
  font-size: 0.85rem;
}

.env-example {
  margin-top: 0.75rem;
}

.env-example strong {
  display: block;
  margin-bottom: 0.5rem;
  color: var(--vp-c-text-2);
  font-size: 0.9rem;
}

.env-example pre {
  margin: 0;
  padding: 0.75rem;
  background: var(--vp-c-bg-alt);
  border-radius: 0.25rem;
  overflow-x: auto;
}

.env-example code {
  font-size: 0.85rem;
  font-family: var(--vp-font-family-mono);
}
</style>
