<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';

interface Person {
  login: string;
  name?: string;
  avatarUrl?: string;
  avatar_url?: string;
  contributions?: number;
}

const props = withDefaults(
  defineProps<{
    type?: 'sponsors' | 'contributors';
    username?: string;
    repo?: string;
    columns?: number;
    showFallback?: boolean;
  }>(),
  {
    type: 'sponsors',
    username: 'lissy93',
    repo: 'pixelflare',
    columns: 0, // 0 = auto-responsive
    showFallback: false,
  }
);

const people = ref<Person[]>([]);
const loading = ref(true);
const error = ref(false);

const apiUrl = computed(() => {
  if (props.type === 'sponsors') {
    return `https://github-sponsors-api.as93.net/${props.username}`;
  } else {
    // GitHub Contributors API
    return `https://api.github.com/repos/${props.username}/${props.repo}/contributors`;
  }
});

const fallbackImageUrl = computed(
  () => `https://readme-contribs.as93.net/${props.type}/${props.username}`
);

const gridColumns = computed(() => {
  if (props.columns > 0) {
    return `repeat(${props.columns}, 1fr)`;
  }
  return 'repeat(auto-fill, minmax(100px, 1fr))';
});

async function fetchPeople() {
  if (props.showFallback) {
    error.value = true;
    loading.value = false;
    return;
  }

  try {
    loading.value = true;
    error.value = false;

    const response = await fetch(apiUrl.value);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
      throw new Error('Invalid API response format');
    }

    // Normalize data structure for both sponsors and contributors
    people.value = data.map((person) => {
      if (props.type === 'sponsors') {
        return {
          login: person.login,
          name: person.name || person.login,
          avatarUrl: person.avatarUrl,
        };
      } else {
        // Contributors from GitHub API
        return {
          login: person.login,
          name: person.login, // GitHub API doesn't provide full name
          avatarUrl: person.avatar_url,
          contributions: person.contributions,
        };
      }
    });

    if (people.value.length === 0) {
      console.warn(`No ${props.type} found`);
    }
  } catch (err) {
    console.error(`Failed to fetch ${props.type}:`, err);
    error.value = true;
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  fetchPeople();
});
</script>

<template>
  <div class="sponsors-container" role="region" :aria-label="`${type} list`">
    <!-- Loading State -->
    <div
      v-if="loading"
      class="sponsors-grid"
      :style="{ gridTemplateColumns: gridColumns }"
      role="status"
      aria-live="polite"
      aria-label="Loading"
    >
      <div v-for="i in 12" :key="i" class="sponsor-skeleton" aria-hidden="true" />
    </div>

    <!-- Success State: Show People Grid -->
    <div
      v-else-if="!error && people.length > 0"
      class="sponsors-grid"
      :style="{ gridTemplateColumns: gridColumns }"
    >
      <a
        v-for="person in people"
        :key="person.login"
        :href="`https://github.com/${person.login}`"
        target="_blank"
        rel="noopener noreferrer"
        class="sponsor-card"
        :title="
          person.contributions
            ? `${person.name} (${person.contributions} contributions)`
            : person.name
        "
        :aria-label="`Visit ${person.name}'s GitHub profile`"
      >
        <img
          :src="person.avatarUrl"
          :alt="`${person.name}'s avatar`"
          class="sponsor-avatar"
          loading="lazy"
        />
        <span class="sponsor-name" aria-hidden="true">{{ person.name }}</span>
      </a>
    </div>

    <!-- Empty State -->
    <div v-else-if="!error && people.length === 0" class="empty-state" role="status">
      <p>
        No {{ props.type }} yet. Be the first to
        {{ props.type === 'sponsors' ? 'support' : 'contribute' }}!
      </p>
      <a
        :href="
          props.type === 'sponsors'
            ? 'https://github.com/sponsors/lissy93'
            : `https://github.com/${props.username}/${props.repo}`
        "
        target="_blank"
        rel="noopener noreferrer"
        class="sponsor-link"
        :aria-label="
          props.type === 'sponsors' ? 'Become a sponsor on GitHub' : 'Start contributing on GitHub'
        "
      >
        {{ props.type === 'sponsors' ? 'Become a Sponsor' : 'Start Contributing' }}
      </a>
    </div>

    <!-- Error State: Show Fallback Image Widget -->
    <div v-else class="fallback-widget" role="status" aria-label="Unable to load, showing fallback">
      <img
        :src="fallbackImageUrl"
        :alt="`${props.type} badge`"
        class="fallback-image"
        loading="lazy"
      />
    </div>
  </div>
</template>

<style scoped>
.sponsors-container {
  margin: 2rem 0;
}

.sponsors-grid {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
}

@media (max-width: 768px) {
  .sponsors-grid {
    grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
    gap: 0.75rem;
  }
}

/* Sponsor Card */
.sponsor-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.375rem;
  padding: 0.5rem;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  text-decoration: none;
  color: var(--vp-c-text-1);
  transition: all 0.2s ease;
}

.sponsor-card:hover,
.sponsor-card:focus-visible {
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-bg-alt);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px var(--vp-c-shadow-1);
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}

.sponsor-avatar {
  width: 96px;
  /* height: 96px; */
  margin: 0;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid var(--vp-c-divider);
  transition: border-color 0.2s ease;
}

@media (max-width: 768px) {
  .sponsor-avatar {
    width: 44px;
    height: 44px;
  }
}

.sponsor-card:hover .sponsor-avatar {
  border-color: var(--vp-c-brand-1);
}

.sponsor-name {
  font-size: 0.7rem;
  text-align: center;
  color: var(--vp-c-text-2);
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: 1.2;
}

/* Loading Skeleton */
.sponsor-skeleton {
  aspect-ratio: 1;
  background: linear-gradient(
    90deg,
    var(--vp-c-bg-soft) 0%,
    var(--vp-c-bg-alt) 50%,
    var(--vp-c-bg-soft) 100%
  );
  background-size: 200% 100%;
  border-radius: 8px;
  animation: skeleton-loading 1.5s ease-in-out infinite;
}

@keyframes skeleton-loading {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}

/* Empty State */
.empty-state {
  text-align: center;
  padding: 2rem 1rem;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
}

.empty-state p {
  margin: 0 0 1rem;
  color: var(--vp-c-text-2);
  font-size: 0.9rem;
}

.sponsor-link {
  display: inline-block;
  padding: 0.5rem 1rem;
  background: var(--vp-c-brand-1);
  color: var(--vp-c-white);
  text-decoration: none;
  border-radius: 6px;
  font-size: 0.875rem;
  font-weight: 500;
  transition: background 0.2s ease;
  min-height: 44px;
  line-height: 1.5;
}

.sponsor-link:hover,
.sponsor-link:focus-visible {
  background: var(--vp-c-brand-2);
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}

/* Fallback Widget */
.fallback-widget {
  display: flex;
  justify-content: center;
  padding: 1rem;
}

.fallback-image {
  max-width: 100%;
  height: auto;
  border-radius: 8px;
}

/* Reduce motion for accessibility */
@media (prefers-reduced-motion: reduce) {
  .sponsor-card,
  .sponsor-avatar,
  .sponsor-link {
    transition: none;
  }

  .sponsor-card:hover {
    transform: none;
  }

  .sponsor-skeleton {
    animation: none;
  }
}
</style>
