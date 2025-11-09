<script lang="ts">
  import { Search } from 'lucide-svelte';
  import { goto } from '$app/navigation';

  interface Props {
    compact?: boolean;
  }

  let { compact = false }: Props = $props();

  let searchInput = $state('');

  function handleSubmit(e: Event) {
    e.preventDefault();
    const query = searchInput.trim();

    if (query) {
      goto(`/app/search?q=${encodeURIComponent(query)}`);
    } else {
      goto('/app/search');
    }
  }

  function handleInput(e: Event) {
    const target = e.target as HTMLInputElement;
    searchInput = target.value;

    // Navigate to search page when user starts typing
    if (searchInput.length >= 1) {
      goto(`/app/search?q=${encodeURIComponent(searchInput)}`);
    }
  }
</script>

{#if compact}
  <!-- Compact search for header -->
  <form onsubmit={handleSubmit} class="relative">
    <div class="relative">
      <div class="absolute z-2 inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
        <Search class="w-4 h-4 opacity-50" />
      </div>
      <input
        type="search"
        placeholder="Search images..."
        class="input  w-full pl-9 focus:outline-none focus:border-primary transition-all duration-200 bg-base-200 outline-none"
        bind:value={searchInput}
        oninput={handleInput}
        aria-label="Search images"
      />
    </div>
  </form>
{:else}
  <!-- Full search section -->
  <section>
    <h2 class="text-2xl font-bold mb-4">Search</h2>

    <div class="card bg-base-200 shadow-lg">
      <div class="card-body">
        <form onsubmit={handleSubmit} class="relative">
          <div class="flex items-center gap-3">
            <Search class="w-5 h-5 opacity-50" />
            <input
              type="search"
              placeholder="Search images by filename or description..."
              class="input input-bordered flex-1"
              bind:value={searchInput}
              oninput={handleInput}
              aria-label="Search images"
            />
          </div>
        </form>
        <p class="text-sm opacity-70 mt-2">
          Search across images, tags, and albums
        </p>
      </div>
    </div>
  </section>
{/if}
