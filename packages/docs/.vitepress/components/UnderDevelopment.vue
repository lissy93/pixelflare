<script setup lang="ts">
const props = defineProps<{
  message?: string;
}>();
</script>

<template>
  <div class="under-dev" role="alert" aria-live="polite">
    <div class="under-dev-icon" aria-hidden="true">🚧</div>
    <div class="under-dev-content">
      <h3 class="under-dev-title">Under Development</h3>
      <p class="under-dev-text">
        {{ message || 'This page is still being written. Check back soon!' }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.under-dev {
  display: flex;
  gap: 1rem;
  align-items: center;
  padding: 1.5rem;
  margin: 2rem 0;
  background: var(--vp-c-warning-soft);
  border: 1px solid var(--vp-c-warning-2);
  border-radius: 0.5rem;
}

.under-dev-icon {
  font-size: 2rem;
  flex-shrink: 0;
}

.under-dev-content {
  flex: 1;
}

.under-dev-title {
  margin: 0 0 0.5rem;
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--vp-c-warning-1);
}

.under-dev-text {
  margin: 0;
  color: var(--vp-c-text-2);
  font-size: 0.95rem;
}

@media (max-width: 640px) {
  .under-dev {
    flex-direction: column;
    text-align: center;
  }
}
</style>
