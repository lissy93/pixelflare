<script setup lang="ts">
import { ref, onMounted, provide } from 'vue';

interface Props {
  defaultTab?: number;
  persist?: boolean;
  storageKey?: string;
}

const props = withDefaults(defineProps<Props>(), {
  defaultTab: 0,
  persist: false,
  storageKey: 'vitepress-tabs',
});

const activeTab = ref(props.defaultTab);
const tabsEl = ref<HTMLElement>();

function setActiveTab(index: number) {
  activeTab.value = index;

  // Save to localStorage if persist is enabled
  if (props.persist && typeof window !== 'undefined') {
    localStorage.setItem(props.storageKey, index.toString());
  }
}

// Provide active tab and setter to child components
provide('activeTab', activeTab);
provide('setActiveTab', setActiveTab);

onMounted(() => {
  // Restore from localStorage if persist is enabled
  if (props.persist && typeof window !== 'undefined') {
    const stored = localStorage.getItem(props.storageKey);
    if (stored !== null) {
      const index = parseInt(stored, 10);
      if (!isNaN(index)) {
        activeTab.value = index;
      }
    }
  }
});
</script>

<template>
  <div ref="tabsEl" class="tabs-container">
    <slot />
  </div>
</template>

<style scoped>
.tabs-container {
  margin: 1.75rem 0;
}
</style>
