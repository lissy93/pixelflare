<script lang="ts">
  interface Props {
    isExpanded?: boolean;
  }

  const { isExpanded = false }: Props = $props();
</script>

<div class="space-y-6">
  <!-- Header Skeleton -->
  <div class="flex items-center justify-between">
    <div class="space-y-3 flex-1">
      <div class="skeleton h-8 w-64"></div>
      <div class="flex gap-2">
        <div class="skeleton h-6 w-24"></div>
        <div class="skeleton h-6 w-20"></div>
        <div class="skeleton h-6 w-20"></div>
      </div>
    </div>
    <div class="flex gap-2">
      <div class="skeleton h-10 w-28"></div>
      <div class="skeleton h-10 w-32"></div>
      <div class="skeleton h-10 w-20"></div>
      <div class="skeleton h-10 w-24"></div>
    </div>
  </div>

  {#if isExpanded}
    <!-- Expanded View Skeleton -->
    <div class="flex items-center gap-4">
      <div class="skeleton h-16 w-16 rounded-full shrink-0"></div>
      <div class="card bg-base-200 shadow-lg flex-1">
        <div class="card-body">
          <div class="skeleton w-full" style="height: calc(80vh - 12rem);"></div>
        </div>
      </div>
      <div class="skeleton h-16 w-16 rounded-full shrink-0"></div>
    </div>

    <!-- Details Grid Skeleton -->
    <div class="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
      {#each [1, 2, 3] as _}
        <div class="card bg-base-200 shadow-lg">
          <div class="card-body space-y-3">
            <div class="skeleton h-6 w-32"></div>
            <div class="skeleton h-10 w-full"></div>
          </div>
        </div>
      {/each}
    </div>
  {:else}
    <!-- Regular View Skeleton -->
    <div class="grid gap-6 lg:grid-cols-2">
      <!-- Image Preview Skeleton -->
      <div class="space-y-4">
        <div class="card bg-base-200 shadow-lg">
          <div class="card-body">
            <div class="skeleton aspect-video w-full"></div>
          </div>
        </div>
        <div class="flex gap-2 justify-center">
          <div class="skeleton h-8 w-24"></div>
          <div class="skeleton h-8 w-20"></div>
        </div>
      </div>

      <!-- Details Skeleton -->
      <div class="space-y-4">
        <div class="card bg-base-200 shadow-lg">
          <div class="card-body space-y-3">
            <div class="skeleton h-6 w-32"></div>
            <div class="skeleton h-10 w-full"></div>
          </div>
        </div>
        <div class="card bg-base-200 shadow-lg">
          <div class="card-body space-y-3">
            <div class="skeleton h-6 w-32"></div>
            <div class="skeleton h-10 w-full"></div>
            <div class="skeleton h-4 w-full"></div>
            <div class="skeleton h-4 w-3/4"></div>
          </div>
        </div>
      </div>
    </div>
  {/if}
</div>
