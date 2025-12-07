<script setup lang="ts">
const props = defineProps<{
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  description: string;
  auth?: boolean;
}>();

const methodColor = {
  GET: 'success',
  POST: 'info',
  PUT: 'warning',
  PATCH: 'warning',
  DELETE: 'danger',
};
</script>

<template>
  <div class="api-endpoint">
    <div class="api-header">
      <span :class="`api-method api-method--${methodColor[method]}`">{{ method }}</span>
      <code class="api-path">{{ path }}</code>
      <span v-if="auth" class="api-auth" title="Requires authentication">🔒</span>
    </div>
    <p class="api-description">{{ description }}</p>
  </div>
</template>

<style scoped>
.api-endpoint {
  margin: 1.5rem 0;
  padding: 1.25rem;
  background: var(--vp-c-bg-soft);
  border-left: 4px solid var(--vp-c-brand-1);
  border-radius: 0.5rem;
}

.api-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.75rem;
  flex-wrap: wrap;
}

.api-method {
  font-size: 0.75rem;
  font-weight: 700;
  padding: 0.25rem 0.5rem;
  border-radius: 0.25rem;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.api-method--success {
  background: var(--vp-c-success-soft);
  color: var(--vp-c-success-1);
}

.api-method--info {
  background: var(--vp-c-info-soft);
  color: var(--vp-c-info-1);
}

.api-method--warning {
  background: var(--vp-c-warning-soft);
  color: var(--vp-c-warning-1);
}

.api-method--danger {
  background: var(--vp-c-danger-soft);
  color: var(--vp-c-danger-1);
}

.api-path {
  flex: 1;
  font-size: 1rem;
  font-weight: 600;
  color: var(--vp-c-text-1);
  background: var(--vp-c-bg-alt);
  padding: 0.35rem 0.75rem;
  border-radius: 0.25rem;
  font-family: var(--vp-font-family-mono);
}

.api-auth {
  font-size: 1.2rem;
}

.api-description {
  margin: 0;
  color: var(--vp-c-text-2);
  line-height: 1.6;
}

@media (max-width: 640px) {
  .api-path {
    width: 100%;
    font-size: 0.9rem;
  }
}
</style>
