<script setup lang="ts">
import { Icon } from '@iconify/vue';
import { withBase } from 'vitepress';

interface NextStep {
  title: string;
  description: string;
  link: string;
  icon?: string;
  type?: 'primary' | 'secondary';
}

interface Props {
  steps: NextStep[];
  title?: string;
}

const props = withDefaults(defineProps<Props>(), {
  title: 'Next Steps',
});
</script>

<template>
  <div class="next-steps">
    <h3 class="next-steps-title">{{ title }}</h3>
    <div class="steps-grid">
      <a
        v-for="(step, index) in steps"
        :key="index"
        :href="withBase(step.link)"
        class="step-card"
        :class="{ primary: step.type === 'primary' }"
      >
        <div class="step-icon" v-if="step.icon">
          <Icon :icon="step.icon" />
        </div>
        <div class="step-content">
          <h4 class="step-title">{{ step.title }}</h4>
          <p class="step-description">{{ step.description }}</p>
        </div>
        <div class="step-arrow">
          <Icon icon="lucide:arrow-right" />
        </div>
      </a>
    </div>
  </div>
</template>

<style scoped>
.next-steps {
  margin: 3rem 0 2rem;
  padding-top: 2rem;
  border-top: 2px solid var(--vp-c-divider);
}

.next-steps-title {
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--vp-c-text-1);
  margin: 0 0 1.5rem 0;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.next-steps-title::before {
  content: '→';
  font-size: 1.5rem;
  color: var(--vp-c-brand-1);
}

.steps-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1rem;
}

@media (max-width: 640px) {
  .steps-grid {
    grid-template-columns: 1fr;
  }
}

.step-card {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1.25rem 1.5rem;
  background: var(--vp-c-bg-soft);
  border: 2px solid var(--vp-c-divider);
  border-radius: 12px;
  text-decoration: none;
  color: inherit;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}

.step-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 4px;
  height: 100%;
  background: linear-gradient(
    to bottom,
    var(--vp-c-brand-1),
    var(--vp-c-brand-2)
  );
  transform: scaleY(0);
  transform-origin: bottom;
  transition: transform 0.3s ease;
}

.step-card:hover::before {
  transform: scaleY(1);
  transform-origin: top;
}

.step-card:hover {
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-bg-alt);
  transform: translateX(4px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
}

.dark .step-card:hover {
  box-shadow: 0 4px 16px rgba(139, 92, 246, 0.2);
}

.step-card.primary {
  border-color: var(--vp-c-brand-1);
  background: linear-gradient(
    135deg,
    var(--vp-c-brand-soft),
    var(--vp-c-bg-soft)
  );
}

.step-card.primary:hover {
  background: linear-gradient(
    135deg,
    var(--vp-c-brand-soft),
    var(--vp-c-bg-alt)
  );
}

.step-icon {
  font-size: 2rem;
  color: var(--vp-c-brand-1);
  flex-shrink: 0;
  transition: transform 0.3s ease;
}

.step-card:hover .step-icon {
  transform: scale(1.1) rotate(5deg);
}

.step-content {
  flex: 1;
  min-width: 0;
}

.step-title {
  font-size: 1rem;
  font-weight: 600;
  color: var(--vp-c-text-1);
  margin: 0 0 0.25rem 0;
  line-height: 1.3;
}

.step-description {
  font-size: 0.875rem;
  color: var(--vp-c-text-2);
  margin: 0;
  line-height: 1.5;
}

.step-arrow {
  font-size: 1.25rem;
  color: var(--vp-c-text-3);
  flex-shrink: 0;
  transition: all 0.3s ease;
}

.step-card:hover .step-arrow {
  color: var(--vp-c-brand-1);
  transform: translateX(4px);
}

@media (max-width: 480px) {
  .step-card {
    padding: 1rem;
  }

  .step-icon {
    font-size: 1.5rem;
  }

  .step-title {
    font-size: 0.95rem;
  }

  .step-description {
    font-size: 0.825rem;
  }
}
</style>
