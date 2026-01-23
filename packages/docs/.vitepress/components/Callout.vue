<script setup lang="ts">
import { Icon } from '@iconify/vue';
import { computed } from 'vue';

interface Props {
  type?: 'info' | 'tip' | 'warning' | 'danger' | 'note' | 'success';
  title?: string;
  icon?: string;
  collapsible?: boolean;
  defaultOpen?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  type: 'info',
  collapsible: false,
  defaultOpen: true,
});

const iconMap: Record<string, string> = {
  info: 'lucide:info',
  tip: 'lucide:lightbulb',
  warning: 'lucide:alert-triangle',
  danger: 'lucide:alert-circle',
  note: 'lucide:pencil',
  success: 'lucide:check-circle',
};

const defaultIcon = computed(() => iconMap[props.type] || iconMap.info);
const displayIcon = computed(() => props.icon || defaultIcon.value);
</script>

<template>
  <div class="callout" :class="[`callout-${type}`, { collapsible }]">
    <div class="callout-header">
      <div class="callout-icon">
        <Icon :icon="displayIcon" />
      </div>
      <div class="callout-title" v-if="title">
        {{ title }}
      </div>
      <div class="callout-title" v-else>
        {{ type.charAt(0).toUpperCase() + type.slice(1) }}
      </div>
    </div>
    <div class="callout-content">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.callout {
  --gradient-angle: 75deg;
  --gradient-start-light: 0.15;
  --gradient-end-light: 0.08;
  --gradient-start-dark: 0.09;
  --gradient-end-dark: 0.05;

  border-radius: 10px;
  padding: 1.25rem 1.5rem;
  margin: 1.75rem 0;
  border-left: 4px solid;
  position: relative;
  background: linear-gradient(
    var(--gradient-angle),
    rgba(var(--block-color), var(--gradient-start-light)),
    rgba(var(--block-color), var(--gradient-end-light)) 20%
  );
}

.callout-tip,
.callout-success {
  --block-color: 52, 211, 153;
  border-left-color: var(--vp-c-tip-1);
}

.callout-tip .callout-icon,
.callout-success .callout-icon {
  color: var(--vp-c-tip-1);
}

.callout-info {
  --block-color: 139, 92, 246;
  border-left-color: var(--vp-c-info-1);
}

.callout-info .callout-icon {
  color: var(--vp-c-info-1);
}

.callout-warning {
  --block-color: 251, 191, 36;
  border-left-color: var(--vp-c-warning-1);
}

.callout-warning .callout-icon {
  color: var(--vp-c-warning-1);
}

.callout-danger {
  --block-color: 248, 113, 113;
  border-left-color: var(--vp-c-danger-1);
}

.callout-danger .callout-icon {
  color: var(--vp-c-danger-1);
}

.callout-note {
  --block-color: 128, 128, 128;
  --gradient-start-light: 0.1;
  --gradient-end-light: 0.05;
  --gradient-start-dark: 0.06;
  --gradient-end-dark: 0.03;
  border-left-color: var(--vp-c-text-2);
}

.callout-note .callout-icon {
  color: var(--vp-c-text-2);
}

.dark .callout {
  background: linear-gradient(
    var(--gradient-angle),
    rgba(var(--block-color), var(--gradient-start-dark)),
    rgba(var(--block-color), var(--gradient-end-dark)) 20%
  );
}

.callout-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.75rem;
}

.callout-icon {
  font-size: 1.5rem;
  line-height: 1;
  flex-shrink: 0;
}

.callout-title {
  font-weight: 600;
  font-size: 1em;
  line-height: 1.3;
}

.callout-content {
  line-height: 1.6;

  :deep(p:first-child) {
    margin-top: 0;
  }

  :deep(p:last-child) {
    margin-bottom: 0;
  }

  :deep(ul),
  :deep(ol) {
    margin: 0.5rem 0;
    padding-left: 1.5rem;
  }
}
</style>
