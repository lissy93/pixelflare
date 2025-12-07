<script setup lang="ts">
import { ref } from 'vue';

const props = defineProps<{
  tabs: Array<{
    label: string;
    code: string;
    language?: string;
  }>;
}>();

const activeTab = ref(0);
</script>

<template>
  <div class="code-tabs" role="tablist" aria-label="Code examples">
    <div class="code-tabs-nav">
      <button
        v-for="(tab, index) in tabs"
        :key="index"
        type="button"
        role="tab"
        :aria-selected="activeTab === index"
        :aria-controls="`tab-panel-${index}`"
        :class="['code-tab-btn', { active: activeTab === index }]"
        @click="activeTab = index"
      >
        {{ tab.label }}
      </button>
    </div>

    <div
      v-for="(tab, index) in tabs"
      :key="index"
      v-show="activeTab === index"
      :id="`tab-panel-${index}`"
      role="tabpanel"
      :aria-labelledby="`tab-${index}`"
      class="code-tab-panel"
    >
      <div class="language-{{ tab.language || 'text' }}">
        <pre><code v-html="tab.code"></code></pre>
      </div>
    </div>
  </div>
</template>

<style scoped>
.code-tabs {
  margin: 1.5rem 0;
  border: 1px solid var(--vp-c-divider);
  border-radius: 0.5rem;
  overflow: hidden;
}

.code-tabs-nav {
  display: flex;
  gap: 0;
  background: var(--vp-c-bg-soft);
  border-bottom: 1px solid var(--vp-c-divider);
}

.code-tab-btn {
  flex: 1;
  padding: 0.75rem 1rem;
  background: transparent;
  border: none;
  border-right: 1px solid var(--vp-c-divider);
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--vp-c-text-2);
  cursor: pointer;
  transition: all 0.15s;
}

.code-tab-btn:last-child {
  border-right: none;
}

.code-tab-btn:hover {
  color: var(--vp-c-text-1);
  background: var(--vp-c-bg-alt);
}

.code-tab-btn.active {
  color: var(--vp-c-brand-1);
  background: var(--vp-c-bg);
  font-weight: 600;
}

.code-tab-panel {
  padding: 0;
}

.code-tab-panel pre {
  margin: 0;
  border-radius: 0;
}

.code-tab-panel code {
  display: block;
  padding: 1rem;
}

@media (max-width: 640px) {
  .code-tabs-nav {
    flex-direction: column;
  }

  .code-tab-btn {
    border-right: none;
    border-bottom: 1px solid var(--vp-c-divider);
  }

  .code-tab-btn:last-child {
    border-bottom: none;
  }
}
</style>
