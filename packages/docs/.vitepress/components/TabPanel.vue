<script setup lang="ts">
import { inject, Ref, computed } from 'vue';

interface Props {
  index: number;
}

const props = defineProps<Props>();

const activeTab = inject<Ref<number>>('activeTab');
const isActive = computed(() => activeTab?.value === props.index);
</script>

<template>
  <div v-show="isActive" class="tab-panel" role="tabpanel">
    <slot />
  </div>
</template>

<style scoped>
.tab-panel {
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(-4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
