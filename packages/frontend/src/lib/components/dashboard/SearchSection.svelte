<script lang="ts">
  import { Search } from 'lucide-svelte';
</script>

<section>
  <h2 class="text-2xl font-bold mb-4">Search</h2>

  <div class="card bg-base-200 shadow-lg">
    <div class="card-body">
      <div class="flex items-center gap-3 opacity-50">
        <Search class="w-5 h-5" />
        <input
          type="text"
          placeholder="Search coming soon..."
          class="input input-bordered flex-1"
          disabled
        />
      </div>
      <p class="text-sm opacity-50 mt-2">
        Full-text search across images, tags, and albums will be available soon
      </p>
    </div>
  </div>
</section>
