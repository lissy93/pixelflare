<script setup lang="ts">
import { inject, Ref } from 'vue';

interface Tab {
  label: string;
  icon?: string;
}

interface Props {
  tabs: Tab[];
}

defineProps<Props>();

const activeTab = inject<Ref<number>>('activeTab');
const setActiveTab = inject<(index: number) => void>('setActiveTab');
</script>

<template>
  <div class="tab-list" role="tablist">
    <button
      v-for="(tab, index) in tabs"
      :key="index"
      :class="['tab-button', { active: activeTab === index }]"
      :aria-selected="activeTab === index"
      :tabindex="activeTab === index ? 0 : -1"
      role="tab"
      @click="setActiveTab?.(index)"
      @keydown.enter="setActiveTab?.(index)"
      @keydown.space.prevent="setActiveTab?.(index)"
    >
      <span v-if="tab.icon" class="tab-icon">{{ tab.icon }}</span>
      <span class="tab-label">{{ tab.label }}</span>
    </button>
  </div>
</template>

<style scoped>
.tab-list {
  display: flex;
  gap: 0.5rem;
  border-bottom: 2px solid var(--vp-c-divider);
  margin-bottom: 1rem;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: thin;
}

.tab-list::-webkit-scrollbar {
  height: 4px;
}

.tab-list::-webkit-scrollbar-track {
  background: var(--vp-c-bg-soft);
}

.tab-list::-webkit-scrollbar-thumb {
  background: var(--vp-c-divider);
  border-radius: 2px;
}

.tab-button {
  flex-shrink: 0;
  padding: 0.75rem 1.25rem;
  background: none;
  border: none;
  border-bottom: 2px solid transparent;
  margin-bottom: -2px;
  color: var(--vp-c-text-2);
  font-size: 0.9rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  white-space: nowrap;
}

.tab-button:hover {
  color: var(--vp-c-text-1);
  background: var(--vp-c-bg-soft);
}

.tab-button.active {
  color: var(--vp-c-brand-1);
  border-bottom-color: var(--vp-c-brand-1);
  font-weight: 600;
}

.tab-button:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
  border-radius: 4px;
}

.tab-icon {
  font-size: 1.1em;
}

@media (max-width: 640px) {
  .tab-button {
    padding: 0.625rem 1rem;
    font-size: 0.85rem;
  }
}
</style>
