<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import {
  metricDefinitions,
  type MetricId,
  type CellDisplay,
  isBooleanMetric,
  booleanToDisplay,
  scaleToDisplay,
  getMetricValue,
  getMetricNote,
  type BoolValue,
  type ScaleValue,
} from '../data/image-metrics';
import { services, type ServiceCategory, type Service } from '../data/image-services';

// State
const search = ref('');
const category = ref<ServiceCategory | 'all'>('all');
const selectedFields = ref(new Set<MetricId>(metricDefinitions.filter((m) => m).map((m) => m.id)));
const fieldsOpen = ref(false);
const sortBy = ref<MetricId | null>(null);
const sortDesc = ref(true);
const fieldsRef = ref<HTMLElement | null>(null);

// Computed
const categories = computed(
  () => ['all', ...new Set(services.filter((s) => s).map((s) => s.category))] as const
);

const visibleMetrics = computed(() =>
  metricDefinitions.filter((m) => m && selectedFields.value.has(m.id))
);

const filteredServices = computed(() => {
  const q = search.value.trim().toLowerCase();
  let result = services.filter(
    (s) =>
      (category.value === 'all' || s.category === category.value) &&
      (!q || s.name.toLowerCase().includes(q) || s.shortDescription.toLowerCase().includes(q))
  );
  if (sortBy.value) {
    const id = sortBy.value;
    result = [...result].sort((a, b) => {
      const diff = scoreOf(b, id) - scoreOf(a, id);
      return sortDesc.value ? diff : -diff;
    });
  }
  return result;
});

// Helpers
const scoreOf = (s: Service, id: MetricId): number => {
  const v = getMetricValue(s, id);
  return v === null ? -1 : v === true ? 5 : v === false ? 0 : v;
};

const displayFor = (s: Service, id: MetricId): CellDisplay => {
  const v = getMetricValue(s, id);
  return isBooleanMetric(id)
    ? booleanToDisplay(v as BoolValue | null)
    : scaleToDisplay(v as ScaleValue | null);
};

const noteFor = (s: Service, id: MetricId) => getMetricNote(s, id);

const faviconUrl = (url: string) => {
  try {
    return `https://favicon.im/${new URL(url).hostname}`;
  } catch {
    return '';
  }
};

// Actions
const toggleSort = (id: MetricId) => {
  if (sortBy.value === id) sortDesc.value = !sortDesc.value;
  else {
    sortBy.value = id;
    sortDesc.value = true;
  }
};

const toggleField = (id: MetricId) => {
  const s = new Set(selectedFields.value);
  s.has(id) ? s.delete(id) : s.add(id);
  selectedFields.value = s;
};

const setAllFields = (all: boolean) => {
  selectedFields.value = new Set(all ? metricDefinitions.filter((m) => m).map((m) => m.id) : []);
};

// Click outside
const onDocClick = (e: MouseEvent) => {
  if (fieldsRef.value && !fieldsRef.value.contains(e.target as Node)) fieldsOpen.value = false;
};
onMounted(() => document.addEventListener('click', onDocClick));
onUnmounted(() => document.removeEventListener('click', onDocClick));
</script>

<template>
  <section class="cmp" aria-labelledby="cmp-heading">
    <header class="cmp-header">
      <div class="cmp-controls" role="search">
        <label class="cmp-field">
          <span class="cmp-label">Search</span>
          <input v-model="search" type="search" placeholder="Filter..." class="cmp-input" />
        </label>
        <div class="cmp-field" ref="fieldsRef">
          <span class="cmp-label">Fields</span>
          <button
            type="button"
            class="cmp-input cmp-dropdown-btn"
            @click="fieldsOpen = !fieldsOpen"
            aria-haspopup="listbox"
          >
            {{ selectedFields.size }}/{{ metricDefinitions.length }}
            <span aria-hidden="true">▼</span>
          </button>
          <div v-if="fieldsOpen" class="cmp-dropdown" role="listbox">
            <div class="cmp-dropdown-actions">
              <button type="button" @click="setAllFields(true)">All</button>
              <button type="button" @click="setAllFields(false)">None</button>
            </div>
            <label v-for="m in metricDefinitions" :key="m.id" class="cmp-dropdown-item">
              <input
                type="checkbox"
                :checked="selectedFields.has(m.id)"
                @change="toggleField(m.id)"
              />
              {{ m.label }}
            </label>
          </div>
        </div>
        <label class="cmp-field">
          <span class="cmp-label">Category</span>
          <select v-model="category" class="cmp-input">
            <option v-for="c in categories" :key="c" :value="c">
              {{ c === 'all' ? 'All' : c }}
            </option>
          </select>
        </label>
      </div>
    </header>

    <div class="cmp-table-wrap" role="region" aria-label="Comparison table" tabindex="0">
      <table class="cmp-table">
        <caption class="sr-only">
          Feature comparison of image hosting providers
        </caption>
        <thead>
          <tr>
            <th scope="col" class="cmp-th cmp-th--name">Provider</th>
            <th
              v-for="m in visibleMetrics"
              :key="m.id"
              scope="col"
              class="cmp-th cmp-th--sort"
              :class="{ 'cmp-th--active': sortBy === m.id }"
              :title="m.label"
              @click="toggleSort(m.id)"
              role="columnheader"
              aria-sort="none"
            >
              <span class="cmp-th-label">{{ m.label }}</span>
              <span v-if="sortBy === m.id" class="cmp-th-arrow">{{ sortDesc ? '↓' : '↑' }}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="s in filteredServices" :key="s.id">
            <th scope="row" class="cmp-provider">
              <div class="cmp-provider-row">
                <img
                  :src="faviconUrl(s.url)"
                  alt=""
                  width="16"
                  height="16"
                  loading="lazy"
                  class="cmp-favicon"
                />
                <a :href="s.url" target="_blank" rel="noreferrer" class="cmp-provider-name">{{
                  s.name
                }}</a>
                <span class="cmp-badge">{{ s.category }}</span>
              </div>
              <p class="cmp-provider-desc">{{ s.shortDescription }}</p>
            </th>
            <td
              v-for="m in visibleMetrics"
              :key="m.id"
              class="cmp-cell"
              :style="{ background: displayFor(s, m.id).bgColor, color: displayFor(s, m.id).color }"
              :data-tip="noteFor(s, m.id)"
            >
              {{ displayFor(s, m.id).symbol }}
            </td>
          </tr>
          <tr v-if="!filteredServices.length">
            <td :colspan="visibleMetrics.length + 1" class="cmp-empty">No matches found.</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style scoped>
.cmp {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  width: 100%;
}

/* Header */
.cmp-header {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem 2rem;
  align-items: flex-end;
  justify-content: space-between;
}

.cmp-title {
  font-size: 1.75rem;
  font-weight: 700;
  margin: 0 0 0.25rem;
}

.cmp-subtitle {
  margin: 0;
  color: var(--vp-c-text-2);
  font-size: 0.95rem;
  max-width: 40rem;
}

/* Controls */
.cmp-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.cmp-field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  min-width: 10rem;
  flex: 1;
  position: relative;
}

.cmp-label {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--vp-c-text-2);
}

.cmp-input {
  border-radius: 999px;
  border: 1px solid var(--vp-c-divider);
  padding: 0.4rem 0.8rem;
  font-size: 0.9rem;
  background: var(--vp-c-bg-alt);
  color: inherit;
}

.cmp-input:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 1px;
}

.cmp-dropdown-btn {
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
  text-align: left;
}

/* Dropdown */
.cmp-dropdown {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  margin-top: 0.25rem;
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: 0.5rem;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  z-index: 100;
  max-height: 280px;
  overflow-y: auto;
}

.cmp-dropdown-actions {
  display: flex;
  gap: 0.5rem;
  padding: 0.5rem;
  border-bottom: 1px solid var(--vp-c-divider);
}

.cmp-dropdown-actions button {
  flex: 1;
  padding: 0.25rem;
  font-size: 0.75rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 0.25rem;
  background: var(--vp-c-bg-alt);
  cursor: pointer;
}

.cmp-dropdown-actions button:hover {
  background: var(--vp-c-brand-soft);
}

.cmp-dropdown-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.4rem 0.75rem;
  font-size: 0.85rem;
  cursor: pointer;
}

.cmp-dropdown-item:hover {
  background: var(--vp-c-bg-alt);
}

.cmp-dropdown-item input {
  margin: 0;
}

/* Table */
.cmp-table-wrap {
  overflow-x: auto;
  border-radius: 0.5rem;
  border: 1px solid var(--vp-c-divider);
  max-width: 100%;
}

.cmp-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.8rem;
  min-width: max-content;
  overflow: hidden;
}

.cmp-th,
.cmp-cell {
  padding: 0.35rem 0.4rem;
  text-align: center;
  border-bottom: 1px solid var(--vp-c-divider-soft);
  width: 5rem;
  min-width: 5rem;
  max-width: 5rem;
}

.cmp-th {
  font-weight: 600;
  font-size: 0.7rem;
  color: var(--vp-c-text-2);
}

.cmp-th--name,
.cmp-provider {
  text-align: left;
  position: sticky;
  left: 0;
  background: var(--vp-c-bg-alt);
  z-index: 1;
  width: auto;
  min-width: 220px;
  max-width: 280px;
}

.cmp-th--sort {
  cursor: pointer;
  user-select: none;
  transition: background 0.15s;
}

.cmp-th--sort:hover {
  background: var(--vp-c-bg-soft);
}

.cmp-th--active {
  color: var(--vp-c-brand-1);
}

.cmp-th-label {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  white-space: normal;
  line-height: 1.3;
}

.cmp-th-arrow {
  display: block;
  font-size: 0.65rem;
  margin-top: 0.1rem;
}

/* Provider cell */
.cmp-provider-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.2rem 0.4rem;
}

.cmp-favicon {
  width: 16px;
  height: 16px;
  border-radius: 2px;
  flex-shrink: 0;
}

.cmp-provider-name {
  font-weight: 600;
  font-size: 0.85rem;
  color: var(--vp-c-brand-1);
  text-decoration: none;
}

.cmp-provider-name:hover {
  text-decoration: underline;
}

.cmp-badge {
  font-size: 0.65rem;
  padding: 0.05rem 0.35rem;
  border-radius: 999px;
  border: 1px solid var(--vp-c-divider-soft);
  color: var(--vp-c-text-2);
}

.cmp-provider-desc {
  margin: 0.15rem 0 0;
  color: var(--vp-c-text-2);
  font-size: 0.72rem;
  line-height: 1.3;
}

/* Value cells */
.cmp-cell {
  font-size: 1.1rem;
  font-weight: 700;
  position: relative;
}

.cmp-cell[data-tip] {
  cursor: help;
}

.cmp-cell[data-tip]::after {
  content: attr(data-tip);
  position: absolute;
  bottom: 100%;
  left: 50%;
  transform: translateX(-50%) translateY(4px);
  width: 180px;
  padding: 0.4rem 0.6rem;
  background: var(--vp-c-bg-elv);
  border: 1px solid var(--vp-c-divider);
  border-radius: 0.375rem;
  font-size: 0.75rem;
  font-weight: 400;
  text-align: center;
  white-space: normal;
  color: var(--vp-c-text-1);
  z-index: 10;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  opacity: 0;
  visibility: hidden;
  transition:
    opacity 0.15s,
    transform 0.15s;
  pointer-events: none;
}

.cmp-cell[data-tip]:hover::after {
  opacity: 1;
  visibility: visible;
  transform: translateX(-50%) translateY(0);
}

/* Empty state */
.cmp-empty {
  text-align: center;
  padding: 1rem;
  color: var(--vp-c-text-2);
}

/* Screen reader only */
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  border: 0;
}

@media (max-width: 768px) {
  .cmp-title {
    font-size: 1.4rem;
  }

  .cmp-subtitle {
    font-size: 0.9rem;
  }

  .cmp-th--name,
  .cmp-provider {
    min-width: 180px;
  }

  .cmp-th,
  .cmp-cell {
    width: 4rem;
    min-width: 4rem;
    max-width: 4rem;
    padding: 0.3rem 0.25rem;
    font-size: 0.75rem;
  }
}
</style>
